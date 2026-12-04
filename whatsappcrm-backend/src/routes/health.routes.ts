import { Router } from 'express';
import { sendSuccess } from '../common/responses/apiResponse';
import type { DependencyReadiness } from '../common/types/api.types';
import { asyncHandler } from '../common/utils/asyncHandler';
import type { AppEnv } from '../config/env';

export type ReadinessChecker = () => Promise<DependencyReadiness> | DependencyReadiness;

export const defaultReadinessChecker: ReadinessChecker = () => ({
  mysql: {
    status: 'not_configured',
    detail: 'Prisma/MySQL is scheduled for Phase 3 and not configured in Phase 1.',
  },
  redis: {
    status: 'not_configured',
    detail: 'Redis/BullMQ is scheduled for a later phase and not configured in Phase 1.',
  },
});

export function createHealthRouter(
  env: Pick<AppEnv, 'NODE_ENV'>,
  checkReadiness: ReadinessChecker = defaultReadinessChecker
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
      const allConnected =
        dependencies.mysql.status === 'connected' && dependencies.redis.status === 'connected';

      sendSuccess(
        res,
        {
          ready: allConnected,
          dependencies,
          timestamp: new Date().toISOString(),
        },
        allConnected ? 200 : 503
      );
    })
  );

  return router;
}
