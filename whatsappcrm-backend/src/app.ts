import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { getEnv, type AppEnv } from './config/env';
import { createHttpLogger, createLogger } from './config/logger';
import { buildOpenApiSpec } from './config/swagger';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler';
import type { AuthService } from './modules/auth/auth.service';
import type { BillingService } from './modules/billing/billing.service';
import type { ChannelsService } from './modules/channels/channels.service';
import type { ContactsService } from './modules/contacts/contacts.service';
import type { CustomersService } from './modules/customers/customers.service';
import type { LeadsService } from './modules/leads/leads.service';
import type { NotificationsService } from './modules/notifications/notifications.service';
import type { SettingsService } from './modules/settings/settings.service';
import type { UsersService } from './modules/users/users.service';
import type { WalletService } from './modules/wallet/wallet.service';
import type { WebhooksService } from './modules/webhooks/webhooks.service';
import { createHealthRouter, type ReadinessChecker } from './routes/health.routes';
import { createApiV1Router } from './routes/index';

export interface CreateAppOptions {
  env?: AppEnv;
  checkReadiness?: ReadinessChecker;
  authService?: AuthService;
  customersService?: CustomersService;
  usersService?: UsersService;
  leadsService?: LeadsService;
  contactsService?: ContactsService;
  walletService?: WalletService;
  billingService?: BillingService;
  channelsService?: ChannelsService;
  webhooksService?: WebhooksService;
  notificationsService?: NotificationsService;
  settingsService?: SettingsService;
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
  app.use(cookieParser());
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(createHttpLogger(logger));

  const openApiSpec = buildOpenApiSpec(env);
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use(createHealthRouter(env, options.checkReadiness));
  app.use(
    env.API_PREFIX,
    createApiV1Router({
      env,
      authService: options.authService,
      customersService: options.customersService,
      usersService: options.usersService,
      leadsService: options.leadsService,
      contactsService: options.contactsService,
      walletService: options.walletService,
      billingService: options.billingService,
      channelsService: options.channelsService,
      webhooksService: options.webhooksService,
      notificationsService: options.notificationsService,
      settingsService: options.settingsService,
    })
  );

  if (options.registerTestRoutes) {
    options.registerTestRoutes(app);
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger, env.NODE_ENV));

  return app;
}
