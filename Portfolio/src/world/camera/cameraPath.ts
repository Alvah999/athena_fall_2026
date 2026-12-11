/**
 * Camera director data.
 *
 * `sampleCamera(p)` is a pure function of normalized progress. Round 3 has
 * four phases:
 *
 * - Bedroom (0 → .22): a real room, wide establishing shot, approach to the
 *   desk, close two-shot on the book, then a rise as the book opens and the
 *   camera dives into the spreading page.
 * - Tour (.22 → .66): a third-person camera that trails the guide along the
 *   lane. At each mid-chapter stop it eases to that building's authored pose
 *   so the whole façade and its sign are in frame while she turns and points.
 * - Mansion (.66 → .92): a wide reveal of the manor, the gate and front door,
 *   then interior keys through the entrance hall, hobby room and study.
 * - Campfire (.92 → 1): out through the rear terrace to the fire, where the
 *   final pose holds. `p=1` is intentionally a different view from `p=0`.
 *
 * All phase boundaries are keyed to the same pose on both sides, so forward
 * and reverse traversal render identically.
 */

import { clamp, mix, smoothstep } from "@/lib/motion";
import { LANDMARKS, type LandmarkId } from "@/data/landmarks";
import { BOOK } from "@/world/config";
import {
  PATH_LENGTH,
  characterT,
  sampleCharacter,
  samplePathT,
} from "@/world/character/characterPath";

export type CameraPose = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
};

type Key = {
  t: number;
  position: [number, number, number];
  target: [number, number, number];
};

const FOV = 32;

export const TOUR_START = 0.22;
export const MANSION_START = 0.66;
export const CAMPFIRE_START = 0.92;

function hermite(
  a: [number, number, number],
  b: [number, number, number],
  tangentA: [number, number, number],
  tangentB: [number, number, number],
  u: number,
): [number, number, number] {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return [
    h00 * a[0] + h10 * tangentA[0] + h01 * b[0] + h11 * tangentB[0],
    h00 * a[1] + h10 * tangentA[1] + h01 * b[1] + h11 * tangentB[1],
    h00 * a[2] + h10 * tangentA[2] + h01 * b[2] + h11 * tangentB[2],
  ];
}

function sampleKeys(keys: Key[], p: number): CameraPose {
  if (p <= keys[0].t) {
    return { position: keys[0].position, target: keys[0].target, fov: FOV };
  }
  const last = keys[keys.length - 1];
  if (p >= last.t) {
    return { position: last.position, target: last.target, fov: FOV };
  }
  let index = 0;
  for (let i = 0; i < keys.length - 1; i += 1) {
    if (p >= keys[i].t && p <= keys[i + 1].t) {
      index = i;
      break;
    }
  }
  const k0 = keys[index];
  const k1 = keys[index + 1];
  const span = Math.max(0.0001, k1.t - k0.t);
  const u = (p - k0.t) / span;
  const before = keys[Math.max(0, index - 1)];
  const after = keys[Math.min(keys.length - 1, index + 2)];

  const tangent = (
    prev: Key,
    next: Key,
  ): [[number, number, number], [number, number, number]] => {
    const dt = Math.max(0.0001, next.t - prev.t);
    return [
      [
        ((next.position[0] - prev.position[0]) / dt) * span,
        ((next.position[1] - prev.position[1]) / dt) * span,
        ((next.position[2] - prev.position[2]) / dt) * span,
      ],
      [
        ((next.target[0] - prev.target[0]) / dt) * span,
        ((next.target[1] - prev.target[1]) / dt) * span,
        ((next.target[2] - prev.target[2]) / dt) * span,
      ],
    ];
  };

  const startTangents = tangent(before, k1);
  const endTangents = tangent(k0, after);

  return {
    position: hermite(
      k0.position,
      k1.position,
      startTangents[0],
      endTangents[0],
      u,
    ),
    target: hermite(k0.target, k1.target, startTangents[1], endTangents[1], u),
    fov: FOV,
  };
}

/* ------------------------------------------------------------------ */
/* Trailing rig                                                        */
/* ------------------------------------------------------------------ */

type TrailingRig = {
  back: number;
  height: number;
  lead: number;
  side: number;
  /** Lateral aim offset (world space) added to the look target only. */
  aimX: number;
  aimZ: number;
};

/**
 * Tour rig. `back` is measured *along the lane* from the guide. The camera
 * lifts slightly on the long western run so the mansion can enter the frame
 * before the authored reveal takes over at .66.
 */
