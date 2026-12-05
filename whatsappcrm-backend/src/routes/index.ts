import { Router } from 'express';
import { sendSuccess } from '../common/responses/apiResponse';
import type { AppEnv } from '../config/env';
import { createAuthRouter } from '../modules/auth/auth.routes';
import type { AuthService } from '../modules/auth/auth.service';
import { createCustomersRouter } from '../modules/customers/customers.routes';
import type { CustomersService } from '../modules/customers/customers.service';
import { createLeadsRouter } from '../modules/leads/leads.routes';
import type { LeadsService } from '../modules/leads/leads.service';
import { createContactsRouter } from '../modules/contacts/contacts.routes';
import type { ContactsService } from '../modules/contacts/contacts.service';
import { createUsersRouter } from '../modules/users/users.routes';
import type { UsersService } from '../modules/users/users.service';
import { createWalletRouter } from '../modules/wallet/wallet.routes';
import type { WalletService } from '../modules/wallet/wallet.service';
import { createBillingRouter } from '../modules/billing/billing.routes';
import type { BillingService } from '../modules/billing/billing.service';
import { createChannelsRouter } from '../modules/channels/channels.routes';
import type { ChannelsService } from '../modules/channels/channels.service';
import { createWebhooksRouter } from '../modules/webhooks/webhooks.routes';
import type { WebhooksService } from '../modules/webhooks/webhooks.service';
import { createNotificationsRouter } from '../modules/notifications/notifications.routes';
import type { NotificationsService } from '../modules/notifications/notifications.service';
import { createSettingsRouter } from '../modules/settings/settings.routes';
import type { SettingsService } from '../modules/settings/settings.service';

export interface CreateApiV1RouterOptions {
  env?: AppEnv;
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
}

export function createApiV1Router(options: CreateApiV1RouterOptions = {}): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    sendSuccess(res, {
      service: 'whatsappcrm-backend',
      version: 'v1',
      status: 'active',
      docs: '/api/docs',
    });
  });

  router.use('/auth', createAuthRouter({ env: options.env, authService: options.authService }));
  router.use(
    '/customers',
    createCustomersRouter({ env: options.env, customersService: options.customersService })
  );
  router.use('/users', createUsersRouter({ env: options.env, usersService: options.usersService }));
  router.use('/leads', createLeadsRouter({ env: options.env, leadsService: options.leadsService }));
  router.use(
    '/contacts',
    createContactsRouter({ env: options.env, contactsService: options.contactsService })
  );
  router.use(
    '/wallet',
    createWalletRouter({ env: options.env, walletService: options.walletService })
  );
  router.use(
    '/billing',
    createBillingRouter({ env: options.env, billingService: options.billingService })
  );
  router.use(
    '/channels',
    createChannelsRouter({ env: options.env, channelsService: options.channelsService })
  );
  router.use(
    '/webhooks',
    createWebhooksRouter({ env: options.env, webhooksService: options.webhooksService })
  );
  router.use(
    '/notifications',
    createNotificationsRouter({
      env: options.env,
      notificationsService: options.notificationsService,
    })
  );
  router.use(
    '/settings',
    createSettingsRouter({ env: options.env, settingsService: options.settingsService })
  );

  return router;
}
