/**
 * Mini KHUSLEN's route through the Round 3 kingdom.
 *
 * One continuous Catmull-Rom curve: the landing point at the top of the page,
 * seven project stops, the western run to the mansion gate, the interior
 * walk through the hobby room to the study, and the campfire terrace. The
 * curve and its arc-length table are computed once. Position is a pure
 * function of progress; the controller only adds gait/idle decoration on top.
 *
 * The anchors below put her *at* a stop while its chapter explains the
 * building (t does not change across the hold), then walk her to the next.
 * Chapter thresholds are in `src/data/journey.ts`; stop holds here match the
 * camera's `STOP_POSES` windows in `src/world/camera/cameraPath.ts`.
 */

import { clamp } from "@/lib/motion";

/** [x, z] waypoints on the kingdom ground. */
export const WAYPOINTS: Array<[number, number]> = [
  // Landing at the top of the page and the first stop.
  [-11.0, 12.6],
  [-10.6, 10.2],
  [-9.8, 8.0],
  [-8.8, 6.4],
  [-7.4, 5.8],
  // Landing → Унана.
  [-8.0, 3.2],
  [-10.4, 0.4],
  [-12.8, -2.6],
  [-14.8, -4.6],
  [-16.2, -6.2],
  // Унана → LOUVE.
  [-14.4, -8.6],
  [-12.2, -10.4],
  [-9.8, -10.2],
  [-7.8, -9.0],
  [-6.0, -6.8],
  // LOUVE → FORMA.
  [-4.4, -5.6],
  [-2.8, -4.0],
  [-1.2, -2.0],
  [0.2, 0.2],
  [1.0, 2.0],
  // FORMA → MONAD.
  [-0.2, 0.4],
  [-1.2, -2.4],
  [-1.8, -5.2],
  [-2.4, -7.6],
  [-2.8, -9.4],
  // MONAD → SOLARIS.
  [-0.6, -10.2],
  [0.8, -9.2],
  // SOLARIS → ТАЛЫН ТУУРАЙ.
  [-1.6, -8.4],
  [-4.0, -8.2],
  [-6.6, -8.8],
  [-8.4, -9.6],
  // ТАЛЫН ТУУРАЙ → the western meadow → mansion gate.
  [-10.6, -11.6],
  [-13.8, -13.0],
  [-17.4, -13.2],
  [-20.8, -11.8],
  [-23.6, -9.8],
  [-26.0, -7.2],
  [-28.0, -4.4],
  [-29.8, -1.2],
  [-31.0, 2.2],
  [-31.4, 5.6],
  [-30.6, 8.2],
  [-28.8, 9.6],
  // Through the front door, the entrance hall and the hobby room.
  [-27.4, 10.4],
  [-27.0, 11.8],
  [-28.6, 13.2],
  [-26.4, 13.6],
  [-24.2, 13.0],
  [-22.6, 14.0],
  [-23.4, 15.8],
  [-26.0, 16.4],
  [-28.6, 16.0],
  [-30.4, 14.4],
  [-30.0, 12.0],
  // The study desk and out to the rear terrace.
  [-27.8, 17.4],
  [-27.0, 19.6],
  [-26.6, 22.0],
  [-26.8, 24.0],
  [-27.0, 25.2],
];

/**
 * Progress anchors → normalized path parameter. Stop holds keep `t` constant
 * for the length of the explanation, so the character is stationary while the
 * camera pulls back and the visitor reads the chapter.
 */
