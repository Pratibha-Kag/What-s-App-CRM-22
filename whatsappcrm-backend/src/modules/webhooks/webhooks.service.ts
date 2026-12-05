import crypto from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { ForbiddenError, UnauthorizedError } from '../../common/errors/AppError';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        metadata?: { phone_number_id?: string };
        messages?: Array<{
          id?: string;
          from?: string;
          type?: string;
          text?: { body?: string };
        }>;
        statuses?: Array<{
          id?: string;
          status?: string;
          errors?: Array<{ title?: string; message?: string }>;
        }>;
      };
    }>;
  }>;
}

export class WebhooksService {
  constructor(
    private readonly getPrisma: () => PrismaClient = getPrismaClient,
    private readonly env: AppEnv = getEnv()
  ) {}

  verifyChallenge(
    mode: string | undefined,
    verifyToken: string | undefined,
    challenge: string | undefined
  ): string {
    const expected = this.env.META_WEBHOOK_VERIFY_TOKEN;
    if (mode !== 'subscribe' || !expected || !verifyToken || !challenge) {
      throw new ForbiddenError('Webhook verification failed');
    }

    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(verifyToken, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new ForbiddenError('Invalid webhook verify token');
    }

    return challenge;
  }

  verifySignature(rawBody: Buffer | string, signatureHeader: string | undefined): void {
    const secret = this.env.META_APP_SECRET;
    if (!secret) {
      if (this.env.NODE_ENV === 'production') {
        throw new ForbiddenError('META_APP_SECRET is not configured');
      }
      return;
    }

    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
      throw new UnauthorizedError('Missing or malformed X-Hub-Signature-256 header');
    }

    const providedHex = signatureHeader.slice(7).trim();
    const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const providedBuf = Buffer.from(providedHex, 'utf8');

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new UnauthorizedError('Invalid X-Hub-Signature-256 signature');
    }
  }

  async processMetaWebhook(payload: MetaWebhookPayload) {
    const prisma = this.getPrisma();
    let processedMessages = 0;
    let processedStatuses = 0;

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (!value) continue;

        const phoneNumberId = value.metadata?.phone_number_id;
        const channelAccount = phoneNumberId
          ? await prisma.channelAccount.findFirst({
              where: { phoneNumberId, channelType: 'WhatsApp' },
              select: { id: true, customerId: true },
            })
          : null;

        if (channelAccount && Array.isArray(value.messages)) {
          for (const msg of value.messages) {
            if (!msg.id || !msg.from) continue;

            const existingMsg = await prisma.message.findUnique({
              where: { externalMessageId: msg.id },
              select: { id: true },
            });
            if (existingMsg) continue;

            const bodyText = msg.text?.body || `[${msg.type || 'message'}]`;
            const now = new Date();

            const conversation = await prisma.conversation.upsert({
              where: {
                customerId_channel_externalContactId: {
                  customerId: channelAccount.customerId,
                  channel: 'WhatsApp',
                  externalContactId: msg.from,
                },
              },
              update: {
                unreadCount: { increment: 1 },
                lastInboundAt: now,
                lastMessagePreview: bodyText.slice(0, 255),
                lastMessageAt: now,
              },
              create: {
                customerId: channelAccount.customerId,
                channelAccountId: channelAccount.id,
                channel: 'WhatsApp',
                externalContactId: msg.from,
                unreadCount: 1,
                lastInboundAt: now,
                lastMessagePreview: bodyText.slice(0, 255),
                lastMessageAt: now,
              },
            });

            await prisma.message.create({
              data: {
                customerId: channelAccount.customerId,
                conversationId: conversation.id,
                senderType: 'Customer',
                externalMessageId: msg.id,
                messageType: msg.type === 'image' || msg.type === 'document' ? msg.type : 'text',
                body: bodyText,
                status: 'delivered',
              },
            });

            processedMessages += 1;
          }
        }

        if (Array.isArray(value.statuses)) {
          for (const st of value.statuses) {
            if (!st.id || !st.status) continue;
            if (!['sent', 'delivered', 'read', 'failed'].includes(st.status)) continue;

            await prisma.message.updateMany({
              where: { externalMessageId: st.id },
              data: {
                status: st.status as 'sent' | 'delivered' | 'read' | 'failed',
                ...(st.status === 'failed' && st.errors?.[0]?.title
                  ? { errorReason: st.errors[0].title.slice(0, 255) }
                  : {}),
              },
            });
            processedStatuses += 1;
          }
        }
      }
    }

    return {
      received: true,
      processedMessages,
      processedStatuses,
    };
  }
}
