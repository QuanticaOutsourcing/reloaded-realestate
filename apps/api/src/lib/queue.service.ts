import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import IORedis, { type Redis } from 'ioredis';

export const QUEUE_NAMES = {
  COLMAP: 'jobs:colmap',
  TRAIN: 'jobs:train',
  POSTPROCESS: 'jobs:postprocess',
} as const;
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

export type Tier = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface JobPayload {
  jobId: string;
  tenantId: string;
  tourId: string;
  uploadBundleKey?: string;
  colmapKey?: string;
  imagesKey?: string;
  tier?: Tier;
  plyKey?: string;
}

@Injectable()
export class QueueService implements OnModuleDestroy {
  private readonly connection: Redis;
  private readonly queues: Map<QueueName, Queue<JobPayload>>;

  constructor() {
    const url = process.env.REDIS_URL;
    if (!url) throw new Error('REDIS_URL is required');
    this.connection = new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
    this.queues = new Map([
      [QUEUE_NAMES.COLMAP, new Queue<JobPayload>(QUEUE_NAMES.COLMAP, { connection: this.connection })],
      [QUEUE_NAMES.TRAIN, new Queue<JobPayload>(QUEUE_NAMES.TRAIN, { connection: this.connection })],
      [
        QUEUE_NAMES.POSTPROCESS,
        new Queue<JobPayload>(QUEUE_NAMES.POSTPROCESS, { connection: this.connection }),
      ],
    ]);
  }

  async enqueue(name: QueueName, payload: JobPayload): Promise<string> {
    const queue = this.queues.get(name);
    if (!queue) throw new Error(`Unknown queue: ${name}`);
    const job = await queue.add(name, payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 30_000 },
      removeOnComplete: { age: 7 * 24 * 3600, count: 1000 },
      removeOnFail: { age: 30 * 24 * 3600 },
    });
    if (!job.id) throw new Error('BullMQ did not return a job id');
    return job.id;
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.all([...this.queues.values()].map((q) => q.close()));
    await this.connection.quit();
  }
}
