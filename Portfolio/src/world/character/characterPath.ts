/**
 * Mini KHUSLEN's walk through the village.
 *
 * The curve and its arc-length table are computed once. Position is a pure
 * function of progress; the controller only adds gait/idle decoration on top.
 */

import { clamp } from "@/lib/motion";

/** [x, z] waypoints on the open page. */
export const WAYPOINTS: Array<[number, number]> = [
  [-9.0, 13.6],
  [-9.2, 11.0],
  [-9.8, 8.4],
  [-10.4, 6.0],
  [-10.6, 3.6],
  [-9.8, 1.2],
  [-7.6, -0.6],
  [-5.0, -1.8],
  [-2.6, -2.2],
  [-0.4, -3.4],
  [0.6, -6.2],
  [0.0, -8.8],
  [-2.0, -10.6],
  [-5.6, -8.6],
  [-8.6, -8.0],
  [-11.6, -7.4],
  [-14.6, -6.6],
  [-17.0, -5.2],
  [-19.4, -3.0],
  [-21.0, -0.2],
  [-22.8, 2.4],
  [-24.4, 4.6],
  [-25.6, 6.8],
  [-26.2, 8.6],
  [-26.4, 9.8],
];

/** Progress anchors → normalized path parameter. */
const ANCHORS: Array<[number, number]> = [
  [0.16, 0],
  [0.24, 0.04],
  [0.35, 0.17],
  [0.45, 0.33],
  [0.52, 0.46],
  [0.58, 0.58],
  [0.65, 0.72],
  [0.78, 0.88],
  [0.84, 0.94],
  [0.9, 1],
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
