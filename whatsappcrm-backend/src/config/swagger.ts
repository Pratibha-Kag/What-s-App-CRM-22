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
    ],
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
    },
  };
}
