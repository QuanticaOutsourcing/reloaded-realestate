import { describe, expect, it } from 'vitest';

import { resolveChunkUrl } from './manifest';

describe('resolveChunkUrl', () => {
  it('returns absolute URLs unchanged', () => {
    expect(
      resolveChunkUrl('https://cdn.test/manifest.json', 'https://cdn.test/chunk-0.bin'),
    ).toBe('https://cdn.test/chunk-0.bin');
  });

  it('resolves relative URLs against the manifest', () => {
    expect(resolveChunkUrl('https://cdn.test/tour/manifest.json', 'chunk-0.bin')).toBe(
      'https://cdn.test/tour/chunk-0.bin',
    );
  });

  it('handles parent-relative paths', () => {
    expect(
      resolveChunkUrl('https://cdn.test/tour/manifest.json', '../shared/chunk.bin'),
    ).toBe('https://cdn.test/shared/chunk.bin');
  });
});
