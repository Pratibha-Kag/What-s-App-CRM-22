import type { Prisma, PrismaClient } from '@prisma/client';
import { ACTIVE_ROLES, DASHBOARD_TIERS, type ActiveRole, type DashboardTier } from '../../common/constants/roles';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError';
import { buildPaginationMeta, type paginationQuerySchema } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import type { z } from 'zod';
import type {
  ListConversationsQuery,
  SendMessageDto,
  UpdateConversationDto,
} from './conversations.dto';

export interface ConversationActorContext {
  userId: string;
  role: ActiveRole;
  dashboardTier: DashboardTier;
  tenantCustomerId: string | null;
}

export class ConversationsService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  private buildScopedWhere(
    query: Partial<ListConversationsQuery>,
    actor: ConversationActorContext
  ): Prisma.ConversationWhereInput {
    const where: Prisma.ConversationWhereInput = {
      ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      ...(query.channel ? { channel: query.channel } : {}),
      ...(query.assignedTo ? { assignedTo: query.assignedTo } : {}),
      ...(query.search
        ? {
            OR: [
              { externalContactId: { contains: query.search, mode: 'insensitive' } },
              { lastMessagePreview: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (actor.dashboardTier === DASHBOARD_TIERS.AGENT) {
      where.AND = [
        {
          OR: [{ assignedTo: actor.userId }, { assignedTo: null }],
        },
      ];
    }

    return where;
  }

  private async findScopedConversation(id: string, actor: ConversationActorContext) {
    const prisma = this.getPrisma();
    const conv = await prisma.conversation.findFirst({
      where: {
        id,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
        ...(actor.dashboardTier === DASHBOARD_TIERS.AGENT
          ? { OR: [{ assignedTo: actor.userId }, { assignedTo: null }] }
          : {}),
      },
    });
    if (!conv) {
      throw new NotFoundError('Conversation not found');
    }
    return conv;
  }

  async list(query: ListConversationsQuery, actor: ConversationActorContext) {
    const prisma = this.getPrisma();
    const where = this.buildScopedWhere(query, actor);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
        include: {
          lead: { select: { id: true, name: true, phone: true, stage: true } },
          assignedUser: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.conversation.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async update(id: string, dto: UpdateConversationDto, actor: ConversationActorContext) {
    const prisma = this.getPrisma();
    const existing = await this.findScopedConversation(id, actor);

    if (dto.assignedTo) {
      const targetUser = await prisma.user.findFirst({
        where: { id: dto.assignedTo, customerId: existing.customerId, deletedAt: null },
        select: { id: true },
      });
      if (!targetUser) {
        throw new BadRequestError('Assigned user does not belong to this workspace');
      }
    }

    return prisma.conversation.update({
      where: { id },
      data: {
        ...(dto.assignedTo !== undefined ? { assignedTo: dto.assignedTo } : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags as Prisma.InputJsonValue } : {}),
        ...(dto.optedOut !== undefined ? { optedOut: dto.optedOut } : {}),
        ...(dto.aiPaused !== undefined ? { aiPaused: dto.aiPaused } : {}),
        ...(dto.unreadCount !== undefined ? { unreadCount: dto.unreadCount } : {}),
      },
    });
  }

  async listMessages(
    conversationId: string,
    query: z.infer<typeof paginationQuerySchema>,
    actor: ConversationActorContext
  ) {
    const prisma = this.getPrisma();
    const conv = await this.findScopedConversation(conversationId, actor);
    const where: Prisma.MessageWhereInput = {
      customerId: conv.customerId,
      conversationId: conv.id,
    };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.message.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'asc' },
        include: {
          senderUser: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.message.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async sendMessage(
    conversationId: string,
    dto: SendMessageDto,
    actor: ConversationActorContext
  ) {
    const prisma = this.getPrisma();
    const conv = await this.findScopedConversation(conversationId, actor);

    if (conv.optedOut && !dto.isInternalNote) {
      throw new BadRequestError('Cannot send outbound message to an opted-out contact');
    }

    const now = new Date();
    const isNote = dto.isInternalNote || dto.messageType === 'note';

    return prisma.$transaction(async (tx) => {
      const msg = await tx.message.create({
        data: {
          customerId: conv.customerId,
          conversationId: conv.id,
          senderUserId: actor.userId,
          senderType: 'Agent',
          messageType: isNote ? 'note' : dto.messageType,
          body: dto.body,
          mediaUrl: dto.mediaUrl ?? null,
          mediaMimeType: dto.mediaMimeType ?? null,
          status: isNote ? 'sent' : 'queued',
          isInternalNote: isNote,
        },
      });

      if (!isNote) {
        await tx.conversation.update({
          where: { id: conv.id },
          data: {
            lastMessagePreview: dto.body.slice(0, 255),
            lastMessageAt: now,
            unreadCount: 0,
          },
        });
      }

      return msg;
    });
  }

  async retryMessage(messageId: string, actor: ConversationActorContext) {
    const prisma = this.getPrisma();
    const msg = await prisma.message.findFirst({
      where: {
        id: messageId,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
    });

    if (!msg) {
      throw new NotFoundError('Message not found');
    }

    if (msg.status !== 'failed') {
      throw new BadRequestError('Only failed messages can be retried');
    }

    return prisma.message.update({
      where: { id: msg.id },
      data: {
        status: 'queued',
        errorReason: null,
      },
    });
  }
}
