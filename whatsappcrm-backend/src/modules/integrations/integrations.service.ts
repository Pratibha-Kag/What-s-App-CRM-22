import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ACTIVE_ROLES, type ActiveRole } from '../../common/constants/roles';
import { BadRequestError, NotFoundError } from '../../common/errors/AppError';
import { encryptSecret } from '../../common/utils/crypto';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';

export const upsertLeadSourceDtoSchema = z
  .object({
    name: z.string().trim().min(2).max(128).optional(),
    connected: z.boolean().optional(),
    enabled: z.boolean().optional(),
    credentials: z.record(z.string(), z.unknown()).optional(),
    fieldMapping: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .strict();

export const upsertMetaAdsDtoSchema = z
  .object({
    connected: z.boolean().optional(),
    adAccountId: z.string().trim().max(64).nullable().optional(),
    pageName: z.string().trim().max(191).nullable().optional(),
    dailySpendCap: z.coerce.number().min(0).max(100000).nullable().optional(),
    conversionFeedback: z.boolean().optional(),
  })
  .strict();

export const createExternalIntegrationDtoSchema = z
  .object({
    softwareName: z.string().trim().min(2).max(128),
    category: z.string().trim().min(2).max(64),
    apiEndpoint: z.string().trim().url().max(255),
    authType: z.string().trim().min(2).max(32),
    apiKey: z.string().trim().min(4).max(512).optional(),
    enabled: z.boolean().default(true),
    mappings: z.record(z.string(), z.unknown()).nullable().optional(),
    syncPreferences: z.record(z.string(), z.unknown()).nullable().optional(),
  })
  .strict();

export const createInstagramRuleDtoSchema = z
  .object({
    keyword: z.string().trim().min(1).max(128),
    publicReply: z.string().trim().max(1000).nullable().optional(),
    privateReply: z.string().trim().min(1).max(1000),
    enabled: z.boolean().default(true),
  })
  .strict();

export const updateExternalIntegrationDtoSchema = createExternalIntegrationDtoSchema
  .partial()
  .strict()
  .refine((val) => Object.keys(val).length > 0, {
    message: 'At least one field must be provided to update external integration',
  });

export const updateInstagramRuleDtoSchema = createInstagramRuleDtoSchema
  .partial()
  .strict()
  .refine((val) => Object.keys(val).length > 0, {
    message: 'At least one field must be provided to update Instagram rule',
  });

export interface IntegrationActorContext {
  userId: string;
  role: ActiveRole;
  tenantCustomerId: string | null;
}

export class IntegrationsService {
  constructor(
    private readonly getPrisma: () => PrismaClient = getPrismaClient,
    private readonly env: AppEnv = getEnv()
  ) {}

  private requireCustomerId(actor: IntegrationActorContext): string {
    if (!actor.tenantCustomerId) {
      throw new BadRequestError('customerId is required');
    }
    return actor.tenantCustomerId;
  }

  // --- Lead Sources ---
  async listLeadSources(actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.leadSource.findMany({
      where: { customerId },
      select: {
        id: true,
        customerId: true,
        sourceKey: true,
        name: true,
        connected: true,
        enabled: true,
        receivedCount: true,
        lastSyncAt: true,
        lastTestStatus: true,
        fieldMapping: true,
        updatedAt: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async upsertLeadSource(
    sourceKey: string,
    dto: z.infer<typeof upsertLeadSourceDtoSchema>,
    actor: IntegrationActorContext
  ) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    const encryptedCreds = dto.credentials
      ? ({ encrypted: encryptSecret(JSON.stringify(dto.credentials), this.env) } as Prisma.InputJsonValue)
      : undefined;

    return prisma.leadSource.upsert({
      where: { customerId_sourceKey: { customerId, sourceKey } },
      update: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.connected !== undefined ? { connected: dto.connected } : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(encryptedCreds !== undefined ? { credentialsEncrypted: encryptedCreds } : {}),
        ...(dto.fieldMapping !== undefined
          ? { fieldMapping: dto.fieldMapping as Prisma.InputJsonValue }
          : {}),
      },
      create: {
        customerId,
        sourceKey,
        name: dto.name ?? sourceKey,
        connected: dto.connected ?? false,
        enabled: dto.enabled ?? false,
        ...(encryptedCreds !== undefined ? { credentialsEncrypted: encryptedCreds } : {}),
        ...(dto.fieldMapping !== undefined
          ? { fieldMapping: dto.fieldMapping as Prisma.InputJsonValue }
          : {}),
      },
      select: {
        id: true,
        customerId: true,
        sourceKey: true,
        name: true,
        connected: true,
        enabled: true,
        receivedCount: true,
        lastSyncAt: true,
        lastTestStatus: true,
        fieldMapping: true,
        updatedAt: true,
      },
    });
  }

  // --- Meta Ads ---
  async getMetaAds(actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    const ws = await prisma.metaAdsWorkspace.findUnique({ where: { customerId } });
    if (!ws) {
      return {
        customerId,
        connected: false,
        adAccountId: null,
        pageName: null,
        dailySpendCap: null,
        conversionFeedback: false,
      };
    }
    return {
      ...ws,
      dailySpendCap: ws.dailySpendCap !== null ? Number(ws.dailySpendCap) : null,
    };
  }

  async upsertMetaAds(dto: z.infer<typeof upsertMetaAdsDtoSchema>, actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    const updated = await prisma.metaAdsWorkspace.upsert({
      where: { customerId },
      update: {
        ...(dto.connected !== undefined ? { connected: dto.connected } : {}),
        ...(dto.adAccountId !== undefined ? { adAccountId: dto.adAccountId } : {}),
        ...(dto.pageName !== undefined ? { pageName: dto.pageName } : {}),
        ...(dto.dailySpendCap !== undefined
          ? { dailySpendCap: dto.dailySpendCap !== null ? dto.dailySpendCap.toFixed(4) : null }
          : {}),
        ...(dto.conversionFeedback !== undefined
          ? { conversionFeedback: dto.conversionFeedback }
          : {}),
      },
      create: {
        customerId,
        connected: dto.connected ?? false,
        adAccountId: dto.adAccountId ?? null,
        pageName: dto.pageName ?? null,
        dailySpendCap:
          dto.dailySpendCap !== undefined && dto.dailySpendCap !== null
            ? dto.dailySpendCap.toFixed(4)
            : null,
        conversionFeedback: dto.conversionFeedback ?? false,
      },
    });

    return {
      ...updated,
      dailySpendCap: updated.dailySpendCap !== null ? Number(updated.dailySpendCap) : null,
    };
  }

  // --- External Integrations ---
  async listExternalIntegrations(actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.externalIntegration.findMany({
      where: { customerId, deletedAt: null },
      select: {
        id: true,
        customerId: true,
        softwareName: true,
        category: true,
        apiEndpoint: true,
        authType: true,
        connected: true,
        enabled: true,
        lastSyncAt: true,
        lastSyncStatus: true,
        mappings: true,
        syncPreferences: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createExternalIntegration(
    dto: z.infer<typeof createExternalIntegrationDtoSchema>,
    actor: IntegrationActorContext
  ) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.externalIntegration.create({
      data: {
        customerId,
        softwareName: dto.softwareName,
        category: dto.category,
        apiEndpoint: dto.apiEndpoint,
        authType: dto.authType,
        apiKeyEncrypted: dto.apiKey ? encryptSecret(dto.apiKey, this.env) : null,
        connected: Boolean(dto.apiKey),
        enabled: dto.enabled,
        mappings: dto.mappings ? (dto.mappings as Prisma.InputJsonValue) : undefined,
        syncPreferences: dto.syncPreferences
          ? (dto.syncPreferences as Prisma.InputJsonValue)
          : undefined,
      },
      select: {
        id: true,
        customerId: true,
        softwareName: true,
        category: true,
        apiEndpoint: true,
        authType: true,
        connected: true,
        enabled: true,
        createdAt: true,
      },
    });
  }

  async triggerExternalSync(id: string, actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const integration = await prisma.externalIntegration.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
    });
    if (!integration) throw new NotFoundError('External integration not found');

    const now = new Date();
    return prisma.$transaction(async (tx) => {
      await tx.externalIntegration.update({
        where: { id: integration.id },
        data: { lastSyncAt: now, lastSyncStatus: 'Success' },
      });

      return tx.externalSyncLog.create({
        data: {
          customerId: integration.customerId,
          integrationId: integration.id,
          action: 'MANUAL_SYNC',
          recordsProcessed: 0,
          successRecords: 0,
          failedRecords: 0,
          status: 'Success',
          message: 'Sync job recorded',
        },
      });
    });
  }

  // --- Instagram Comment Rules ---
  async listInstagramRules(actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.instagramCommentRule.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInstagramRule(
    dto: z.infer<typeof createInstagramRuleDtoSchema>,
    actor: IntegrationActorContext
  ) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.instagramCommentRule.create({
      data: {
        customerId,
        keyword: dto.keyword,
        publicReply: dto.publicReply ?? null,
        privateReply: dto.privateReply,
        enabled: dto.enabled,
      },
    });
  }

  async deleteInstagramRule(id: string, actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const existing = await prisma.instagramCommentRule.findFirst({
      where: {
        id,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('Instagram comment rule not found');
    await prisma.instagramCommentRule.delete({ where: { id } });
  }

  async updateExternalIntegration(
    id: string,
    dto: z.infer<typeof updateExternalIntegrationDtoSchema>,
    actor: IntegrationActorContext
  ) {
    const prisma = this.getPrisma();
    const existing = await prisma.externalIntegration.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('External integration not found');

    return prisma.externalIntegration.update({
      where: { id: existing.id },
      data: {
        ...(dto.softwareName !== undefined ? { softwareName: dto.softwareName } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.apiEndpoint !== undefined ? { apiEndpoint: dto.apiEndpoint } : {}),
        ...(dto.authType !== undefined ? { authType: dto.authType } : {}),
        ...(dto.apiKey !== undefined ? { apiKeyEncrypted: encryptSecret(dto.apiKey, this.env), connected: true } : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(dto.mappings !== undefined ? { mappings: dto.mappings as Prisma.InputJsonValue } : {}),
        ...(dto.syncPreferences !== undefined ? { syncPreferences: dto.syncPreferences as Prisma.InputJsonValue } : {}),
      },
      select: {
        id: true,
        customerId: true,
        softwareName: true,
        category: true,
        apiEndpoint: true,
        authType: true,
        connected: true,
        enabled: true,
        lastSyncAt: true,
        lastSyncStatus: true,
        mappings: true,
        syncPreferences: true,
        updatedAt: true,
      },
    });
  }

  async deleteExternalIntegration(id: string, actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const existing = await prisma.externalIntegration.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('External integration not found');
    await prisma.externalIntegration.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
  }

  async updateInstagramRule(
    id: string,
    dto: z.infer<typeof updateInstagramRuleDtoSchema>,
    actor: IntegrationActorContext
  ) {
    const prisma = this.getPrisma();
    const existing = await prisma.instagramCommentRule.findFirst({
      where: {
        id,
        ...(actor.role !== ACTIVE_ROLES.SUPER_ADMIN && actor.tenantCustomerId
          ? { customerId: actor.tenantCustomerId }
          : {}),
      },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('Instagram comment rule not found');
    return prisma.instagramCommentRule.update({
      where: { id: existing.id },
      data: {
        ...(dto.keyword !== undefined ? { keyword: dto.keyword } : {}),
        ...(dto.publicReply !== undefined ? { publicReply: dto.publicReply } : {}),
        ...(dto.privateReply !== undefined ? { privateReply: dto.privateReply } : {}),
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
      },
    });
  }

  async listInstagramLogs(actor: IntegrationActorContext) {
    const prisma = this.getPrisma();
    const customerId = this.requireCustomerId(actor);
    return prisma.instagramCommentLog.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
