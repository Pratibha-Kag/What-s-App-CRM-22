import { Router } from 'express';
import { ACTIVE_ROLES } from '../../common/constants/roles';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import { createAuthenticateJwt } from '../../middleware/authenticateJwt';
import { requireRoles } from '../../middleware/requireRoles';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

export interface CreateSettingsRouterOptions {
  env?: AppEnv;
  settingsService?: SettingsService;
}

export function createSettingsRouter(options: CreateSettingsRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const settingsService = options.settingsService ?? new SettingsService(getPrismaClient);
  const controller = new SettingsController(settingsService);
  const authenticate = createAuthenticateJwt(env);

  const router = Router();
  router.use(authenticate);

  router.get('/branding', asyncHandler(controller.getBranding));
  router.put(
    '/branding',
    requireRoles(ACTIVE_ROLES.SUPER_ADMIN),
    asyncHandler(controller.updateBranding)
  );

  return router;
}
