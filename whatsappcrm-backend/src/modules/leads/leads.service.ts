import type { Prisma, PrismaClient } from '@prisma/client';
import { ACTIVE_ROLES, DASHBOARD_TIERS, type ActiveRole, type DashboardTier } from '../../common/constants/roles';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../../common/errors/AppError';
import { buildCsv } from '../../common/utils/csv';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import type {
  AssignLeadDto,
  CreateLeadDto,
  CreateLeadNoteDto,
  ListLeadsQuery,
  MergeLeadDto,
  UpdateLeadDto,
} from './leads.dto';

export interface LeadActorContext {
  userId: string;
  role: ActiveRole;
  dashboardTier: DashboardTier;
  tenantCustomerId: string | null;
  ipAddress?: string;
  userAgent?: string;
}

export class LeadsService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  private resolveCustomerId(dtoCustomerId: string | undefined, actor: LeadActorContext): string {
    const customerId =
      actor.role === ACTIVE_ROLES.SUPER_ADMIN
        ? (dtoCustomerId ?? actor.tenantCustomerId)
        : actor.tenantCustomerId;

    if (!customerId) {
      throw new BadRequestError('customerId is required');
    }
    return customerId;
  }

  private buildScopedWhere(query: Partial<ListLeadsQuery>, actor: LeadActorContext): Prisma.LeadWhereInput {
    const where: Prisma.LeadWhereInput = {
      deletedAt: null,
      ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      ...(query.stage ? { stage: query.stage } : {}),
      ...(query.source ? { source: query.source } : {}),
      ...(query.assignedTo ? { assignedTo: query.assignedTo } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { companyName: { contains: query.search, mode: 'insensitive' } },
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

  async list(query: ListLeadsQuery, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    const where = this.buildScopedWhere(query, actor);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          assignedUser: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.lead.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async create(dto: CreateLeadDto, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    const existing = await prisma.lead.findFirst({
      where: { customerId, phone: dto.phone, deletedAt: null },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError('A lead with this phone number already exists in this workspace');
    }

    return prisma.lead.create({
      data: {
        customerId,
        assignedTo:
          actor.dashboardTier === DASHBOARD_TIERS.AGENT ? actor.userId : (dto.assignedTo ?? null),
        name: dto.name,
        phone: dto.phone,
        email: dto.email ?? null,
        companyName: dto.companyName ?? null,
        country: dto.country ?? null,
        interestedCountry: dto.interestedCountry ?? null,
        source: dto.source,
        stage: dto.stage,
        consentStatus: dto.consentStatus,
        ...(dto.consentStatus === 'Opted_In' ? { consentDate: new Date() } : {}),
      },
    });
  }

  private async findScopedLead(id: string, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    const where: Prisma.LeadWhereInput = {
      id,
      deletedAt: null,
      ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
        ? { customerId: actor.tenantCustomerId }
        : {}),
      ...(actor.dashboardTier === DASHBOARD_TIERS.AGENT
        ? { OR: [{ assignedTo: actor.userId }, { assignedTo: null }] }
        : {}),
    };

    const lead = await prisma.lead.findFirst({ where });
    if (!lead) {
      throw new NotFoundError('Lead not found');
    }
    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedLead(id, actor);

    return prisma.lead.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.companyName !== undefined ? { companyName: dto.companyName } : {}),
        ...(dto.country !== undefined ? { country: dto.country } : {}),
        ...(dto.interestedCountry !== undefined ? { interestedCountry: dto.interestedCountry } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.stage !== undefined ? { stage: dto.stage } : {}),
        ...(dto.consentStatus !== undefined
          ? {
              consentStatus: dto.consentStatus,
              ...(dto.consentStatus === 'Opted_In' ? { consentDate: new Date() } : {}),
            }
          : {}),
        ...(dto.nextFollowupAt !== undefined ? { nextFollowupAt: dto.nextFollowupAt } : {}),
      },
    });
  }

  async assign(id: string, dto: AssignLeadDto, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    const lead = await this.findScopedLead(id, actor);

    if (dto.assignedTo) {
      const targetUser = await prisma.user.findFirst({
        where: { id: dto.assignedTo, customerId: lead.customerId, deletedAt: null },
        select: { id: true },
      });
      if (!targetUser) {
        throw new BadRequestError('Assigned user does not belong to this workspace');
      }
    }

    return prisma.lead.update({
      where: { id },
      data: { assignedTo: dto.assignedTo },
    });
  }

  async addNote(id: string, dto: CreateLeadNoteDto, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    const lead = await this.findScopedLead(id, actor);

    return prisma.leadNote.create({
      data: {
        customerId: lead.customerId,
        leadId: lead.id,
        userId: actor.userId,
        content: dto.content,
      },
    });
  }

  async merge(targetId: string, dto: MergeLeadDto, actor: LeadActorContext) {
    if (targetId === dto.sourceLeadId) {
      throw new BadRequestError('Cannot merge a lead with itself');
    }

    const prisma = this.getPrisma();
    const targetLead = await this.findScopedLead(targetId, actor);
    const sourceLead = await this.findScopedLead(dto.sourceLeadId, actor);

    if (targetLead.customerId !== sourceLead.customerId) {
      throw new BadRequestError('Cannot merge leads across different workspaces');
    }

    const now = new Date();
    return prisma.$transaction(async (tx) => {
      await tx.leadNote.updateMany({
        where: { leadId: sourceLead.id, customerId: targetLead.customerId },
        data: { leadId: targetLead.id },
      });
      await tx.contact.updateMany({
        where: { leadId: sourceLead.id, customerId: targetLead.customerId },
        data: { leadId: targetLead.id },
      });
      await tx.conversation.updateMany({
        where: { leadId: sourceLead.id, customerId: targetLead.customerId },
        data: { leadId: targetLead.id },
      });

      await tx.lead.update({
        where: { id: sourceLead.id },
        data: { deletedAt: now },
      });

      const merged = await tx.lead.update({
        where: { id: targetLead.id },
        data: {
          email: targetLead.email ?? sourceLead.email,
          companyName: targetLead.companyName ?? sourceLead.companyName,
          country: targetLead.country ?? sourceLead.country,
        },
      });

      await tx.auditLog.create({
        data: {
          customerId: targetLead.customerId,
          actorUserId: actor.userId,
          action: 'LEAD_MERGE',
          resourceType: 'Lead',
          resourceId: targetLead.id,
          ipAddress: actor.ipAddress?.slice(0, 64),
          userAgent: actor.userAgent?.slice(0, 255),
          afterState: { mergedFromLeadId: sourceLead.id },
        },
      });

      return merged;
    });
  }

  async softDelete(id: string, actor: LeadActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedLead(id, actor);
    await prisma.lead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async exportCsv(query: Partial<ListLeadsQuery>, actor: LeadActorContext): Promise<string> {
    const prisma = this.getPrisma();
    const where = this.buildScopedWhere(query, actor);
    const leads = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5000,
    });

    return buildCsv(
      ['ID', 'Name', 'Phone', 'Email', 'Company', 'Source', 'Stage', 'ConsentStatus', 'CreatedAt'],
      leads.map((l) => [
        l.id,
        l.name,
        l.phone,
        l.email,
        l.companyName,
        l.source,
        l.stage,
        l.consentStatus,
        l.createdAt instanceof Date ? l.createdAt.toISOString() : l.createdAt,
      ])
    );
  }
}
