import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true } as Parameters<typeof dotenv.config>[0]);

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z
    .string()
    .trim()
    .min(1)
    .refine((val) => val.startsWith('/'), 'API_PREFIX must start with /')
    .default('/api/v1'),
  CORS_ORIGINS: z
    .string()
    .trim()
    .default('http://localhost:3000')
    .transform((val) =>
      val
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
    .refine((origins) => origins.length > 0, 'CORS_ORIGINS must include at least one origin'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.string().trim().min(1).optional(),
  JWT_ACCESS_SECRET: z.string().trim().min(32).optional(),
  JWT_REFRESH_SECRET: z.string().trim().min(32).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: NodeJS.ProcessEnv): AppEnv {
  return envSchema.parse(rawEnv);
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
