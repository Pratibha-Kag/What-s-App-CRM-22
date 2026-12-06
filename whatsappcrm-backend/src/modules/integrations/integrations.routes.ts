import { Router } from 'express';
import { z } from 'zod';
import { DASHBOARD_TIERS } from '../../common/constants/roles';
import { UnauthorizedError } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/responses/apiResponse';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import { createAuthenticateJwt } from '../../middleware/authenticateJwt';
import { enforceTenantScope } from '../../middleware/enforceTenantScope';
import { requireDashboardTiers } from '../../middleware/requireRoles';
import {
  createExternalIntegrationDtoSchema,
  createInstagramRuleDtoSchema,
  IntegrationsService,
  updateExternalIntegrationDtoSchema,
  updateInstagramRuleDtoSchema,
  upsertLeadSourceDtoSchema,
  upsertMetaAdsDtoSchema,
} from './integrations.service';

const uuidParamsSchema = z.object({ id: z.string().uuid() });
const sourceKeyParamsSchema = z.object({ sourceKey: z.string().trim().min(2).max(64) });

export interface CreateIntegrationsRouterOptions {
  env?: AppEnv;
  integrationsService?: IntegrationsService;
}

function getActor(req: Parameters<Parameters<typeof asyncHandler>[0]>[0]) {
  if (!req.user) throw new UnauthorizedError();
  return {
    userId: req.user.userId,
    role: req.user.role,
    tenantCustomerId: req.tenantCustomerId ?? null,
  };
}

export function createLeadSourcesRouter(options: CreateIntegrationsRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const service = options.integrationsService ?? new IntegrationsService(getPrismaClient, env);
  const router = Router();
  router.use(
    createAuthenticateJwt(env),
    requireDashboardTiers(DASHBOARD_TIERS.SUPER_ADMIN, DASHBOARD_TIERS.CUSTOMER_ADMIN),
    enforceTenantScope()
  );

  router.get('/', asyncHandler(async (req, res) => {
    sendSuccess(res, await service.listLeadSources(getActor(req)));
  }));
  router.put('/:sourceKey', asyncHandler(async (req, res) => {
    const { sourceKey } = sourceKeyParamsSchema.parse(req.params);
    const dto = upsertLeadSourceDtoSchema.parse(req.body);
    sendSuccess(res, await service.upsertLeadSource(sourceKey, dto, getActor(req)));
  }));

  return router;
}

export function createMetaAdsRouter(options: CreateIntegrationsRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const service = options.integrationsService ?? new IntegrationsService(getPrismaClient, env);
  const router = Router();
  router.use(
    createAuthenticateJwt(env),
    requireDashboardTiers(DASHBOARD_TIERS.SUPER_ADMIN, DASHBOARD_TIERS.CUSTOMER_ADMIN),
    enforceTenantScope()
  );

  router.get('/', asyncHandler(async (req, res) => {
    sendSuccess(res, await service.getMetaAds(getActor(req)));
  }));
  router.put('/', asyncHandler(async (req, res) => {
    const dto = upsertMetaAdsDtoSchema.parse(req.body);
    sendSuccess(res, await service.upsertMetaAds(dto, getActor(req)));
  }));

  return router;
}

export function createExternalIntegrationsRouter(
  options: CreateIntegrationsRouterOptions = {}
): Router {
  const env = options.env ?? getEnv();
  const service = options.integrationsService ?? new IntegrationsService(getPrismaClient, env);
  const router = Router();
  router.use(
    createAuthenticateJwt(env),
    requireDashboardTiers(DASHBOARD_TIERS.SUPER_ADMIN, DASHBOARD_TIERS.CUSTOMER_ADMIN),
    enforceTenantScope()
  );

  router.get('/', asyncHandler(async (req, res) => {
    sendSuccess(res, await service.listExternalIntegrations(getActor(req)));
  }));
  router.post('/', asyncHandler(async (req, res) => {
    const dto = createExternalIntegrationDtoSchema.parse(req.body);
    sendSuccess(res, await service.createExternalIntegration(dto, getActor(req)), 201);
  }));
  router.patch('/:id', asyncHandler(async (req, res) => {
    const { id } = uuidParamsSchema.parse(req.params);
    const dto = updateExternalIntegrationDtoSchema.parse(req.body);
    sendSuccess(res, await service.updateExternalIntegration(id, dto, getActor(req)));
  }));
  router.delete('/:id', asyncHandler(async (req, res) => {
    const { id } = uuidParamsSchema.parse(req.params);
    await service.deleteExternalIntegration(id, getActor(req));
    sendSuccess(res, { deleted: true });
  }));
  router.post('/:id/sync', asyncHandler(async (req, res) => {
    const { id } = uuidParamsSchema.parse(req.params);
    sendSuccess(res, await service.triggerExternalSync(id, getActor(req)), 201);
  }));

  return router;
}

export function createInstagramRouter(options: CreateIntegrationsRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const service = options.integrationsService ?? new IntegrationsService(getPrismaClient, env);
  const router = Router();
  router.use(
    createAuthenticateJwt(env),
    requireDashboardTiers(DASHBOARD_TIERS.SUPER_ADMIN, DASHBOARD_TIERS.CUSTOMER_ADMIN),
    enforceTenantScope()
  );

  router.get('/comment-rules', asyncHandler(async (req, res) => {
    sendSuccess(res, await service.listInstagramRules(getActor(req)));
  }));
  router.post('/comment-rules', asyncHandler(async (req, res) => {
    const dto = createInstagramRuleDtoSchema.parse(req.body);
    sendSuccess(res, await service.createInstagramRule(dto, getActor(req)), 201);
  }));
  router.patch('/comment-rules/:id', asyncHandler(async (req, res) => {
    const { id } = uuidParamsSchema.parse(req.params);
    const dto = updateInstagramRuleDtoSchema.parse(req.body);
    sendSuccess(res, await service.updateInstagramRule(id, dto, getActor(req)));
  }));
  router.delete('/comment-rules/:id', asyncHandler(async (req, res) => {
    const { id } = uuidParamsSchema.parse(req.params);
    await service.deleteInstagramRule(id, getActor(req));
    sendSuccess(res, { deleted: true });
  }));
  router.get('/logs', asyncHandler(async (req, res) => {
    sendSuccess(res, await service.listInstagramLogs(getActor(req)));
  }));

  return router;
}
