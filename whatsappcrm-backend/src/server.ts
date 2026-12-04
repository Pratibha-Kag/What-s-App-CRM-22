import { createApp } from './app';
import { getEnv } from './config/env';
import { createLogger } from './config/logger';

const env = getEnv();
const logger = createLogger(env);
const app = createApp({ env });

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, apiPrefix: env.API_PREFIX, nodeEnv: env.NODE_ENV },
    `WhatsApp CRM backend listening on http://localhost:${env.PORT}`
  );
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down HTTP server gracefully');
  server.close((err) => {
    if (err) {
      logger.error({ err }, 'Error during HTTP server shutdown');
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
