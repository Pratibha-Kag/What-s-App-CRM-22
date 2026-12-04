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
            'Truthfully reports readiness of configured dependencies (MySQL and Redis). In Phase 1, both are reported as not_configured.',
          responses: {
            '200': {
              description: 'All required dependencies are connected and ready',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    data: {
                      ready: true,
                      dependencies: {
                        mysql: { status: 'connected', detail: 'MySQL connection verified.' },
                        redis: { status: 'connected', detail: 'Redis connection verified.' },
                      },
                      timestamp: '2026-12-04T11:15:00.000Z',
                    },
                  },
                },
              },
            },
            '503': {
              description: 'One or more required dependencies are unavailable or not configured',
              content: {
                'application/json': {
                  example: {
                    success: true,
                    data: {
                      ready: false,
                      dependencies: {
                        mysql: {
                          status: 'not_configured',
                          detail: 'Prisma/MySQL is scheduled for Phase 3 and not configured in Phase 1.',
                        },
                        redis: {
                          status: 'not_configured',
                          detail: 'Redis/BullMQ is scheduled for a later phase and not configured in Phase 1.',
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
