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
 * (weight 1).
 *
 * Indoors the pull stays modest so the camera cannot retreat through a wall —
 * the wider FOV carries the room. Outdoors the pull opens further so façades,
 * forest canopy and the campfire hill stay fully framed on a phone.
 */
export const PORTRAIT_KEYS: Array<[number, number, number]> = [
  // p, pull, fovAdd — outdoor keys pull farther so façades stay whole on phones.
  // Building stops pull a touch more so 50–65% desktop fill still reads on 390px.
  [0, 1.16, 18],
  [0.04, 1.14, 16],
  [0.08, 1.12, 15],
  [0.12, 1.18, 17],
  [0.15, 1.32, 18],
  [0.2, 1.38, 17],
  [0.25, 1.4, 15],
  [0.31, 1.48, 14],
  [0.37, 1.48, 14],
  [0.43, 1.5, 14],
  [0.48, 1.5, 14],
  [0.54, 1.5, 14],
  [0.6, 1.46, 16],
  [0.7, 1.4, 16],
  [0.76, 1.32, 16],
  [0.82, 1.28, 16],
  [0.85, 1.34, 15],
  [0.9, 1.38, 15],
  [0.95, 1.36, 16],
  [1, 1.16, 18],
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
 * The authored path stays untouched on desktop (portrait weight 0).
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
