/**
 * Camera director data.
 *
 * `sampleCamera(p)` is a pure function of normalized progress. Phases follow
 * the KHUSLEN'S KINGDOM storyboard:
 *
 * - Bedroom (0 → .25): desk approach, jump, aerial descent into the village.
 * - Tour (.25 → .60): third-person trail with per-building stop poses.
 * - Forest (.60 → .70): wider outdoor tracking through wildlife country.
 * - Cottage (.70 → .85): garden / cottage framing (reuses mansion set).
 * - Campfire (.85 → .95): hilltop farewell.
 * - Closing (.95 → 1): aerial ascent and return to the exact opening pose.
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

export const TOUR_START = 0.25;
export const FOREST_START = 0.6;
export const COTTAGE_START = 0.7;
export const CAMPFIRE_START = 0.85;
export const CLOSE_START = 0.95;
/** @deprecated alias retained for older imports */
export const MANSION_START = COTTAGE_START;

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

type TrailingRig = {
  back: number;
  height: number;
  lead: number;
  side: number;
  aimX: number;
  aimZ: number;
};

function trailingSettings(p: number): TrailingRig {
  const keys: Array<
    [number, number, number, number, number, number, number]
  > = [
    // p, back, height, lead, side, aimX, aimZ
    [0.25, 9.2, 5.2, 2.2, -0.3, 0, 0],
    [0.31, 8.0, 3.4, 2.2, -0.4, 0, 0],
    [0.4, 7.8, 3.1, 2.2, -0.3, 0, 0],
    [0.5, 7.8, 3.1, 2.2, -0.2, 0, 0],
    [0.56, 8.0, 3.2, 2.2, -0.3, 0, 0],
    [0.6, 9.4, 4.8, 2.6, -0.2, 0, 0],
    [0.7, 9.0, 4.2, 2.4, -0.1, 0, 0],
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

type StopPose = {
  id: LandmarkId;
  start: number;
  end: number;
  pose: { position: [number, number, number]; target: [number, number, number] };
};

const STOP_POSES: StopPose[] = LANDMARKS.map((landmark) => {
  const window: [number, number] =
    (
      {
        unana: [0.26, 0.3],
        louve: [0.32, 0.36],
        forma: [0.38, 0.42],
        monad: [0.44, 0.47],
        solaris: [0.49, 0.53],
        talyn: [0.55, 0.59],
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

const TRAIL_START = trailingCamera(TOUR_START);
const COTTAGE_OPEN = trailingCamera(COTTAGE_START);

const OPENING_POSE: CameraPose = {
  position: [3.4, 2.1, 4.2],
  target: [0, 1.0, -1.4],
  fov: FOV,
};

const BEDROOM_KEYS: Key[] = [
  { t: 0, position: OPENING_POSE.position, target: OPENING_POSE.target },
  { t: 0.04, position: [2.9, 1.85, 3.5], target: [-0.1, 1.02, -1.45] },
  { t: 0.08, position: [1.9, 1.45, 2.2], target: [-0.2, 1.05, -1.5] },
  { t: 0.1, position: [2.0, 1.5, 2.3], target: [-0.25, 1.1, -1.5] },
  { t: 0.12, position: [2.6, 2.0, 2.9], target: [-0.3, 1.05, -1.5] },
  { t: 0.15, position: [2.2, 3.8, 4.2], target: [-0.4, 0.8, -1.5] },
  { t: 0.18, position: [0.8, 8.5, 10], target: [-3.0, 1.2, -1.0] },
  { t: 0.22, position: [-4.0, 14.0, 18], target: [-8.0, 2.0, 4.0] },
  { t: TOUR_START, position: TRAIL_START.position, target: TRAIL_START.target },
];

const FOREST_KEYS: Key[] = [
  {
    t: FOREST_START,
    position: trailingCamera(FOREST_START).position,
    target: trailingCamera(FOREST_START).target,
  },
  { t: 0.63, position: [-18, 7.5, -6], target: [-14, 2.2, -8] },
  { t: 0.66, position: [-22, 6.8, -2], target: [-20, 2.0, -6] },
  {
    t: COTTAGE_START,
    position: COTTAGE_OPEN.position,
    target: COTTAGE_OPEN.target,
  },
];

const COTTAGE_KEYS: Key[] = [
  { t: COTTAGE_START, position: COTTAGE_OPEN.position, target: COTTAGE_OPEN.target },
  { t: 0.735, position: [-19, 8.5, 15], target: [-27.4, 4.4, 9.6] },
  { t: 0.76, position: [-25.2, 5.8, 15.0], target: [-27.8, 4.2, 10.4] },
  { t: 0.79, position: [-27.4, 5.2, 14.4], target: [-27.2, 4.2, 11.2] },
  { t: 0.82, position: [-27.6, 5.2, 15.8], target: [-27.0, 4.0, 13.8] },
  {
    t: CAMPFIRE_START,
    position: [-26.8, 5.0, 20.8],
    target: [-27.0, 4.0, 18.8],
  },
];

const CAMPFIRE_OPEN = COTTAGE_KEYS[COTTAGE_KEYS.length - 1];

const CAMPFIRE_KEYS: Key[] = [
  {
    t: CAMPFIRE_START,
    position: CAMPFIRE_OPEN.position,
    target: CAMPFIRE_OPEN.target,
  },
  { t: 0.9, position: [-26.6, 4.6, 23.6], target: [-27.0, 3.8, 21.2] },
  { t: 0.94, position: [-29.4, 5.2, 28.4], target: [-27.0, 3.2, 24.9] },
];

const CLOSE_KEYS: Key[] = [
  {
    t: CLOSE_START,
    position: CAMPFIRE_KEYS[CAMPFIRE_KEYS.length - 1].position,
    target: CAMPFIRE_KEYS[CAMPFIRE_KEYS.length - 1].target,
  },
  { t: 0.97, position: [-8, 18, 22], target: [-12, 2, 4] },
  { t: 0.985, position: [2.2, 3.8, 4.2], target: [-0.3, 1.0, -1.4] },
  {
    t: 1,
    position: OPENING_POSE.position,
    target: OPENING_POSE.target,
  },
];

export function sampleCamera(progress: number): CameraPose {
  const p = clamp(progress);

  if (p < TOUR_START) return sampleKeys(BEDROOM_KEYS, p);
  if (p < FOREST_START) return tourCamera(p);
  if (p < COTTAGE_START) return sampleKeys(FOREST_KEYS, p);
  if (p < CAMPFIRE_START) return sampleKeys(COTTAGE_KEYS, p);
  if (p < CLOSE_START) return sampleKeys(CAMPFIRE_KEYS, p);
  return sampleKeys(CLOSE_KEYS, p);
}

/** Endpoints match: fold-close restores the opening composition. */
export const CAMERA_ENDPOINTS = {
  start: sampleCamera(0),
  end: sampleCamera(1),
} as const;

export { trailingCamera };
