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
    },
  };
}
