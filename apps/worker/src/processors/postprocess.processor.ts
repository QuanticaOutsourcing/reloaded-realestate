import type { Job } from 'bullmq';

import { apiClient } from '../services/api-client.js';
import { r2 } from '../services/r2.service.js';
import { runRemoteJob } from '../services/remote-job.js';
import { logger } from '../utils/logger.js';
import type { JobPayload, PostprocessJobOutput } from '../queue/queue-names.js';

/**
 * POSTPROCESS step: CPU-only pod runs splat-transform on the .ply to produce
 * the streamed LOD manifest + chunks under tours/<tourId>/viewer/.
 *
 * The same container image is used; the entrypoint detects JOB_TYPE=postprocess
 * and runs the Node CLI instead of CUDA training.
 */
export async function postprocessProcessor(
  job: Job<JobPayload>,
): Promise<PostprocessJobOutput> {
  const { jobId, tourId, plyKey } = job.data;
  if (!plyKey) {
    throw new Error('postprocess job missing plyKey');
  }

  logger.info({ jobId, tourId }, 'postprocess: started');
  await apiClient.sendJobEvent({
    event: 'job.started',
    jobId,
    startedAt: new Date().toISOString(),
  });

  const manifestKey = `tours/${tourId}/viewer/manifest.json`;
  const thumbnailKey = `tours/${tourId}/viewer/thumbnail.webp`;
  const posterKey = `tours/${tourId}/viewer/poster.webp`;

  let podResult;
  try {
    podResult = await runRemoteJob({
      jobType: 'postprocess',
      jobId,
      tourId,
      jobEnv: { PLY_KEY: plyKey },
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

  if (!(await r2.exists(manifestKey))) {
    const error = `postprocess exited but missing manifest at ${manifestKey}`;
    await apiClient.sendJobEvent({
      event: 'job.failed',
      jobId,
      error,
      finishedAt: new Date().toISOString(),
    });
    throw new Error(error);
  }

  const result: PostprocessJobOutput = { manifestKey, thumbnailKey, posterKey };
  await apiClient.sendJobEvent({
    event: 'job.succeeded',
    jobId,
    finishedAt: new Date().toISOString(),
    result: { ...result, podId: podResult.podId, durationSec: podResult.durationSec },
    costCents: podResult.costCents,
  });

  logger.info({ jobId, tourId, ...podResult }, 'postprocess: done');
  return result;
}
