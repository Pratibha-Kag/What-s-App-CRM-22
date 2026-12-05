import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

export interface CreateWebhooksRouterOptions {
  env?: AppEnv;
  webhooksService?: WebhooksService;
}

export function createWebhooksRouter(options: CreateWebhooksRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const webhooksService = options.webhooksService ?? new WebhooksService(getPrismaClient, env);
  const controller = new WebhooksController(webhooksService);

  const router = Router();
  router.get('/meta', controller.verifyMeta);
  router.post('/meta', asyncHandler(controller.receiveMeta));

  return router;
}
