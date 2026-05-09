import { describe, expect, it } from 'vitest';

import { QUEUE_NAMES } from './queue-names';

describe('QUEUE_NAMES', () => {
  it('exposes the three pipeline queues', () => {
    expect(QUEUE_NAMES.COLMAP).toBe('jobs:colmap');
    expect(QUEUE_NAMES.TRAIN).toBe('jobs:train');
    expect(QUEUE_NAMES.POSTPROCESS).toBe('jobs:postprocess');
  });

  it('queue names use the jobs: prefix', () => {
    for (const name of Object.values(QUEUE_NAMES)) {
      expect(name).toMatch(/^jobs:/);
    }
  });
});
