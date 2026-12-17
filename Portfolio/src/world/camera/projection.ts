import { sampleCamera } from "@/world/camera/cameraPath";
import { viewPose } from "@/world/camera/portrait";

/**
 * Projects a world point to normalized stage coordinates (0..1, origin
 * top-left) using exactly the pose CameraDirector renders for this progress
 * and aspect. Pure: no camera instance, no allocation shared across calls.
 *
 * `camera.lookAt` builds the basis with +Z pointing from the target back to
 * the camera; screen right is `cross(forward, worldUp)` and screen up is
 * `cross(right, forward)`. Vertical fov is what three's PerspectiveCamera
 * stores, so `halfH = depth * tan(fov / 2)`.
 */
export type StagePoint = {
  /** 0 at the left edge, 1 at the right. */
  x: number;
  /** 0 at the top edge, 1 at the bottom. */
  y: number;
};

export function projectWorldPoint(
  point: readonly [number, number, number],
  progress: number,
  width: number,
  height: number,
): StagePoint | null {
  if (width <= 0 || height <= 0) return null;

  const aspect = width / height;
  const view = viewPose(sampleCamera(progress), progress, aspect);
  const [px, py, pz] = view.position;
  const [tx, ty, tz] = view.target;

  let fx = tx - px;
  let fy = ty - py;
  let fz = tz - pz;
  const forwardLength = Math.hypot(fx, fy, fz);
  if (forwardLength < 0.0001) return null;
  fx /= forwardLength;
  fy /= forwardLength;
  fz /= forwardLength;

  // right = forward × worldUp (0, 1, 0); the y component is always 0.
  let rx = -fz;
  let rz = fx;
  const rightLength = Math.hypot(rx, rz);
  if (rightLength < 0.0001) return null; // Looking straight up or down.
  rx /= rightLength;
  rz /= rightLength;

  // up = right × forward.
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;

  const [wx, wy, wz] = point;
  const relX = wx - px;
  const relY = wy - py;
  const relZ = wz - pz;

  const depth = relX * fx + relY * fy + relZ * fz;
  if (depth <= 0.01) return null; // Behind the camera.

  const halfH = depth * Math.tan(((view.fov * Math.PI) / 180) / 2);
  const halfW = halfH * aspect;
  const relRight = relX * rx + relZ * rz;
  const relUp = relX * ux + relY * uy + relZ * uz;

  return {
    x: 0.5 + 0.5 * (relRight / halfW),
    y: 0.5 - 0.5 * (relUp / halfH),
  };
}
