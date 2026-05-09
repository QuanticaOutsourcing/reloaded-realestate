import type * as pc from 'playcanvas';

export type ControlMode = 'walk' | 'orbit';

export interface ControlsHandle {
  setMode(mode: ControlMode): void;
  destroy(): void;
}

interface ControlsOptions {
  app: pc.Application;
  camera: pc.Entity;
  initialMode: ControlMode;
  bounds?: { min: pc.Vec3; max: pc.Vec3 };
}

/**
 * Minimal camera controls. Walk mode = FPS-style WASD + mouse look.
 * Orbit mode = drag to rotate around target, scroll to zoom.
 *
 * TODO(M2): touch gestures, momentum, collision against walkable surface.
 */
export function createControls(opts: ControlsOptions): ControlsHandle {
  let mode: ControlMode = opts.initialMode;

  const onPointerMove = (e: PointerEvent): void => {
    if (mode === 'orbit') applyOrbit(opts.camera, e);
    else applyWalk(opts.camera, e);
  };

  const onWheel = (e: WheelEvent): void => {
    if (mode !== 'orbit') return;
    e.preventDefault();
    const forward = opts.camera.forward;
    opts.camera.translate(forward.x * -e.deltaY * 0.01, forward.y * -e.deltaY * 0.01, forward.z * -e.deltaY * 0.01);
  };

  const canvas = opts.app.graphicsDevice.canvas as HTMLCanvasElement;
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    setMode(next) {
      mode = next;
    },
    destroy() {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}

function applyOrbit(camera: pc.Entity, e: PointerEvent): void {
  if (e.buttons !== 1) return;
  const dx = e.movementX * 0.2;
  const dy = e.movementY * 0.2;
  const euler = camera.getLocalEulerAngles();
  camera.setLocalEulerAngles(euler.x - dy, euler.y - dx, euler.z);
}

function applyWalk(camera: pc.Entity, e: PointerEvent): void {
  if (!document.pointerLockElement) return;
  const dx = e.movementX * 0.1;
  const dy = e.movementY * 0.1;
  const euler = camera.getLocalEulerAngles();
  camera.setLocalEulerAngles(euler.x - dy, euler.y - dx, euler.z);
}
