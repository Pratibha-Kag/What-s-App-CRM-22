import { Router } from 'express';
import { sendSuccess } from '../common/responses/apiResponse';

export function createApiV1Router(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    sendSuccess(res, {
      service: 'whatsappcrm-backend',
      version: 'v1',
      status: 'foundation',
      docs: '/api/docs',
    });
  });

  return router;
}
