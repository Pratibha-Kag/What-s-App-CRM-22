import http from 'node:http';
import { createApp } from './app';
import { disconnectDatabase } from './config/database';
import { getEnv } from './config/env';
import { createLogger } from './config/logger';
import { disconnectRedis } from './config/redis';
import { initQueuesAndWorkers, shutdownQueues } from './queues';
import { closeSocketServer, initSocketServer } from './realtime/socket';

const env = getEnv();
const logger = createLogger(env);
const app = createApp({ env });
const server = http.createServer(app);

initSocketServer(server, env, logger);
initQueuesAndWorkers(env, logger);

server.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, apiPrefix: env.API_PREFIX, nodeEnv: env.NODE_ENV },
    `WhatsApp CRM backend listening on http://localhost:${env.PORT}`
  );
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down HTTP server gracefully');
  server.close(async (err) => {
    try {
      await Promise.allSettled([
        closeSocketServer(),
        shutdownQueues(),
        disconnectRedis(),
        disconnectDatabase(),
      ]);
    } catch (dbErr) {
      logger.error({ err: dbErr }, 'Error disconnecting services during shutdown');
    }
    if (err) {
      logger.error({ err }, 'Error during HTTP server shutdown');
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
