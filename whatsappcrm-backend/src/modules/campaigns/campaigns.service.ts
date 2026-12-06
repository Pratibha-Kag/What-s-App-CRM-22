import type { Prisma, PrismaClient } from '@prisma/client';
import { ACTIVE_ROLES, type ActiveRole } from '../../common/constants/roles';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import { enqueueCampaignJob } from '../../queues';
import type {
  CreateCampaignDto,
  ImportAudienceCsvDto,
  ListCampaignsQuery,
  UpdateCampaignDto,
} from './campaigns.dto';

export interface CampaignActorContext {
  userId: string;
  role: ActiveRole;
  tenantCustomerId: string | null;
}

export class CampaignsService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  private resolveCustomerId(dtoCustomerId: string | undefined, actor: CampaignActorContext): string {
    const customerId =
      actor.role === ACTIVE_ROLES.SUPER_ADMIN
        ? (dtoCustomerId ?? actor.tenantCustomerId)
        : actor.tenantCustomerId;
    if (!customerId) {
      throw new BadRequestError('customerId is required');
    }
    return customerId;
  }

  async list(query: ListCampaignsQuery, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const where: Prisma.CampaignWhereInput = {
      deletedAt: null,
      ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { audienceGroupName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.campaign.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async create(dto: CreateCampaignDto, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);
    const recipients = dto.recipients ?? [];

    return prisma.$transaction(async (tx) => {
      const campaign = await tx.campaign.create({
        data: {
          customerId,
          templateId: dto.templateId ?? null,
          channel: dto.channel,
          name: dto.name,
          description: dto.description ?? null,
          type: dto.type,
          status: dto.scheduledFor ? 'Scheduled' : 'Draft',
          audienceSource: dto.audienceSource,
          audienceGroupName: dto.audienceGroupName ?? null,
          totalRecipients: recipients.length,
          scheduledFor: dto.scheduledFor ?? null,
          timezone: dto.timezone ?? null,
          stats: { sent: 0, delivered: 0, read: 0, failed: 0 },
        },
      });

      if (recipients.length > 0) {
        await tx.campaignRecipient.createMany({
          data: recipients.map((r) => ({
            customerId,
            campaignId: campaign.id,
            name: r.name,
            phone: r.phone,
            status: 'Pending',
          })),
        });
      }

      return campaign;
    });
  }

  private async findScopedCampaign(id: string, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const campaign = await prisma.campaign.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
    });
    if (!campaign) {
      throw new NotFoundError('Campaign not found');
    }
    return campaign;
  }

  async transition(
    id: string,
    action: 'send' | 'pause' | 'resume' | 'cancel',
    actor: CampaignActorContext
  ) {
    const prisma = this.getPrisma();
    const campaign = await this.findScopedCampaign(id, actor);

    const allowedFrom: Record<typeof action, string[]> = {
      send: ['Draft', 'Scheduled'],
      pause: ['Running', 'Scheduled'],
      resume: ['Paused'],
      cancel: ['Draft', 'Scheduled', 'Running', 'Paused'],
    };

    if (!allowedFrom[action].includes(campaign.status)) {
      throw new BadRequestError(`Cannot ${action} campaign in ${campaign.status} status`);
    }

    const nextStatus =
      action === 'send' || action === 'resume'
        ? 'Running'
        : action === 'pause'
        ? 'Paused'
        : 'Cancelled';

    const updated = await prisma.campaign.update({
      where: { id },
      data: { status: nextStatus },
    });

    if (action === 'send' || action === 'resume') {
      enqueueCampaignJob({
        customerId: updated.customerId,
        campaignId: updated.id,
      }).catch(() => {});
    }

    return updated;
  }

  async listAudiences(actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    return prisma.audienceGroup.findMany({
      where: {
        ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { contacts: true } },
      },
    });
  }

  async importAudienceCsv(dto: ImportAudienceCsvDto, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    return prisma.$transaction(async (tx) => {
      const group = await tx.audienceGroup.upsert({
        where: {
          customerId_name: {
            customerId,
            name: dto.groupName,
          },
        },
        update: {},
        create: {
          customerId,
          name: dto.groupName,
        },
      });

      let importedCount = 0;
      for (const c of dto.contacts) {
        await tx.audienceContact.upsert({
          where: {
            customerId_phone: {
              customerId,
              phone: c.phone,
            },
          },
          update: {
            groupId: group.id,
            name: c.name,
            email: c.email ?? null,
            city: c.city ?? null,
            dob: c.dob ?? null,
            importSource: 'CSV',
          },
          create: {
            customerId,
            groupId: group.id,
            name: c.name,
            phone: c.phone,
            email: c.email ?? null,
            city: c.city ?? null,
            dob: c.dob ?? null,
            importSource: 'CSV',
          },
        });
        importedCount += 1;
      }

      return {
        group,
        importedCount,
      };
    });
  }

  async update(id: string, dto: UpdateCampaignDto, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const existing = await prisma.campaign.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError('Campaign not found');
    }

    return prisma.campaign.update({
      where: { id: existing.id },
      data: {
        ...(dto.templateId !== undefined ? { templateId: dto.templateId } : {}),
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.audienceGroupName !== undefined ? { audienceGroupName: dto.audienceGroupName } : {}),
        ...(dto.scheduledFor !== undefined ? { scheduledFor: dto.scheduledFor } : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
      },
      include: {
        template: { select: { id: true, name: true, title: true, category: true } },
        _count: { select: { recipients: true } },
      },
    });
  }

  async remove(id: string, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const existing = await prisma.campaign.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError('Campaign not found');
    }

    await prisma.campaign.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
  }

  async deleteAudience(id: string, actor: CampaignActorContext) {
    const prisma = this.getPrisma();
    const tenantWhere =
      actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
        ? { customerId: actor.tenantCustomerId }
        : {};

    const contact = await prisma.audienceContact.findFirst({
      where: { id, ...tenantWhere },
      select: { id: true },
    });
    if (contact) {
      await prisma.audienceContact.delete({ where: { id: contact.id } });
      return;
    }

    const group = await prisma.audienceGroup.findFirst({
      where: { id, ...tenantWhere },
      select: { id: true },
    });
    if (group) {
      await prisma.audienceGroup.delete({ where: { id: group.id } });
      return;
    }

    throw new NotFoundError('Audience record not found');
  }
}
