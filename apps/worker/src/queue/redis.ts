import IORedis, { type Redis } from 'ioredis';

import { env } from '../config/env.js';

export function createRedisConnection(): Redis {
  return new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}
