import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../common/errors/AppError';
import { encryptSecret } from '../../common/utils/crypto';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import type { ConnectWhatsAppDto, DisconnectWhatsAppDto } from './channels.dto';

export interface ChannelActorContext {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
}

const SAFE_CHANNEL_SELECT = {
  id: true,
  customerId: true,
  channelType: true,
  businessName: true,
  phoneOrUsername: true,
  wabaId: true,
  phoneNumberId: true,
  status: true,
  qualityRating: true,
  messagingLimit: true,
  lastSyncedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class ChannelsService {
  constructor(
    private readonly getPrisma: () => PrismaClient = getPrismaClient,
    private readonly env: AppEnv = getEnv()
  ) {}

  async list(customerId: string) {
    const prisma = this.getPrisma();
    return prisma.channelAccount.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      select: SAFE_CHANNEL_SELECT,
    });
  }

  async connectWhatsApp(
    customerId: string,
    dto: ConnectWhatsAppDto,
    actor: ChannelActorContext
  ) {
    const prisma = this.getPrisma();
    const encryptedToken = encryptSecret(dto.accessToken, this.env);
    const now = new Date();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.channelAccount.findFirst({
        where: { customerId, channelType: 'WhatsApp' },
        select: { id: true },
      });

      const channel = existing
        ? await tx.channelAccount.update({
            where: { id: existing.id },
            data: {
              businessName: dto.businessName,
              phoneOrUsername: dto.phoneOrUsername,
              wabaId: dto.wabaId,
              phoneNumberId: dto.phoneNumberId,
              accessTokenEncrypted: encryptedToken,
              status: 'connected',
              qualityRating: dto.qualityRating ?? 'Green',
              messagingLimit: dto.messagingLimit ?? '1K/day',
              lastSyncedAt: now,
            },
            select: SAFE_CHANNEL_SELECT,
          })
        : await tx.channelAccount.create({
            data: {
              customerId,
              channelType: 'WhatsApp',
              businessName: dto.businessName,
              phoneOrUsername: dto.phoneOrUsername,
              wabaId: dto.wabaId,
              phoneNumberId: dto.phoneNumberId,
              accessTokenEncrypted: encryptedToken,
              status: 'connected',
              qualityRating: dto.qualityRating ?? 'Green',
              messagingLimit: dto.messagingLimit ?? '1K/day',
              lastSyncedAt: now,
            },
            select: SAFE_CHANNEL_SELECT,
          });

      await tx.auditLog.create({
        data: {
          customerId,
          actorUserId: actor.userId,
          action: 'CHANNEL_WHATSAPP_CONNECT',
          resourceType: 'ChannelAccount',
          resourceId: channel.id,
          ipAddress: actor.ipAddress?.slice(0, 64),
          userAgent: actor.userAgent?.slice(0, 255),
          afterState: {
            wabaId: channel.wabaId,
            phoneNumberId: channel.phoneNumberId,
            status: channel.status,
          },
        },
      });

      return channel;
    });
  }

  async disconnectWhatsApp(
    customerId: string,
    dto: DisconnectWhatsAppDto,
    actor: ChannelActorContext
  ) {
    const prisma = this.getPrisma();
    const existing = await prisma.channelAccount.findFirst({
      where: {
        customerId,
        channelType: 'WhatsApp',
        ...(dto.channelAccountId ? { id: dto.channelAccountId } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundError('WhatsApp channel account not found');
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.channelAccount.update({
        where: { id: existing.id },
        data: {
          status: 'disconnected',
          accessTokenEncrypted: null,
        },
        select: SAFE_CHANNEL_SELECT,
      });

      await tx.auditLog.create({
        data: {
          customerId,
          actorUserId: actor.userId,
          action: 'CHANNEL_WHATSAPP_DISCONNECT',
          resourceType: 'ChannelAccount',
          resourceId: updated.id,
          ipAddress: actor.ipAddress?.slice(0, 64),
          userAgent: actor.userAgent?.slice(0, 255),
        },
      });

      return updated;
    });
  }
}
