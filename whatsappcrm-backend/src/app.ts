import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { getEnv, type AppEnv } from './config/env';
import { createHttpLogger, createLogger } from './config/logger';
import { buildOpenApiSpec } from './config/swagger';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler';
import { createHealthRouter, type ReadinessChecker } from './routes/health.routes';
import { createApiV1Router } from './routes/index';

export interface CreateAppOptions {
  env?: AppEnv;
  checkReadiness?: ReadinessChecker;
  registerTestRoutes?: (app: Express) => void;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const env = options.env ?? getEnv();
  const logger = createLogger(env);
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(createHttpLogger(logger));

  const openApiSpec = buildOpenApiSpec(env);
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use(createHealthRouter(env, options.checkReadiness));
  app.use(env.API_PREFIX, createApiV1Router());

  if (options.registerTestRoutes) {
    options.registerTestRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger, env.NODE_ENV));

  return app;
}
