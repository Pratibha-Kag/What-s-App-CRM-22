import type { Prisma, PrismaClient } from '@prisma/client';
import { ACTIVE_ROLES, type ActiveRole } from '../../common/constants/roles';
import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/AppError';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import type {
  CreateTemplateDto,
  ListTemplatesQuery,
  UpdateTemplateDto,
} from './templates.dto';

export interface TemplateActorContext {
  userId: string;
  role: ActiveRole;
  tenantCustomerId: string | null;
}

export class TemplatesService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  private resolveCustomerId(dtoCustomerId: string | undefined, actor: TemplateActorContext): string {
    const customerId =
      actor.role === ACTIVE_ROLES.SUPER_ADMIN
        ? (dtoCustomerId ?? actor.tenantCustomerId)
        : actor.tenantCustomerId;
    if (!customerId) {
      throw new BadRequestError('customerId is required');
    }
    return customerId;
  }

  async list(query: ListTemplatesQuery, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    const where: Prisma.WhatsAppTemplateWhereInput = {
      deletedAt: null,
      ...(actor.tenantCustomerId ? { customerId: actor.tenantCustomerId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { title: { contains: query.search, mode: 'insensitive' } },
              { body: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      prisma.whatsAppTemplate.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.whatsAppTemplate.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async create(dto: CreateTemplateDto, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    const existing = await prisma.whatsAppTemplate.findFirst({
      where: { customerId, name: dto.name, language: dto.language, deletedAt: null },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictError('A template with this name and language already exists');
    }

    return prisma.whatsAppTemplate.create({
      data: {
        customerId,
        name: dto.name,
        title: dto.title,
        category: dto.category,
        language: dto.language,
        status: 'Draft',
        header: dto.header ? (dto.header as Prisma.InputJsonValue) : undefined,
        body: dto.body,
        footer: dto.footer ?? null,
        variables: dto.variables ? (dto.variables as Prisma.InputJsonValue) : undefined,
        buttons: dto.buttons ? (dto.buttons as Prisma.InputJsonValue) : undefined,
      },
    });
  }

  private async findScopedTemplate(id: string, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    const tpl = await prisma.whatsAppTemplate.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
    });
    if (!tpl) {
      throw new NotFoundError('WhatsApp template not found');
    }
    return tpl;
  }

  async update(id: string, dto: UpdateTemplateDto, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedTemplate(id, actor);

    return prisma.whatsAppTemplate.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.header !== undefined ? { header: dto.header as Prisma.InputJsonValue } : {}),
        ...(dto.body !== undefined ? { body: dto.body } : {}),
        ...(dto.footer !== undefined ? { footer: dto.footer } : {}),
        ...(dto.variables !== undefined
          ? { variables: dto.variables as Prisma.InputJsonValue }
          : {}),
        ...(dto.buttons !== undefined ? { buttons: dto.buttons as Prisma.InputJsonValue } : {}),
      },
    });
  }

  async submit(id: string, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    const tpl = await this.findScopedTemplate(id, actor);
    if (tpl.status === 'Approved') {
      throw new BadRequestError('Template is already approved');
    }

    return prisma.whatsAppTemplate.update({
      where: { id },
      data: {
        status: 'Pending',
        rejectionReason: null,
      },
    });
  }

  async softDelete(id: string, actor: TemplateActorContext) {
    const prisma = this.getPrisma();
    await this.findScopedTemplate(id, actor);
    await prisma.whatsAppTemplate.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
