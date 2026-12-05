import type { AppEnv } from './env';

export function buildOpenApiSpec(env: Pick<AppEnv, 'PORT' | 'API_PREFIX'>) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'WhatsApp CRM Backend API',
      version: '0.1.0',
      description:
        'Phase 1 Express + TypeScript modular monolith foundation. Health and readiness endpoints are active; database, authentication, and CRM modules are scheduled for later phases.',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Local development server',
      },
    ],
    tags: [
      { name: 'System', description: 'Liveness, readiness, and API metadata endpoints' },
      { name: 'Auth', description: 'JWT login, HttpOnly refresh token rotation, and profile management' },
      { name: 'Customers', description: 'Tenant workspace management (Super Admin & Customer Admin)' },
      { name: 'Users', description: 'Tenant-scoped user and agent management' },
      { name: 'Leads', description: 'Tenant-scoped lead management, assignment, merge, and CSV export' },
      { name: 'Contacts', description: 'Tenant-scoped contact directory and CSV export' },
      { name: 'Wallet', description: 'Tenant wallet balance, transactions, recharge intent, and gateway webhook' },
      { name: 'Billing', description: 'Platform billing overview, manual adjustments, and message pricing (Super Admin)' },
      { name: 'Channels', description: 'WhatsApp Business Cloud API channel connections' },
      { name: 'Webhooks', description: 'Meta WhatsApp webhook challenge and signed inbound events' },
      { name: 'Notifications', description: 'Role and tenant-scoped notification inbox' },
      { name: 'Settings', description: 'Platform branding and configuration' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Application liveness check',
          description: 'Confirms Express server is running without requiring MySQL or Redis.',
          responses: {
            '200': {
              description: 'Server is alive',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    data: {
                      status: 'ok',
                      service: 'whatsappcrm-backend',
                      environment: 'development',
                      uptimeSeconds: 12.34,
                      timestamp: '2026-12-04T11:15:00.000Z',
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/ready': {
        get: {
          tags: ['System'],
          summary: 'Dependency readiness check',
          description:
            'Truthfully reports readiness of configured dependencies (PostgreSQL and Redis). Returns 200 when PostgreSQL is connected, or 503 if unavailable.',
          responses: {
            '200': {
              description: 'PostgreSQL is connected and ready',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    data: {
                      ready: true,
                      dependencies: {
                        postgres: { status: 'connected', detail: 'PostgreSQL connection verified.' },
                        redis: {
                          status: 'not_configured',
                          detail: 'Redis/BullMQ is scheduled for a later phase and not required yet.',
                        },
                      },
                      timestamp: '2026-12-04T11:15:00.000Z',
                    },
                  },
                },
              },
            },
            '503': {
              description: 'PostgreSQL is unavailable or not configured',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    data: {
                      ready: false,
                      dependencies: {
                        postgres: {
                          status: 'not_configured',
                          detail: 'DATABASE_URL is not configured.',
                        },
                        redis: {
                          status: 'not_configured',
                          detail: 'Redis/BullMQ is scheduled for a later phase and not required yet.',
                        },
                      },
                      timestamp: '2026-12-04T11:15:00.000Z',
                    },
                  },
                },
              },
            },
          },
        },
      },
      [env.API_PREFIX]: {
        get: {
          tags: ['System'],
          summary: 'Versioned API metadata',
          responses: {
            '200': {
              description: 'API version metadata',
            },
          },
        },
      },
      [`${env.API_PREFIX}/auth/login`]: {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate user and issue JWT + HttpOnly refresh cookie',
          responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } },
        },
      },
      [`${env.API_PREFIX}/auth/refresh`]: {
        post: {
          tags: ['Auth'],
          summary: 'Rotate HttpOnly refresh token and issue new access token',
          responses: { '200': { description: 'Token rotated' }, '401': { description: 'Invalid or reused token' } },
        },
      },
      [`${env.API_PREFIX}/auth/logout`]: {
        post: {
          tags: ['Auth'],
          summary: 'Revoke refresh token and clear cookie',
          responses: { '200': { description: 'Logged out' } },
        },
      },
      [`${env.API_PREFIX}/auth/me`]: {
        get: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Get authenticated user profile',
          responses: { '200': { description: 'Authenticated user profile' }, '401': { description: 'Unauthorized' } },
        },
      },
      [`${env.API_PREFIX}/auth/profile`]: {
        patch: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Update own profile fields',
          responses: { '200': { description: 'Profile updated' }, '400': { description: 'Validation error' } },
        },
      },
      [`${env.API_PREFIX}/auth/change-password`]: {
        post: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Change own password and revoke active refresh sessions',
          responses: { '200': { description: 'Password changed' }, '401': { description: 'Incorrect current password' } },
        },
      },
      [`${env.API_PREFIX}/customers`]: {
        get: {
          tags: ['Customers'],
          security: [{ bearerAuth: [] }],
          summary: 'List customer workspaces (SUPER_ADMIN)',
          responses: { '200': { description: 'Paginated customers' }, '403': { description: 'Forbidden' } },
        },
        post: {
          tags: ['Customers'],
          security: [{ bearerAuth: [] }],
          summary: 'Create customer workspace (SUPER_ADMIN)',
          responses: { '201': { description: 'Customer created' } },
        },
      },
      [`${env.API_PREFIX}/customers/current`]: {
        get: {
          tags: ['Customers'],
          security: [{ bearerAuth: [] }],
          summary: 'Get current tenant workspace (CUSTOMER_ADMIN/ADMIN)',
          responses: { '200': { description: 'Current workspace' } },
        },
      },
      [`${env.API_PREFIX}/users`]: {
        get: {
          tags: ['Users'],
          security: [{ bearerAuth: [] }],
          summary: 'List tenant-scoped users',
          responses: { '200': { description: 'Paginated users' } },
        },
        post: {
          tags: ['Users'],
          security: [{ bearerAuth: [] }],
          summary: 'Create tenant user or agent',
          responses: { '201': { description: 'User created' } },
        },
      },
      [`${env.API_PREFIX}/leads`]: {
        get: {
          tags: ['Leads'],
          security: [{ bearerAuth: [] }],
          summary: 'List tenant-scoped leads',
          responses: { '200': { description: 'Paginated leads' } },
        },
        post: {
          tags: ['Leads'],
          security: [{ bearerAuth: [] }],
          summary: 'Create lead',
          responses: { '201': { description: 'Lead created' } },
        },
      },
      [`${env.API_PREFIX}/leads/export`]: {
        get: {
          tags: ['Leads'],
          security: [{ bearerAuth: [] }],
          summary: 'Export leads CSV (Admin/Super Admin only)',
          responses: { '200': { description: 'CSV export' }, '403': { description: 'Forbidden' } },
        },
      },
      [`${env.API_PREFIX}/contacts`]: {
        get: {
          tags: ['Contacts'],
          security: [{ bearerAuth: [] }],
          summary: 'List tenant-scoped contacts',
          responses: { '200': { description: 'Paginated contacts' } },
        },
        post: {
          tags: ['Contacts'],
          security: [{ bearerAuth: [] }],
          summary: 'Create contact',
          responses: { '201': { description: 'Contact created' } },
        },
      },
      [`${env.API_PREFIX}/wallet`]: {
        get: {
          tags: ['Wallet'],
          security: [{ bearerAuth: [] }],
          summary: 'Get tenant wallet summary and message pricing',
          responses: { '200': { description: 'Wallet summary' } },
        },
      },
      [`${env.API_PREFIX}/wallet/transactions`]: {
        get: {
          tags: ['Wallet'],
          security: [{ bearerAuth: [] }],
          summary: 'List immutable wallet transactions',
          responses: { '200': { description: 'Paginated transactions' } },
        },
      },
      [`${env.API_PREFIX}/wallet/webhook`]: {
        post: {
          tags: ['Wallet'],
          summary: 'Verified payment gateway webhook',
          responses: { '200': { description: 'Webhook processed idempotently' }, '401': { description: 'Invalid signature' } },
        },
      },
      [`${env.API_PREFIX}/billing/overview`]: {
        get: {
          tags: ['Billing'],
          security: [{ bearerAuth: [] }],
          summary: 'Platform billing overview (SUPER_ADMIN)',
          responses: { '200': { description: 'Billing overview' }, '403': { description: 'Forbidden' } },
        },
      },
      [`${env.API_PREFIX}/billing/adjust`]: {
        post: {
          tags: ['Billing'],
          security: [{ bearerAuth: [] }],
          summary: 'Atomic Credit/Debit wallet adjustment (SUPER_ADMIN)',
          responses: { '201': { description: 'Adjustment recorded' }, '400': { description: 'Insufficient balance' } },
        },
      },
      [`${env.API_PREFIX}/billing/pricing`]: {
        put: {
          tags: ['Billing'],
          security: [{ bearerAuth: [] }],
          summary: 'Update category unit price (SUPER_ADMIN)',
          responses: { '200': { description: 'Pricing updated' } },
        },
      },
      [`${env.API_PREFIX}/channels`]: {
        get: {
          tags: ['Channels'],
          security: [{ bearerAuth: [] }],
          summary: 'List connected channels for tenant',
          responses: { '200': { description: 'Channel list' } },
        },
      },
      [`${env.API_PREFIX}/channels/whatsapp/connect`]: {
        post: {
          tags: ['Channels'],
          security: [{ bearerAuth: [] }],
          summary: 'Connect WhatsApp Business Cloud API channel (AES-256-GCM encrypted)',
          responses: { '200': { description: 'Channel connected' } },
        },
      },
      [`${env.API_PREFIX}/channels/whatsapp/disconnect`]: {
        post: {
          tags: ['Channels'],
          security: [{ bearerAuth: [] }],
          summary: 'Disconnect WhatsApp channel',
          responses: { '200': { description: 'Channel disconnected' } },
        },
      },
      [`${env.API_PREFIX}/webhooks/meta`]: {
        get: {
          tags: ['Webhooks'],
          summary: 'Meta webhook verification challenge',
          responses: { '200': { description: 'Challenge echoed' }, '403': { description: 'Invalid token' } },
        },
        post: {
          tags: ['Webhooks'],
          summary: 'Receive signed Meta WhatsApp webhook events',
          responses: { '200': { description: 'Events processed' }, '401': { description: 'Invalid signature' } },
        },
      },
      [`${env.API_PREFIX}/notifications`]: {
        get: {
          tags: ['Notifications'],
          security: [{ bearerAuth: [] }],
          summary: 'List role and tenant-scoped notifications',
          responses: { '200': { description: 'Notifications list + unreadCount' } },
        },
      },
      [`${env.API_PREFIX}/settings/branding`]: {
        get: {
          tags: ['Settings'],
          security: [{ bearerAuth: [] }],
          summary: 'Get platform branding configuration',
          responses: { '200': { description: 'Branding settings' } },
        },
        put: {
          tags: ['Settings'],
          security: [{ bearerAuth: [] }],
          summary: 'Update platform branding (SUPER_ADMIN only)',
          responses: { '200': { description: 'Branding updated' }, '403': { description: 'Forbidden' } },
        },
      },
    },
  };
}
