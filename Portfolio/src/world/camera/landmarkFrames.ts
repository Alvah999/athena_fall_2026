/**
 * Shared world-space stop / Places focus poses for the six project doors.
 * Kept separate from `cameraPath` so landmark data can import framing without
 * pulling the character path module.
 *
 * Poses are authored along proven clear view-rays (no roof/wall intersections
 * in this dense village), then pulled in along the ray so each building fills
 * ~50–65% of desktop width with ~10% margins. Automatic front-axis fitting
 * was rejected after captures showed nadir / roof-clip shots.
 */

import { BOOK } from "@/world/config";
import type { FramedPose } from "@/world/camera/framing";

type LandmarkFrameId =
  | "unana"
  | "louve"
  | "forma"
  | "monad"
  | "solaris"
  | "talyn";

/**
 * Safe wide poses from the pre-polish tour (page-local XYZ). Pulled closer
 * with `pull` < 1 along the view ray for architectural fill.
 */
const SAFE_WIDE: Record<
  LandmarkFrameId,
  { position: [number, number, number]; target: [number, number, number]; pull: number; fov: number }
> = {
  // South-east of the tailor — full façade + Унана sign, neighbouring roofs clear.
  unana: {
    position: [-6.0, 13.5, 6.5],
    target: [-18.5, 3.4, -7.5],
    pull: 0.72,
    fov: 42,
  },
  // South-east of the apothecary.
  louve: {
    // Courtyard is dense — keep near the proven wide ray so neighbouring
    // roofs do not fill the foreground.
    position: [10.5, 11.5, 8.0],
    target: [-2.8, 3.0, -4.2],
    pull: 0.95,
    fov: 44,
  },
  // North-west of the café — stays off the red roof that sits south.
  forma: {
    position: [-9.0, 12.5, 17.5],
    target: [2.4, 3.2, 1.4],
    pull: 0.68,
    fov: 42,
  },
  // East of the lodge.
  monad: {
    position: [8.0, 13.5, -1.5],
    target: [-4.8, 3.6, -11.4],
    pull: 0.7,
    fov: 42,
  },
  // West of the dome — neighbouring café roof stays out of frame.
  solaris: {
    position: [-12.5, 15.0, -4.0],
    target: [3.4, 4.4, -9.2],
    pull: 0.68,
    fov: 42,
  },
  // South-east of the stable — clear of the café roof to the NE.
  talyn: {
    position: [2.5, 14.0, -20.5],
    target: [-10.8, 3.2, -10.4],
    pull: 0.7,
    fov: 42,
  },
};

function pullAlongRay(
  position: [number, number, number],
  target: [number, number, number],
  pull: number,
): [number, number, number] {
  return [
    target[0] + (position[0] - target[0]) * pull,
    target[1] + (position[1] - target[1]) * pull,
    target[2] + (position[2] - target[2]) * pull,
  ];
}

export function buildingStopPose(id: LandmarkFrameId): FramedPose {
  const spec = SAFE_WIDE[id];
  const localPos = pullAlongRay(spec.position, spec.target, spec.pull);
  const y = BOOK.villageY;
  return {
    position: [localPos[0], localPos[1] + y, localPos[2]],
    target: [spec.target[0], spec.target[1] + y, spec.target[2]],
    fov: spec.fov,
  };
}

/** Public map so landmarks.ts / Places match authored scroll framing. */
export const LANDMARK_STOP_POSES: Record<LandmarkFrameId, FramedPose> = {
  unana: buildingStopPose("unana"),
  louve: buildingStopPose("louve"),
  forma: buildingStopPose("forma"),
  monad: buildingStopPose("monad"),
  solaris: buildingStopPose("solaris"),
  talyn: buildingStopPose("talyn"),
};
