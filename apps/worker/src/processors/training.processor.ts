import type { Job } from 'bullmq';

import { apiClient } from '../services/api-client.js';
import { r2 } from '../services/r2.service.js';
import { runRemoteJob } from '../services/remote-job.js';
import { logger } from '../utils/logger.js';
import type { JobPayload, TrainJobOutput } from '../queue/queue-names.js';

/**
 * TRAIN step: provision a GPU pod, the container downloads the COLMAP bundle +
 * images, runs gsplat for the configured tier's iteration budget, uploads the
 * resulting .ply.
 *
 * Output key (deterministic):
 *   tours/<tourId>/train/output.ply
 */
export async function trainingProcessor(job: Job<JobPayload>): Promise<TrainJobOutput> {
  const { jobId, tourId, colmapKey, imagesKey, tier } = job.data;
  if (!colmapKey || !imagesKey) {
    throw new Error('train job missing colmapKey/imagesKey');
  }
  const effectiveTier = tier ?? 'M';

  logger.info({ jobId, tourId, tier: effectiveTier }, 'train: started');
  await apiClient.sendJobEvent({
    event: 'job.started',
    jobId,
    startedAt: new Date().toISOString(),
  });

  const plyKey = `tours/${tourId}/train/output.ply`;

  let podResult;
  try {
    podResult = await runRemoteJob({
      jobType: 'train',
      jobId,
      tourId,
      jobEnv: {
        COLMAP_KEY: colmapKey,
        IMAGES_KEY: imagesKey,
        TIER: effectiveTier,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await apiClient.sendJobEvent({
      event: 'job.failed',
      jobId,
      error: message,
      finishedAt: new Date().toISOString(),
    });
    throw err;
  }

  if (!(await r2.exists(plyKey))) {
    const error = `train container exited but missing R2 output: ${plyKey}`;
    await apiClient.sendJobEvent({
      event: 'job.failed',
      jobId,
      error,
      finishedAt: new Date().toISOString(),
    });
    throw new Error(error);
  }

  const result: TrainJobOutput = { plyKey, tier: effectiveTier };
  await apiClient.sendJobEvent({
    event: 'job.succeeded',
    jobId,
    finishedAt: new Date().toISOString(),
    result: { ...result, podId: podResult.podId, durationSec: podResult.durationSec },
    costCents: podResult.costCents,
  });

  logger.info({ jobId, tourId, ...podResult }, 'train: done');
  return result;
}
