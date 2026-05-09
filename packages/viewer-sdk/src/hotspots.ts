import type * as pc from 'playcanvas';
import type { Hotspot } from '@reloaded/shared';

export interface HotspotsHandle {
  update(): void;
  destroy(): void;
}

interface HotspotsOptions {
  app: pc.Application;
  camera: pc.Entity;
  container: HTMLElement;
  hotspots: Hotspot[];
  onClick?: (hotspotId: string) => void;
}

/**
 * Render hotspots as HTML elements positioned above the WebGL canvas.
 * Each frame, we project each hotspot's 3D position to screen-space and update
 * its CSS transform. Hotspots behind the camera get hidden.
 */
export function createHotspots(opts: HotspotsOptions): HotspotsHandle {
  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.inset = '0';
  layer.style.pointerEvents = 'none';
  opts.container.appendChild(layer);

  const elements = new Map<string, HTMLElement>();
  for (const hotspot of opts.hotspots) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'rl-hotspot';
    el.dataset.hotspotId = hotspot.id;
    el.textContent = hotspot.label;
    el.style.position = 'absolute';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.pointerEvents = 'auto';
    el.addEventListener('click', () => opts.onClick?.(hotspot.id));
    layer.appendChild(el);
    elements.set(hotspot.id, el);
  }

  const cameraComponent = opts.camera.camera;
  const screen = { x: 0, y: 0, z: 0 };

  return {
    update() {
      if (!cameraComponent) return;
      const canvas = opts.app.graphicsDevice.canvas as HTMLCanvasElement;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      for (const hotspot of opts.hotspots) {
        const el = elements.get(hotspot.id);
        if (!el) continue;
        const [x, y, z] = hotspot.position;
        cameraComponent.worldToScreen(
          { x, y, z } as pc.Vec3,
          screen as unknown as pc.Vec3,
        );
        const inFront = screen.z >= 0 && screen.z <= 1;
        if (!inFront) {
          el.style.display = 'none';
          continue;
        }
        el.style.display = 'block';
        el.style.left = `${(screen.x / w) * 100}%`;
        el.style.top = `${(screen.y / h) * 100}%`;
      }
    },
    destroy() {
      layer.remove();
      elements.clear();
    },
  };
}
