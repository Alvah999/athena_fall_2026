import { clamp, smoothstep } from "@/lib/motion";
import type { CameraPose } from "@/world/camera/cameraPath";

/**
 * Portrait-viewport adaptation, extracted from CameraDirector so the DOM
 * speech bubble can project to the exact same camera. Everything here is a
 * pure function of progress and aspect: no refs, no damping, no side effects.
 */

/** 0 on wide screens, 1 on a fully portrait frame. */
export function portraitWeight(aspect: number): number {
  return clamp((1.02 - aspect) / 0.5, 0, 1);
}

/**
 * Portrait adjustment keyed by progress: a pull factor along the view ray and
 * an additive field-of-view widening, authored for a fully portrait frame
 * (weight 1). Round 3 endpoints are intentionally different views, so there is
 * no shared endpoint row; each phase is composed on its own.
 *
 * Indoors the pull stays close to 1 so the camera cannot retreat through a
 * bedroom or mansion wall — the wider field of view carries the room instead.
 * Outdoors on the tour the pull widens enough to keep the whole façade and
 * sign in a narrow frame while the character points.
 */
export const PORTRAIT_KEYS: Array<[number, number, number]> = [
  // p, pull, fovAdd
  [0, 1.08, 30],
  [0.05, 1.06, 26],
  [0.1, 1.05, 26],
  [0.15, 1.15, 32],
  [0.2, 1.2, 36],
  [0.22, 1.35, 26],
  [0.3, 1.4, 24],
  [0.4, 1.4, 24],
  [0.5, 1.4, 24],
  [0.6, 1.4, 24],
  [0.66, 1.3, 26],
  // Mansion reveal and gate: stay outside the geometry, widen the frame.
  [0.7, 1.2, 30],
  [0.74, 1.15, 30],
  // Interior rooms are small; a wide lens reads better than backing through
  // a wall.
  [0.8, 1.1, 30],
  [0.86, 1.08, 30],
  [0.92, 1.12, 28],
  // Campfire: open the terrace and the sky.
  [0.96, 1.3, 26],
  [1, 1.35, 26],
];

export function portraitAdjust(p: number): { pull: number; fovAdd: number } {
  if (p <= PORTRAIT_KEYS[0][0]) {
    const [, pull, fovAdd] = PORTRAIT_KEYS[0];
    return { pull, fovAdd };
  }
  for (let i = 0; i < PORTRAIT_KEYS.length - 1; i += 1) {
    const [p0, pull0, fov0] = PORTRAIT_KEYS[i];
    const [p1, pull1, fov1] = PORTRAIT_KEYS[i + 1];
    if (p <= p1) {
      const local = smoothstep(p0, p1, p);
      return {
        pull: pull0 + (pull1 - pull0) * local,
        fovAdd: fov0 + (fov1 - fov0) * local,
      };
    }
  }
  const last = PORTRAIT_KEYS[PORTRAIT_KEYS.length - 1];
  return { pull: last[1], fovAdd: last[2] };
}

/**
 * Widen and pull the pose back along its own view ray for portrait screens.
 * The authored path stays untouched on desktop (portrait weight 0), and the
 * target keeps the subject composition, so only the field of view grows.
 */
export function responsivePose(
  pose: CameraPose,
  pull: number,
  fovAdd: number,
): CameraPose {
  if (pull === 1 && fovAdd === 0) return pose;
  const [tx, ty, tz] = pose.target;
  return {
    position: [
      tx + (pose.position[0] - tx) * pull,
      ty + (pose.position[1] - ty) * pull,
      tz + (pose.position[2] - tz) * pull,
    ],
    target: pose.target,
    fov: pose.fov + fovAdd,
  };
}

/**
 * The camera pose actually rendered for this progress and aspect ratio.
 * CameraDirector and the DOM projection both call this, so a world point maps
 * to the same screen position the renderer is using.
 */
export function viewPose(pose: CameraPose, p: number, aspect: number): CameraPose {
  const portrait = portraitWeight(aspect);
  const adjustment = portraitAdjust(p);
  return responsivePose(
    pose,
    1 + portrait * (adjustment.pull - 1),
    portrait * adjustment.fovAdd,
  );
}
