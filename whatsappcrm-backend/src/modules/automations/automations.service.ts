import type { Prisma, PrismaClient } from '@prisma/client';
import { ACTIVE_ROLES, type ActiveRole } from '../../common/constants/roles';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import { enqueueAutomationJob } from '../../queues';
import type {
  CreateAutomationDto,
  ListAutomationsQuery,
  TestAutomationDto,
  UpdateAutomationDto,
} from './automations.dto';

export interface AutomationActorContext {
  userId: string;
  role: ActiveRole;
  tenantCustomerId: string | null;
}

export class AutomationsService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  private resolveCustomerId(
    dtoCustomerId: string | undefined,
    actor: AutomationActorContext
  ): string {
    const customerId =
      actor.role === ACTIVE_ROLES.SUPER_ADMIN
        ? (dtoCustomerId ?? actor.tenantCustomerId)
        : actor.tenantCustomerId;
    if (!customerId) {
      throw new BadRequestError('customerId is required');
    }
    return customerId;
  }

  async list(query: ListAutomationsQuery, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    const where: Prisma.AutomationWhereInput = {
      deletedAt: null,
      ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { type: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      prisma.automation.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.automation.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async create(dto: CreateAutomationDto, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    return prisma.automation.create({
      data: {
        customerId,
        templateId: dto.templateId ?? null,
        name: dto.name,
        description: dto.description ?? null,
        type: dto.type,
        triggerType: dto.triggerType,
        quietHours: dto.quietHours ? (dto.quietHours as Prisma.InputJsonValue) : undefined,
        conditions: dto.conditions ? (dto.conditions as Prisma.InputJsonValue) : undefined,
        audienceConfig: dto.audienceConfig
          ? (dto.audienceConfig as Prisma.InputJsonValue)
          : undefined,
        variableMappings: dto.variableMappings
          ? (dto.variableMappings as Prisma.InputJsonValue)
          : undefined,
        schedule: dto.schedule ? (dto.schedule as Prisma.InputJsonValue) : undefined,
        status: dto.status,
      },
    });
  }

  private async findScopedAutomation(id: string, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    const item = await prisma.automation.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
    });
    if (!item) {
      throw new NotFoundError('Automation not found');
    }
    return item;
  }

  async update(id: string, dto: UpdateAutomationDto, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedAutomation(id, actor);

    return prisma.automation.update({
      where: { id },
      data: {
        ...(dto.templateId !== undefined ? { templateId: dto.templateId } : {}),
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.triggerType !== undefined ? { triggerType: dto.triggerType } : {}),
        ...(dto.quietHours !== undefined
          ? { quietHours: dto.quietHours as Prisma.InputJsonValue }
          : {}),
        ...(dto.conditions !== undefined
          ? { conditions: dto.conditions as Prisma.InputJsonValue }
          : {}),
        ...(dto.audienceConfig !== undefined
          ? { audienceConfig: dto.audienceConfig as Prisma.InputJsonValue }
          : {}),
        ...(dto.variableMappings !== undefined
          ? { variableMappings: dto.variableMappings as Prisma.InputJsonValue }
          : {}),
        ...(dto.schedule !== undefined
          ? { schedule: dto.schedule as Prisma.InputJsonValue }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }

  async softDelete(id: string, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedAutomation(id, actor);
    await prisma.automation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async testRun(id: string, dto: TestAutomationDto, actor: AutomationActorContext) {
    const prisma = this.getPrisma();
    const automation = await this.findScopedAutomation(id, actor);

    const execRecord = await prisma.automationExecution.create({
      data: {
        customerId: automation.customerId,
        automationId: automation.id,
        recipientName: dto.recipientName,
        recipientPhone: dto.recipientPhone,
        status: 'Success',
        reason: 'Dry-run test execution recorded',
        isTest: true,
      },
    });

    enqueueAutomationJob({
      customerId: automation.customerId,
      automationId: automation.id,
      recipientPhone: dto.recipientPhone,
      recipientName: dto.recipientName,
    }).catch(() => {});

    return execRecord;
  }
}
