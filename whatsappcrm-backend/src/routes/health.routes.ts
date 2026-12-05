import { Router } from 'express';
import { sendSuccess } from '../common/responses/apiResponse';
import type { DependencyReadiness } from '../common/types/api.types';
import { asyncHandler } from '../common/utils/asyncHandler';
import { checkPostgresReadiness } from '../config/database';
import type { AppEnv } from '../config/env';

export type ReadinessChecker = () => Promise<DependencyReadiness> | DependencyReadiness;

export function createDefaultReadinessChecker(env: Pick<AppEnv, 'DATABASE_URL'>): ReadinessChecker {
  return async () => {
    const postgres = env.DATABASE_URL
      ? await checkPostgresReadiness()
      : {
          status: 'not_configured' as const,
          detail: 'DATABASE_URL is not configured.',
        };

    return {
      postgres,
      redis: {
        status: 'not_configured',
        detail: 'Redis/BullMQ is scheduled for a later phase and not required yet.',
      },
    };
  };
}

export function createHealthRouter(
  env: Pick<AppEnv, 'NODE_ENV' | 'DATABASE_URL'>,
  checkReadiness: ReadinessChecker = createDefaultReadinessChecker(env)
): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    sendSuccess(res, {
      status: 'ok',
      service: 'whatsappcrm-backend',
      environment: env.NODE_ENV,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
    });
  });

  router.get(
    '/ready',
    asyncHandler(async (_req, res) => {
      const dependencies = await checkReadiness();
      const isReady = dependencies.postgres.status === 'connected';

      sendSuccess(
        res,
        {
          ready: isReady,
          dependencies,
          timestamp: new Date().toISOString(),
        },
        isReady ? 200 : 503
      );
    })
  );

  return router;
}
