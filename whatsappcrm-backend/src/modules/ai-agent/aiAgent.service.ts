import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ACTIVE_ROLES, type ActiveRole } from '../../common/constants/roles';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError';
import { encryptSecret } from '../../common/utils/crypto';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';

export const upsertAiAgentDtoSchema = z
  .object({
    customerId: z.string().uuid().optional(),
    agentEnabled: z.boolean().optional(),
    automationEnabled: z.boolean().optional(),
    selectedProvider: z.enum(['chatgpt', 'gemini', 'claude']).optional(),
    autoFallbackEnabled: z.boolean().optional(),
    fallbackProvider: z.enum(['chatgpt', 'gemini', 'claude']).nullable().optional(),
    monthlySpendCapUsd: z.coerce.number().min(0).max(10000).optional(),
    providerApiKey: z.string().trim().min(8).max(512).optional(),
    systemInstructions: z.string().trim().max(4000).nullable().optional(),
    settings: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .strict();

export const createKnowledgeDtoSchema = z
  .object({
    customerId: z.string().uuid().optional(),
    type: z.enum(['faq', 'document', 'product', 'policy']).default('faq'),
    title: z.string().trim().min(2).max(191),
    content: z.string().trim().min(2).max(10000),
  })
  .strict();

export const knowledgeIdParamsSchema = z.object({
  id: z.string().uuid('Valid knowledge item ID is required'),
});

export interface AiActorContext {
  userId: string;
  role: ActiveRole;
  tenantCustomerId: string | null;
}

export class AiAgentService {
  constructor(
    private readonly getPrisma: () => PrismaClient = getPrismaClient,
    private readonly env: AppEnv = getEnv()
  ) {}

  private resolveCustomerId(dtoCustomerId: string | undefined, actor: AiActorContext): string {
    const customerId =
      actor.role === ACTIVE_ROLES.SUPER_ADMIN
        ? (dtoCustomerId ?? actor.tenantCustomerId)
        : actor.tenantCustomerId;
    if (!customerId) throw new BadRequestError('customerId is required');
    return customerId;
  }

  async getWorkspaceAi(actor: AiActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(undefined, actor);

    const [config, knowledgeItems] = await Promise.all([
      prisma.aiAgentConfig.findUnique({
        where: { customerId },
        select: {
          id: true,
          customerId: true,
          agentEnabled: true,
          automationEnabled: true,
          selectedProvider: true,
          autoFallbackEnabled: true,
          fallbackProvider: true,
          monthlySpendCapUsd: true,
          systemInstructions: true,
          settings: true,
          updatedAt: true,
        },
      }),
      prisma.aiKnowledgeItem.findMany({
        where: { customerId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      config: config
        ? { ...config, monthlySpendCapUsd: Number(config.monthlySpendCapUsd) }
        : {
            customerId,
            agentEnabled: false,
            automationEnabled: false,
            selectedProvider: 'chatgpt',
            autoFallbackEnabled: true,
            fallbackProvider: null,
            monthlySpendCapUsd: 50,
            systemInstructions: null,
            settings: null,
          },
      knowledgeItems,
    };
  }

  async upsertConfig(dto: z.infer<typeof upsertAiAgentDtoSchema>, actor: AiActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    const encryptedCreds = dto.providerApiKey
      ? ({ apiKeyEncrypted: encryptSecret(dto.providerApiKey, this.env) } as Prisma.InputJsonValue)
      : undefined;

    const updated = await prisma.aiAgentConfig.upsert({
      where: { customerId },
      update: {
        ...(dto.agentEnabled !== undefined ? { agentEnabled: dto.agentEnabled } : {}),
        ...(dto.automationEnabled !== undefined ? { automationEnabled: dto.automationEnabled } : {}),
        ...(dto.selectedProvider !== undefined ? { selectedProvider: dto.selectedProvider } : {}),
        ...(dto.autoFallbackEnabled !== undefined
          ? { autoFallbackEnabled: dto.autoFallbackEnabled }
          : {}),
        ...(dto.fallbackProvider !== undefined ? { fallbackProvider: dto.fallbackProvider } : {}),
        ...(dto.monthlySpendCapUsd !== undefined
          ? { monthlySpendCapUsd: dto.monthlySpendCapUsd.toFixed(4) }
          : {}),
        ...(encryptedCreds !== undefined ? { providerCredentialsEncrypted: encryptedCreds } : {}),
        ...(dto.systemInstructions !== undefined
          ? { systemInstructions: dto.systemInstructions }
          : {}),
        ...(dto.settings !== undefined ? { settings: dto.settings as Prisma.InputJsonValue } : {}),
      },
      create: {
        customerId,
        agentEnabled: dto.agentEnabled ?? false,
        automationEnabled: dto.automationEnabled ?? false,
        selectedProvider: dto.selectedProvider ?? 'chatgpt',
        autoFallbackEnabled: dto.autoFallbackEnabled ?? true,
        fallbackProvider: dto.fallbackProvider ?? null,
        monthlySpendCapUsd: (dto.monthlySpendCapUsd ?? 50).toFixed(4),
        ...(encryptedCreds !== undefined ? { providerCredentialsEncrypted: encryptedCreds } : {}),
        systemInstructions: dto.systemInstructions ?? null,
        ...(dto.settings !== undefined ? { settings: dto.settings as Prisma.InputJsonValue } : {}),
      },
      select: {
        id: true,
        customerId: true,
        agentEnabled: true,
        automationEnabled: true,
        selectedProvider: true,
        autoFallbackEnabled: true,
        fallbackProvider: true,
        monthlySpendCapUsd: true,
        systemInstructions: true,
        settings: true,
        updatedAt: true,
      },
    });

    return {
      ...updated,
      monthlySpendCapUsd: Number(updated.monthlySpendCapUsd),
    };
  }

  async addKnowledge(dto: z.infer<typeof createKnowledgeDtoSchema>, actor: AiActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.resolveCustomerId(dto.customerId, actor);

    return prisma.aiKnowledgeItem.create({
      data: {
        customerId,
        type: dto.type,
        title: dto.title,
        content: dto.content,
      },
    });
  }

  async deleteKnowledge(id: string, actor: AiActorContext) {
    const prisma = this.getPrisma();
    const existing = await prisma.aiKnowledgeItem.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('Knowledge item not found');

    await prisma.aiKnowledgeItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
