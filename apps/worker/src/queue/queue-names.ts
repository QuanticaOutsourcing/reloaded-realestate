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
  /** For COLMAP step: R2 key of the uploaded video/zip. */
  uploadBundleKey?: string;
  /** For TRAIN step: tarball with colmap sparse output. */
  colmapKey?: string;
  /** For TRAIN step: tarball with extracted images. */
  imagesKey?: string;
  /** For TRAIN step: pricing tier driving training budget. */
  tier?: Tier;
  /** For POSTPROCESS step: trained .ply key. */
  plyKey?: string;
}

export interface ColmapJobOutput {
  colmapKey: string;
  imagesKey: string;
}

export interface TrainJobOutput {
  plyKey: string;
  tier: Tier;
}

export interface PostprocessJobOutput {
  manifestKey: string;
  thumbnailKey: string;
  posterKey: string;
}