function trailingSettings(p: number): TrailingRig {
  const keys: Array<
    [number, number, number, number, number, number, number]
  > = [
    // p, back, height, lead, side, aimX, aimZ
    [0.22, 8.4, 4.5, 2.0, -0.3, 0, 0],
    [0.3, 8.0, 3.3, 2.2, -0.4, 0, 0],
    [0.4, 7.8, 3.1, 2.2, -0.3, 0, 0],
    [0.5, 7.8, 3.1, 2.2, -0.2, 0, 0],
    [0.58, 8.0, 3.2, 2.2, -0.3, 0, 0],
    [0.64, 8.8, 3.8, 2.4, -0.2, 0, 0],
    [0.66, 9.4, 4.3, 2.5, -0.1, 0, 0],
  ];
  if (p <= keys[0][0]) {
    const [, back, height, lead, side, aimX, aimZ] = keys[0];
    return { back, height, lead, side, aimX, aimZ };
  }
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [p0, back0, height0, lead0, side0, aimX0, aimZ0] = keys[i];
    const [p1, back1, height1, lead1, side1, aimX1, aimZ1] = keys[i + 1];
    if (p <= p1) {
      const local = smoothstep(p0, p1, p);
      return {
        back: back0 + (back1 - back0) * local,
        height: height0 + (height1 - height0) * local,
        lead: lead0 + (lead1 - lead0) * local,
        side: side0 + (side1 - side0) * local,
        aimX: aimX0 + (aimX1 - aimX0) * local,
        aimZ: aimZ0 + (aimZ1 - aimZ0) * local,
      };
    }
  }
  const lastKey = keys[keys.length - 1];
  return {
    back: lastKey[1],
    height: lastKey[2],
    lead: lastKey[3],
    side: lastKey[4],
    aimX: lastKey[5],
    aimZ: lastKey[6],
  };
}

/**
 * Third-person camera that stays on the lane. The camera anchor is sampled
 * `back` metres behind the guide *along the path arc length*, so bends are
 * anticipated instead of corner-cut through buildings.
 */
function trailingCamera(p: number): CameraPose {
  const character = sampleCharacter(p);
  const { back, height, lead, side, aimX, aimZ } = trailingSettings(p);
  const travelled = characterT(p) * PATH_LENGTH - back;

  let anchorX: number;
  let anchorZ: number;
  let anchorTx: number;
  let anchorTz: number;
  if (travelled <= 0) {
    const start = samplePathT(0);
    anchorX = start.x + start.tx * travelled;
    anchorZ = start.z + start.tz * travelled;
    anchorTx = start.tx;
    anchorTz = start.tz;
  } else {
    const anchor = samplePathT(travelled / PATH_LENGTH);
    anchorX = anchor.x;
    anchorZ = anchor.z;
    anchorTx = anchor.tx;
    anchorTz = anchor.tz;
  }

  // Right of travel is (-tz, tx). A negative side places the camera slightly
  // left of the guide, leaving the character on the right third.
  const rx = -anchorTz;
  const rz = anchorTx;
  const groundY = BOOK.villageY;
  const position: [number, number, number] = [
    anchorX + rx * side,
    groundY + height,
    anchorZ + rz * side,
  ];
  const target: [number, number, number] = [
    character.x + character.tx * lead + aimX,
    groundY + 1.55,
    character.z + character.tz * lead + aimZ,
  ];
  return { position, target, fov: FOV };
}

/* ------------------------------------------------------------------ */
/* Per-building stop poses                                             */
/* ------------------------------------------------------------------ */

type StopPose = {
  id: LandmarkId;
  /** Hold window, matching the character's anchor holds. */
  start: number;
  end: number;
  pose: { position: [number, number, number]; target: [number, number, number] };
};

/**
 * Each landmark already carries an authored shot that frames the whole
 * façade and sign. Converting it to world space (the village group sits at
 * `BOOK.villageY`) reuses that composition; only the blend-in/out is new.
 */
const STOP_POSES: StopPose[] = LANDMARKS.map((landmark) => {
  const window: [number, number] =
    (
      {
        unana: [0.295, 0.325],
        louve: [0.355, 0.385],
        forma: [0.415, 0.445],
        monad: [0.475, 0.505],
        solaris: [0.535, 0.565],
        talyn: [0.595, 0.625],
      } as Record<LandmarkId, [number, number]>
    )[landmark.id] ?? [0, 0];
  return {
    id: landmark.id,
    start: window[0],
    end: window[1],
    pose: {
      position: [
        landmark.focus.position[0],
        landmark.focus.position[1] + BOOK.villageY,
        landmark.focus.position[2],
      ],
      target: [
        landmark.focus.target[0],
        landmark.focus.target[1] + BOOK.villageY,
        landmark.focus.target[2],
      ],
    },
  };
});

/** 0..1 stop-presence weight; peaks at 1 across the whole hold. */
function stopWeight(p: number, start: number, end: number): number {
  const fade = 0.012;
  return (
    smoothstep(start - fade, start + 0.004, p) *
    (1 - smoothstep(end - 0.004, end + fade, p))
  );
}

