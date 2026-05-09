/**
 * Streamed LOD manifest produced by @playcanvas/splat-transform.
 * The manifest sits at a stable URL on R2/CDN; chunk URLs are relative to it.
 */
export interface SplatManifest {
  version: number;
  format: 'sog' | 'compressed-ply';
  bbox: { min: [number, number, number]; max: [number, number, number] };
  chunks: Array<{
    url: string;
    bytes: number;
    lod: number;
  }>;
  defaultCamera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
}

export async function fetchManifest(manifestUrl: string): Promise<SplatManifest> {
  const response = await fetch(manifestUrl, { mode: 'cors' });
  if (!response.ok) {
    throw new Error(`Failed to fetch manifest: ${response.status}`);
  }
  const data = (await response.json()) as SplatManifest;
  if (data.version !== 1) {
    throw new Error(`Unsupported manifest version: ${data.version}`);
  }
  return data;
}

export function resolveChunkUrl(manifestUrl: string, chunkUrl: string): string {
  if (/^https?:\/\//.test(chunkUrl)) return chunkUrl;
  return new URL(chunkUrl, manifestUrl).toString();
}
