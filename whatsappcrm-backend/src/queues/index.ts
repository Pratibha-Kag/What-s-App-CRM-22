import { Queue, Worker, type Job } from 'bullmq';
import type { Logger } from 'pino';
import type { AppEnv } from '../config/env';
import { getRedisClient } from '../config/redis';

export interface OutboundMessageJobData {
  customerId: string;
  conversationId: string;
  messageId: string;
  channel: string;
}

export interface CampaignDispatchJobData {
  customerId: string;
  campaignId: string;
}

export interface AutomationRunJobData {
  customerId: string;
  automationId: string;
  recipientPhone: string;
  recipientName: string;
}

let messageQueue: Queue<OutboundMessageJobData> | null = null;
let campaignQueue: Queue<CampaignDispatchJobData> | null = null;
let automationQueue: Queue<AutomationRunJobData> | null = null;
const activeWorkers: Worker[] = [];

export function initQueuesAndWorkers(env: AppEnv, logger: Logger): boolean {
  if (!env.REDIS_URL) {
    logger.info('REDIS_URL not set; BullMQ background queues disabled (Phase 1 REST mode active)');
    return false;
  }

  const connection = getRedisClient(env);
  if (!connection) return false;

  const bullConnection = connection as unknown as import('bullmq').ConnectionOptions;

  messageQueue = new Queue<OutboundMessageJobData>('message-outbound', {
    connection: bullConnection,
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 100 },
  });

  campaignQueue = new Queue<CampaignDispatchJobData>('campaign-dispatch', {
    connection: bullConnection,
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 3000 }, removeOnComplete: 100 },
  });

  automationQueue = new Queue<AutomationRunJobData>('automation-runner', {
    connection: bullConnection,
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 100 },
  });

  const msgWorker = new Worker<OutboundMessageJobData>(
    'message-outbound',
    async (job: Job<OutboundMessageJobData>) => {
      logger.debug({ jobId: job.id, data: job.data }, 'Processed outbound message job');
    },
    { connection: bullConnection }
  );

  const campWorker = new Worker<CampaignDispatchJobData>(
    'campaign-dispatch',
    async (job: Job<CampaignDispatchJobData>) => {
      logger.debug({ jobId: job.id, data: job.data }, 'Processed campaign dispatch job');
    },
    { connection: bullConnection }
  );

  const autoWorker = new Worker<AutomationRunJobData>(
    'automation-runner',
    async (job: Job<AutomationRunJobData>) => {
      logger.debug({ jobId: job.id, data: job.data }, 'Processed automation runner job');
    },
    { connection: bullConnection }
  );

  [msgWorker, campWorker, autoWorker].forEach((w) => {
    w.on('error', (err) => logger.warn({ err }, 'BullMQ worker warning'));
    activeWorkers.push(w);
  });

  logger.info('BullMQ queues and workers initialized');
  return true;
}

export async function enqueueMessageJob(data: OutboundMessageJobData): Promise<{ queued: boolean }> {
  if (!messageQueue) return { queued: false };
  await messageQueue.add('send-outbound', data);
  return { queued: true };
}

export async function enqueueCampaignJob(data: CampaignDispatchJobData): Promise<{ queued: boolean }> {
  if (!campaignQueue) return { queued: false };
  await campaignQueue.add('dispatch-campaign', data);
  return { queued: true };
}

export async function enqueueAutomationJob(data: AutomationRunJobData): Promise<{ queued: boolean }> {
  if (!automationQueue) return { queued: false };
  await automationQueue.add('run-automation', data);
  return { queued: true };
}

export async function shutdownQueues(): Promise<void> {
  await Promise.allSettled([
    ...activeWorkers.map((w) => w.close()),
    messageQueue?.close(),
    campaignQueue?.close(),
    automationQueue?.close(),
  ]);
  activeWorkers.length = 0;
  messageQueue = null;
  campaignQueue = null;
  automationQueue = null;
}
