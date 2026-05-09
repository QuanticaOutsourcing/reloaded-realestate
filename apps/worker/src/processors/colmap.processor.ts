import type { Job } from 'bullmq';

import { apiClient } from '../services/api-client.js';
import { r2 } from '../services/r2.service.js';
import { runRemoteJob } from '../services/remote-job.js';
import { logger } from '../utils/logger.js';
import type { ColmapJobOutput, JobPayload } from '../queue/queue-names.js';

/**
 * COLMAP step: provision a GPU pod, the container downloads the upload bundle
 * from R2, extracts frames if it's a video, runs COLMAP, packs the sparse
 * model + images and uploads them back to R2.
 *
 * Output keys (deterministic, the entrypoint uploads to these paths):
 *   tours/<tourId>/colmap/colmap.tar.gz
 *   tours/<tourId>/colmap/images.tar.gz
 */
export async function colmapProcessor(job: Job<JobPayload>): Promise<ColmapJobOutput> {
  const { jobId, tourId, uploadBundleKey } = job.data;
  if (!uploadBundleKey) {
    throw new Error('colmap job missing uploadBundleKey');
  }

  logger.info({ jobId, tourId }, 'colmap: started');
  await apiClient.sendJobEvent({
    event: 'job.started',
    jobId,
    startedAt: new Date().toISOString(),
  });

  const colmapKey = `tours/${tourId}/colmap/colmap.tar.gz`;
  const imagesKey = `tours/${tourId}/colmap/images.tar.gz`;

  let podResult;
  try {
    podResult = await runRemoteJob({
      jobType: 'colmap',
      jobId,
      tourId,
      jobEnv: { INPUT_KEY: uploadBundleKey },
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

  // Verify the container actually pushed the deterministic outputs to R2.
  const [colmapExists, imagesExists] = await Promise.all([
    r2.exists(colmapKey),
    r2.exists(imagesKey),
  ]);
  if (!colmapExists || !imagesExists) {
    const missing = [
      !colmapExists ? colmapKey : null,
      !imagesExists ? imagesKey : null,
    ].filter(Boolean);
    const error = `colmap container exited but missing R2 outputs: ${missing.join(', ')}`;
    await apiClient.sendJobEvent({
      event: 'job.failed',
      jobId,
      error,
      finishedAt: new Date().toISOString(),
    });
    throw new Error(error);
  }

  const result: ColmapJobOutput = { colmapKey, imagesKey };
  await apiClient.sendJobEvent({
    event: 'job.succeeded',
    jobId,
    finishedAt: new Date().toISOString(),
    result: { ...result, podId: podResult.podId, durationSec: podResult.durationSec },
    costCents: podResult.costCents,
  });

  logger.info({ jobId, tourId, ...podResult }, 'colmap: done');
  return result;
}