const ANCHORS: Array<[number, number]> = [
  [0, 0],
  [0.25, 0],
  // Унана hold — matches camera STOP_POSES windows.
  [0.252, 0.1534],
  [0.308, 0.1534],
  // LOUVE hold
  [0.308, 0.2419],
  [0.368, 0.2419],
  // FORMA hold
  [0.368, 0.3171],
  [0.428, 0.3171],
  // MONAD hold
  [0.428, 0.3967],
  [0.478, 0.3967],
  // SOLARIS hold
  [0.478, 0.4247],
  [0.538, 0.4247],
  // ТАЛЫН ТУУРАЙ hold
  [0.538, 0.4872],
  [0.598, 0.4872],
  // Forest run toward the western meadow.
  [0.6, 0.55],
  [0.7, 0.72],
  // Cottage / garden interior.
  [0.74, 0.8],
  [0.82, 0.9],
  // Campfire
  [0.85, 0.96],
  [0.94, 1],
  // Closing: she holds the farewell pose as the book folds.
  [1, 1],
];

const SAMPLES_PER_SEGMENT = 22;

function catmull(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export type PathSample = {
  x: number;
  z: number;
  tx: number;
  tz: number;
  heading: number;
};

const POINTS: Array<{ x: number; z: number; distance: number }> = [];
let TOTAL = 1;

(function buildTable() {
  const raw: Array<[number, number]> = [];
  const count = WAYPOINTS.length;
  for (let segment = 0; segment < count - 1; segment += 1) {
    const p0 = WAYPOINTS[Math.max(0, segment - 1)];
    const p1 = WAYPOINTS[segment];
    const p2 = WAYPOINTS[segment + 1];
    const p3 = WAYPOINTS[Math.min(count - 1, segment + 2)];
    const stepCount = segment === count - 2 ? SAMPLES_PER_SEGMENT + 1 : SAMPLES_PER_SEGMENT;
    for (let step = 0; step < stepCount; step += 1) {
      const t = step / SAMPLES_PER_SEGMENT;
      raw.push([
        catmull(p0[0], p1[0], p2[0], p3[0], t),
        catmull(p0[1], p1[1], p2[1], p3[1], t),
      ]);
    }
  }
  let distance = 0;
  for (let i = 0; i < raw.length; i += 1) {
    if (i > 0) {
      distance += Math.hypot(
        raw[i][0] - raw[i - 1][0],
        raw[i][1] - raw[i - 1][1],
      );
    }
    POINTS.push({ x: raw[i][0], z: raw[i][1], distance });
  }
  TOTAL = Math.max(0.001, distance);
})();

export const PATH_LENGTH = TOTAL;
export const PATH_POINTS: Array<[number, number]> = POINTS.map((point) => [
  point.x,
  point.z,
]);

/** Normalized progress → normalized distance along the path. */
export function characterT(progress: number): number {
  const p = clamp(progress);
  if (p <= ANCHORS[0][0]) return 0;
  if (p >= ANCHORS[ANCHORS.length - 1][0]) return 1;
  for (let i = 0; i < ANCHORS.length - 1; i += 1) {
    const [p0, t0] = ANCHORS[i];
    const [p1, t1] = ANCHORS[i + 1];
    if (p >= p0 && p <= p1) {
      const local = (p - p0) / Math.max(0.0001, p1 - p0);
      return t0 + (t1 - t0) * local;
    }
  }
  return 1;
}

function indexForDistance(distance: number): number {
  const target = clamp(distance / TOTAL) * TOTAL;
  let low = 0;
  let high = POINTS.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (POINTS[mid].distance < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Sample position, tangent and heading at normalized path distance t. */
export function samplePathT(t: number): PathSample {
  const clamped = clamp(t);
  const distance = clamped * TOTAL;
  const index = indexForDistance(distance);
  const current = POINTS[index];
  const previous = POINTS[Math.max(0, index - 1)];
  const next = POINTS[Math.min(POINTS.length - 1, index + 1)];
  let tx = next.x - previous.x;
  let tz = next.z - previous.z;
  const length = Math.hypot(tx, tz) || 1;
  tx /= length;
  tz /= length;
  return {
    x: current.x,
    z: current.z,
    tx,
    tz,
    heading: Math.atan2(tx, tz),
  };
}

export function sampleCharacter(progress: number): PathSample {
  return samplePathT(characterT(progress));
}