function tourCamera(p: number): CameraPose {
  const trail = trailingCamera(p);
  let best = 0;
  let stop: StopPose | null = null;
  for (const candidate of STOP_POSES) {
    const weight = stopWeight(p, candidate.start, candidate.end);
    if (weight > best) {
      best = weight;
      stop = candidate;
    }
  }
  if (!stop || best <= 0.0001) return trail;
  return {
    position: [
      mix(trail.position[0], stop.pose.position[0], best),
      mix(trail.position[1], stop.pose.position[1], best),
      mix(trail.position[2], stop.pose.position[2], best),
    ],
    target: [
      mix(trail.target[0], stop.pose.target[0], best),
      mix(trail.target[1], stop.pose.target[1], best),
      mix(trail.target[2], stop.pose.target[2], best),
    ],
    fov: FOV,
  };
}

/* ------------------------------------------------------------------ */
/* Authored phase keys                                                 */
/* ------------------------------------------------------------------ */

const TRAIL_START = trailingCamera(TOUR_START);
const MANSION_OPEN = trailingCamera(MANSION_START);

/**
 * Bedroom at human scale: the room, the desk and the lavender book are a small
 * physical set near the origin. The final key hands over to the trailing rig
 * in kingdom coordinates; the dive through the page hides the scale change.
 * Coordinates are provisional until the bedroom set lands (M2).
 */
const BEDROOM_KEYS: Key[] = [
  { t: 0, position: [3.4, 2.1, 4.2], target: [0, 1.0, -1.4] },
  { t: 0.03, position: [2.9, 1.85, 3.5], target: [-0.1, 1.02, -1.45] },
  { t: 0.05, position: [2.3, 1.55, 2.6], target: [-0.2, 1.05, -1.5] },
  { t: 0.08, position: [1.9, 1.45, 2.2], target: [-0.2, 1.05, -1.5] },
  { t: 0.1, position: [2.0, 1.5, 2.3], target: [-0.25, 1.1, -1.5] },
  { t: 0.13, position: [2.6, 2.0, 2.9], target: [-0.3, 1.05, -1.5] },
  { t: 0.16, position: [2.2, 3.4, 3.8], target: [-0.4, 0.8, -1.5] },
  { t: 0.19, position: [0.8, 6.5, 8], target: [-3.0, 0.9, -1.0] },
  { t: TOUR_START, position: TRAIL_START.position, target: TRAIL_START.target },
];

/**
 * Mansion: a reveal over the western meadow, the gate, the front door, then
 * interior keys. Interior coordinates assume the manor footprint
 * x ∈ [-32, -22], z ∈ [11, 19] (M5 builds to this contract).
 */
const MANSION_KEYS: Key[] = [
  { t: MANSION_START, position: MANSION_OPEN.position, target: MANSION_OPEN.target },
  { t: 0.685, position: [-13, 13, 16], target: [-26, 5.0, 9] },
  { t: 0.71, position: [-19, 8.5, 15], target: [-27.4, 4.4, 9.6] },
  { t: 0.735, position: [-25.2, 5.8, 15.0], target: [-27.8, 4.2, 10.4] },
  { t: 0.755, position: [-27.4, 5.2, 14.4], target: [-27.2, 4.2, 11.2] },
  { t: 0.785, position: [-27.6, 5.2, 15.8], target: [-27.0, 4.0, 13.8] },
  { t: 0.81, position: [-24.6, 5.0, 16.0], target: [-28.4, 3.9, 14.2] },
  { t: 0.835, position: [-27.8, 5.0, 18.0], target: [-24.8, 3.9, 14.8] },
  { t: 0.86, position: [-25.6, 5.0, 18.4], target: [-27.8, 4.2, 17.0] },
  { t: 0.885, position: [-25.2, 4.8, 18.6], target: [-27.9, 4.3, 17.6] },
  { t: 0.905, position: [-25.6, 4.9, 19.2], target: [-27.6, 4.2, 18.4] },
  {
    t: CAMPFIRE_START,
    position: [-26.8, 5.0, 20.8],
    target: [-27.0, 4.0, 18.8],
  },
];

const CAMPFIRE_OPEN = MANSION_KEYS[MANSION_KEYS.length - 1];

const CAMPFIRE_KEYS: Key[] = [
  {
    t: CAMPFIRE_START,
    position: CAMPFIRE_OPEN.position,
    target: CAMPFIRE_OPEN.target,
  },
  { t: 0.95, position: [-26.6, 4.6, 23.6], target: [-27.0, 3.8, 21.2] },
  { t: 1, position: [-29.4, 4.2, 28.4], target: [-27.0, 3.2, 24.9] },
];

/** The one pure camera pose used everywhere. */
export function sampleCamera(progress: number): CameraPose {
  const p = clamp(progress);

  if (p < TOUR_START) return sampleKeys(BEDROOM_KEYS, p);
  if (p < MANSION_START) return tourCamera(p);
  if (p < CAMPFIRE_START) return sampleKeys(MANSION_KEYS, p);
  return sampleKeys(CAMPFIRE_KEYS, p);
}

/** Round 3: the two endpoints are intentionally different views. */
export const CAMERA_ENDPOINTS = {
  start: sampleCamera(0),
  end: sampleCamera(1),
} as const;

export { trailingCamera };
