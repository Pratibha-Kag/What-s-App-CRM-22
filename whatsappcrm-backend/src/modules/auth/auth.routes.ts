import { Router } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import { createAuthenticateJwt } from '../../middleware/authenticateJwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

export interface CreateAuthRouterOptions {
  env?: AppEnv;
  authService?: AuthService;
}

export function createAuthRouter(options: CreateAuthRouterOptions = {}): Router {
  const env = options.env ?? getEnv();
  const authService = options.authService ?? new AuthService(getPrismaClient, env);
  const controller = new AuthController(authService, env);
  const authenticate = createAuthenticateJwt(env);

  const router = Router();

  router.post('/login', asyncHandler(controller.login));
  router.post('/refresh', asyncHandler(controller.refresh));
  router.post('/logout', asyncHandler(controller.logout));
  router.get('/me', authenticate, asyncHandler(controller.me));
  router.patch('/profile', authenticate, asyncHandler(controller.updateProfile));
  router.post('/change-password', authenticate, asyncHandler(controller.changePassword));

  return router;
}
