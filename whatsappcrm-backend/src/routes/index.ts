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

export interface CreateApiV1RouterOptions {
  env?: AppEnv;
  authService?: AuthService;
  customersService?: CustomersService;
  usersService?: UsersService;
  leadsService?: LeadsService;
  contactsService?: ContactsService;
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

  return router;
}
