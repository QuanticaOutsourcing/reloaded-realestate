/**
 * @reloaded/viewer-sdk
 *
 * PlayCanvas Engine wrapper for rendering 3D Gaussian Splatting tours.
 * Used by apps/viewer (public pages) and apps/web (dashboard preview).
 */

import type * as pc from 'playcanvas';
import type { Hotspot, Walkpoint } from '@reloaded/shared';

import { fetchManifest, resolveChunkUrl, type SplatManifest } from './manifest';
import { createControls, type ControlMode, type ControlsHandle } from './controls';
import { createHotspots, type HotspotsHandle } from './hotspots';

export type { SplatManifest } from './manifest';
export type { ControlMode } from './controls';
export type { Hotspot, Walkpoint } from '@reloaded/shared';

export interface ViewerConfig {
  container: HTMLElement;
  manifestUrl: string;
  hotspots?: Hotspot[];
  walkpoints?: Walkpoint[];
  mode?: ControlMode;
  branding?: {
    primaryColor?: string;
    logoUrl?: string;
    watermark?: boolean;
  };
  onLoad?: () => void;
  onProgress?: (progress: number) => void;
  onError?: (error: Error) => void;
  onHotspotClick?: (hotspotId: string) => void;
}

export interface ViewerInstance {
  destroy(): void;
  setMode(mode: ControlMode): void;
  flyTo(position: [number, number, number], lookAt?: [number, number, number]): Promise<void>;
  takeScreenshot(): Promise<Blob>;
}

export async function createViewer(config: ViewerConfig): Promise<ViewerInstance> {
  // Dynamic import keeps the host bundle small until the user actually opens a tour.
  const playcanvas = await import('playcanvas');

  let manifest: SplatManifest;
  try {
    manifest = await fetchManifest(config.manifestUrl);
  } catch (err) {
    config.onError?.(err instanceof Error ? err : new Error(String(err)));
    throw err;
  }

  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  config.container.style.position = config.container.style.position || 'relative';
  config.container.appendChild(canvas);

  const app = new playcanvas.Application(canvas, {
    graphicsDeviceOptions: { antialias: false, alpha: false, preferWebGl2: true },
  });
  app.setCanvasFillMode(playcanvas.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(playcanvas.RESOLUTION_AUTO);

  const camera = new playcanvas.Entity('camera');
  camera.addComponent('camera', {
    clearColor: new playcanvas.Color(0.05, 0.05, 0.07),
    fov: 60,
    nearClip: 0.1,
    farClip: 200,
  });
  if (manifest.defaultCamera) {
    const [x, y, z] = manifest.defaultCamera.position;
    camera.setPosition(x, y, z);
    const [tx, ty, tz] = manifest.defaultCamera.target;
    camera.lookAt(tx, ty, tz);
  } else {
    const [minX, minY, minZ] = manifest.bbox.min;
    const [maxX, maxY, maxZ] = manifest.bbox.max;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const cz = (minZ + maxZ) / 2;
    const radius = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
    camera.setPosition(cx, cy + radius * 0.2, cz + radius * 1.2);
    camera.lookAt(cx, cy, cz);
  }
  app.root.addChild(camera);

  const splatEntity = await loadSplat(playcanvas, app, config.manifestUrl, manifest, config.onProgress);

  const controls: ControlsHandle = createControls({
    app,
    camera,
    initialMode: config.mode ?? 'orbit',
  });

  const hotspots: HotspotsHandle = createHotspots({
    app,
    camera,
    container: config.container,
    hotspots: config.hotspots ?? [],
    onClick: config.onHotspotClick,
  });

  app.on('update', () => hotspots.update());
  app.start();
  config.onLoad?.();

  return {
    destroy() {
      controls.destroy();
      hotspots.destroy();
      splatEntity.destroy();
      app.destroy();
      canvas.remove();
    },
    setMode(mode) {
      controls.setMode(mode);
    },
    async flyTo(position, lookAt) {
      camera.setPosition(position[0], position[1], position[2]);
      if (lookAt) camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    },
    async takeScreenshot() {
      return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('canvas.toBlob returned null'));
        }, 'image/webp', 0.9);
      });
    },
  };
}

async function loadSplat(
  playcanvas: typeof pc,
  app: pc.Application,
  manifestUrl: string,
  manifest: SplatManifest,
  onProgress?: (progress: number) => void,
): Promise<pc.Entity> {
  // Highest LOD chunk is loaded first to give the user something on screen,
  // then progressively higher detail is streamed in. For the scaffold we just
  // load chunk 0 (lod 0 = coarsest) — full streaming is M2.5 work.
  const firstChunk = manifest.chunks[0];
  if (!firstChunk) throw new Error('Manifest has no chunks');
  const chunkUrl = resolveChunkUrl(manifestUrl, firstChunk.url);

  const asset = new playcanvas.Asset('splat', 'gsplat', { url: chunkUrl });
  app.assets.add(asset);
  app.assets.load(asset);

  await new Promise<void>((resolve, reject) => {
    asset.once('load', () => resolve());
    asset.once('error', (err: unknown) => reject(err instanceof Error ? err : new Error(String(err))));
  });

  onProgress?.(1);

  const entity = new playcanvas.Entity('splat');
  entity.addComponent('gsplat', { asset });
  app.root.addChild(entity);
  return entity;
}
