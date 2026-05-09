import { Worker } from 'bullmq';

import { env } from './config/env.js';
import { createRedisConnection } from './queue/redis.js';
import { QUEUE_NAMES, type JobPayload } from './queue/queue-names.js';
import { colmapProcessor } from './processors/colmap.processor.js';
import { trainingProcessor } from './processors/training.processor.js';
import { postprocessProcessor } from './processors/postprocess.processor.js';
import { logger } from './utils/logger.js';

const connection = createRedisConnection();
const concurrency = env.WORKER_CONCURRENCY;

const workers = [
  new Worker<JobPayload>(QUEUE_NAMES.COLMAP, colmapProcessor, { connection, concurrency }),
  new Worker<JobPayload>(QUEUE_NAMES.TRAIN, trainingProcessor, { connection, concurrency }),
  new Worker<JobPayload>(QUEUE_NAMES.POSTPROCESS, postprocessProcessor, {
    connection,
    concurrency,
  }),
];

for (const worker of workers) {
  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, queue: worker.name, err: err.message }, 'job failed');
  });
  worker.on('completed', (job) => {
    logger.debug({ jobId: job.id, queue: worker.name }, 'job completed');
  });
}

logger.info({ queues: workers.map((w) => w.name), concurrency }, 'worker started');

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'shutting down');
  await Promise.all(workers.map((w) => w.close()));
  await connection.quit();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
