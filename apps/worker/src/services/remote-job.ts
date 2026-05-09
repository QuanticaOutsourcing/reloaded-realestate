import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { runpod } from './runpod.client.js';

export type JobType = 'colmap' | 'train' | 'postprocess';

export interface RunRemoteJobOptions {
  jobType: JobType;
  tourId: string;
  /** Per-job env vars consumed by entrypoint.sh (INPUT_KEY, COLMAP_KEY, ...) */
  jobEnv: Record<string, string>;
  /** Override container disk (GB). Defaults: train 100, colmap 60, postprocess 30. */
  diskGb?: number;
  /** Tags purely for logging. */
  jobId: string;
}

export interface RunRemoteJobResult {
  podId: string;
  durationSec: number;
  costCents?: number;
}

const DEFAULT_DISK_GB: Record<JobType, number> = {
  colmap: 60,
  train: 100,
  postprocess: 30,
};

/**
 * Provision a RunPod pod, wait for the entrypoint to exit, then terminate
 * the pod. Throws on FAILED / TERMINATED / non-zero deduced status.
 *
 * The container is responsible for downloading inputs from R2, processing,
 * and uploading deterministic output keys. We only check that the pod
 * reached EXITED status.
 */
export async function runRemoteJob(opts: RunRemoteJobOptions): Promise<RunRemoteJobResult> {
  const baseEnv: Record<string, string> = {
    JOB_TYPE: opts.jobType,
    JOB_ID: opts.jobId,
    TOUR_ID: opts.tourId,
    R2_ACCOUNT_ID: env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET: env.R2_BUCKET,
  };
  const podEnv = { ...baseEnv, ...opts.jobEnv };

  const start = Date.now();
  const pod = await runpod.createPod({
    name: `tour-${opts.tourId}-${opts.jobType}-${opts.jobId.slice(0, 8)}`,
    imageName: env.RUNPOD_TEMPLATE_ID,
    gpuTypeIds: opts.jobType === 'postprocess' ? [] : [env.RUNPOD_GPU_TYPE],
    containerDiskInGb: opts.diskGb ?? DEFAULT_DISK_GB[opts.jobType],
    env: podEnv,
  });

  logger.info(
    { podId: pod.id, jobType: opts.jobType, tourId: opts.tourId },
    'runpod: pod created',
  );

  let final;
  try {
    final = await runpod.waitForPodExit(pod.id, {
      timeoutMs: opts.jobType === 'train' ? 90 * 60_000 : 30 * 60_000,
    });
  } finally {
    await runpod.terminatePod(pod.id).catch((err) => {
      logger.warn({ podId: pod.id, err }, 'terminatePod failed (best-effort)');
    });
  }

  const durationSec = Math.round((Date.now() - start) / 1000);

  if (final.status !== 'EXITED') {
    throw new Error(
      `pod ${pod.id} reached terminal status ${final.status} (job=${opts.jobType})`,
    );
  }

  const costCents =
    typeof final.costPerHr === 'number'
      ? Math.round(final.costPerHr * (durationSec / 3600) * 100)
      : undefined;

  logger.info(
    { podId: pod.id, jobType: opts.jobType, durationSec, costCents },
    'runpod: pod exited cleanly',
  );

  return { podId: pod.id, durationSec, costCents };
}
