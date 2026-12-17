/**
 * Camera director data.
 *
 * `sampleCamera(p)` is a pure function of normalized progress. Framing goals:
 * scene-specific cinematic composition via world-space subject bounds, wide
 * establishing shots, elevated third-person village tracking, custom front-¾
 * project-door holds, and fold-close endpoint parity with the opening.
 */

import { clamp, mix, smoothstep } from "@/lib/motion";
import type { LandmarkId } from "@/data/landmarks";
import { BOOK } from "@/world/config";
import { frameSubject } from "@/world/camera/framing";
import {
  LANDMARK_STOP_POSES,
  buildingStopPose,
} from "@/world/camera/landmarkFrames";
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
  fov?: number;
};

/** Desktop cinematic base; stops and interiors nudge per key. */
const FOV = 44;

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
  const fovOf = (key: Key) => key.fov ?? FOV;
  if (p <= keys[0].t) {
    return {
      position: keys[0].position,
      target: keys[0].target,
      fov: fovOf(keys[0]),
    };
  }
  const last = keys[keys.length - 1];
  if (p >= last.t) {
    return {
      position: last.position,
      target: last.target,
      fov: fovOf(last),
    };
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
  const eased = smoothstep(0, 1, u);

  return {
    position: hermite(
      k0.position,
      k1.position,
      startTangents[0],
      endTangents[0],
      u,
    ),
    target: hermite(k0.target, k1.target, startTangents[1], endTangents[1], u),
    fov: mix(fovOf(k0), fovOf(k1), eased),
  };
}

type TrailingRig = {
  back: number;
  height: number;
  lead: number;
  side: number;
  aimX: number;
  aimZ: number;
  fov: number;
};

function trailingSettings(p: number): TrailingRig {
  const keys: Array<
    [number, number, number, number, number, number, number, number]
  > = [
    // Elevated diagonal chase: character ~15–25% of screen height,
    // environment still readable between dense stops.
    // p, back, height, lead, side, aimX, aimZ, fov
    [0.25, 11.5, 7.4, 2.4, -2.2, 0, 0.35, 46],
    [0.31, 12.0, 7.6, 2.2, -2.4, 0, 0.2, 46],
    [0.4, 12.5, 7.8, 2.2, -2.6, 0, 0, 46],
    [0.5, 13.0, 8.2, 2.4, -2.8, 0, 0, 46],
    [0.56, 13.5, 8.5, 2.4, -2.8, 0, 0, 46],
    [0.6, 13.0, 9.0, 2.6, -1.8, 0, 0, 47],
    [0.7, 12.5, 8.6, 2.4, -1.2, 0, 0, 46],
  ];
  if (p <= keys[0][0]) {
    const [, back, height, lead, side, aimX, aimZ, fov] = keys[0];
    return { back, height, lead, side, aimX, aimZ, fov };
  }
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [p0, back0, height0, lead0, side0, aimX0, aimZ0, fov0] = keys[i];
    const [p1, back1, height1, lead1, side1, aimX1, aimZ1, fov1] = keys[i + 1];
    if (p <= p1) {
      const local = smoothstep(p0, p1, p);
      return {
        back: back0 + (back1 - back0) * local,
        height: height0 + (height1 - height0) * local,
        lead: lead0 + (lead1 - lead0) * local,
        side: side0 + (side1 - side0) * local,
        aimX: aimX0 + (aimX1 - aimX0) * local,
        aimZ: aimZ0 + (aimZ1 - aimZ0) * local,
        fov: fov0 + (fov1 - fov0) * local,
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
    fov: lastKey[7],
  };
}

function trailingCamera(p: number): CameraPose {
  const character = sampleCharacter(p);
  const { back, height, lead, side, aimX, aimZ, fov } = trailingSettings(p);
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
  return { position, target, fov };
}

type StopPose = {
  id: LandmarkId;
  start: number;
  end: number;
  pose: CameraPose;
};

/**
 * Wide stop holds: full façade + roof + sign with ~10% margins. Built from
 * world-space bounds so Places focus can clone the same pose.
 */
const STOP_POSES: StopPose[] = (
  [
    // Windows cover chapter midpoints / brief checkpoints so QA frames land
    // on the authored façade holds rather than the interstitial chase.
    { id: "unana", start: 0.252, end: 0.308 },
    { id: "louve", start: 0.308, end: 0.368 },
    { id: "forma", start: 0.368, end: 0.428 },
    { id: "monad", start: 0.428, end: 0.478 },
    { id: "solaris", start: 0.478, end: 0.538 },
    { id: "talyn", start: 0.538, end: 0.598 },
  ] as const
).map((entry) => ({
  ...entry,
  pose: buildingStopPose(entry.id),
}));

export { LANDMARK_STOP_POSES };

function stopWeight(p: number, start: number, end: number): number {
  const fade = 0.02;
  return (
    smoothstep(start - fade, start + 0.008, p) *
    (1 - smoothstep(end - 0.008, end + fade, p))
  );
}

function lerpPose(a: CameraPose, b: CameraPose, t: number): CameraPose {
  return {
    position: [
      mix(a.position[0], b.position[0], t),
      mix(a.position[1], b.position[1], t),
      mix(a.position[2], b.position[2], t),
    ],
    target: [
      mix(a.target[0], b.target[0], t),
      mix(a.target[1], b.target[1], t),
      mix(a.target[2], b.target[2], t),
    ],
    fov: mix(a.fov, b.fov, t),
  };
}

/**
 * Village tour: elevated chase for approach/exit and between stops; authored
 * façade holds while each building is being read.
 */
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
  if (stop && best > 0.0001) {
    return lerpPose(trail, stop.pose, best);
  }

  // Between stop windows: stay on the elevated chase — stop-to-stop lerps
  // collapse into nadir roof shots in this dense village layout.
  return {
    position: [trail.position[0], trail.position[1] + 1.8, trail.position[2]],
    target: trail.target,
    fov: Math.min(48, trail.fov + 1),
  };
}

const TRAIL_START = trailingCamera(TOUR_START);
const COTTAGE_OPEN = trailingCamera(COTTAGE_START);

/** Opening bedroom: Mini + entire book + desk, cozy wide establishing. */
const OPENING_POSE: CameraPose = {
  position: [4.15, 2.48, 5.35],
  target: [0.02, 1.05, -1.65],
  fov: 45,
};

const gy = BOOK.villageY;

/** Cottage exterior establishing — house ~50% width, garden visible. */
const COTTAGE_EXTERIOR = frameSubject(
  {
    center: [-26.4, gy + 3.4, 14.0],
    size: [14, 8.5, 16],
    yaw: 1.5,
  },
  {
    azimuthDeg: 22,
    elevationDeg: 28,
    fill: 0.52,
    fov: 46,
    margin: 0.12,
  },
);

/** Elevated dollhouse interior — hobby areas without wall press. */
const COTTAGE_INTERIOR: CameraPose = {
  position: [-18.5, gy + 11.5, 22.0],
  target: [-26.8, gy + 2.8, 14.5],
  fov: 48,
};

/** Campfire farewell: Mini + fire + cottage + sky. */
const CAMPFIRE_POSE: CameraPose = {
  position: [-16.5, gy + 6.4, 34.5],
  target: [-25.5, gy + 2.0, 23.5],
  fov: 48,
};

const BEDROOM_KEYS: Key[] = [
  // Wide cozy establishing — Mini, book and desk fully in frame.
  { t: 0, position: OPENING_POSE.position, target: OPENING_POSE.target, fov: 46 },
  // Gradual approach; never crop her or the closed book.
  {
    t: 0.04,
    position: [4.05, 2.48, 5.15],
    target: [-0.02, 1.06, -1.48],
    fov: 45,
  },
  // Name beat: medium two-shot.
  {
    t: 0.08,
    position: [3.45, 2.18, 4.15],
    target: [-0.12, 1.12, -1.42],
    fov: 43,
  },
  // Stand / stretch — still clear of the desk edge.
  {
    t: 0.1,
    position: [3.55, 2.35, 4.35],
    target: [-0.18, 1.22, -1.4],
    fov: 44,
  },
  // Jump: pull back and up so the leap reads without intersecting geometry.
  {
    t: 0.12,
    position: [3.85, 3.15, 5.0],
    target: [-0.2, 1.35, -1.25],
    fov: 46,
  },
  // Follow into the page — rise above the desk before any wall clip.
  {
    t: 0.14,
    position: [0.8, 10.5, 14.0],
    target: [-6.0, gy + 2.2, 1.0],
    fov: 48,
  },
  // Kingdom reveal: elevated panoramic ¾ — restored from the verified
  // 2026-12-16 framing pass (absolute Y; avoids sky-dome white slabs).
  {
    t: 0.16,
    position: [-3.0, 16.5, 18.0],
    target: [-10.0, 3.5, -2.0],
    fov: 48,
  },
  {
    t: 0.2,
    position: [-6.5, 17.5, 19.0],
    target: [-12.0, 3.4, 2.0],
    fov: 48,
  },
  // Descend toward the trail without dropping through roofs.
  {
    t: 0.23,
    position: [-10.0, 15.5, 18.5],
    target: [-12.0, 3.5, 7.0],
    fov: 47,
  },
  {
    t: TOUR_START,
    position: TRAIL_START.position,
    target: TRAIL_START.target,
    fov: TRAIL_START.fov,
  },
];

const FOREST_KEYS: Key[] = [
  {
    t: FOREST_START,
    position: trailingCamera(FOREST_START).position,
    target: trailingCamera(FOREST_START).target,
    fov: trailingCamera(FOREST_START).fov,
  },
  // Landscape tracking: path, vegetation, distant mountains, character visible.
  {
    t: 0.63,
    position: [-16.0, gy + 11.5, 4.5],
    target: [-22.0, gy + 2.8, -6.0],
    fov: 48,
  },
  {
    t: 0.66,
    position: [-22.0, gy + 10.5, 6.0],
    target: [-28.0, gy + 2.6, -1.0],
    fov: 48,
  },
  {
    t: COTTAGE_START,
    position: COTTAGE_OPEN.position,
    target: COTTAGE_OPEN.target,
    fov: COTTAGE_OPEN.fov,
  },
];

const COTTAGE_KEYS: Key[] = [
  {
    t: COTTAGE_START,
    position: COTTAGE_OPEN.position,
    target: COTTAGE_OPEN.target,
    fov: COTTAGE_OPEN.fov,
  },
  // Exterior wide ¾ — entire house, garden, entrance, hobbies.
  {
    t: 0.73,
    position: COTTAGE_EXTERIOR.position,
    target: COTTAGE_EXTERIOR.target,
    fov: COTTAGE_EXTERIOR.fov,
  },
  {
    t: 0.76,
    position: [
      mix(COTTAGE_EXTERIOR.position[0], COTTAGE_INTERIOR.position[0], 0.35),
      mix(COTTAGE_EXTERIOR.position[1], COTTAGE_INTERIOR.position[1], 0.35),
      mix(COTTAGE_EXTERIOR.position[2], COTTAGE_INTERIOR.position[2], 0.35),
    ],
    target: [
      mix(COTTAGE_EXTERIOR.target[0], COTTAGE_INTERIOR.target[0], 0.35),
      mix(COTTAGE_EXTERIOR.target[1], COTTAGE_INTERIOR.target[1], 0.35),
      mix(COTTAGE_EXTERIOR.target[2], COTTAGE_INTERIOR.target[2], 0.35),
    ],
    fov: 47,
  },
  // Dollhouse interior — elevated, cutaway hobby areas clear.
  {
    t: 0.79,
    position: COTTAGE_INTERIOR.position,
    target: COTTAGE_INTERIOR.target,
    fov: COTTAGE_INTERIOR.fov,
  },
  {
    t: 0.82,
    position: [-17.5, gy + 10.8, 26.5],
    target: [-26.5, gy + 2.6, 17.5],
    fov: 47,
  },
  // Hand off toward the rear terrace / campfire.
  {
    t: CAMPFIRE_START,
    position: [-17.8, gy + 8.5, 30.0],
    target: [-26.2, gy + 2.4, 22.5],
    fov: 46,
  },
];

const CAMPFIRE_KEYS: Key[] = [
  {
    t: CAMPFIRE_START,
    position: COTTAGE_KEYS[COTTAGE_KEYS.length - 1].position,
    target: COTTAGE_KEYS[COTTAGE_KEYS.length - 1].target,
    fov: 46,
  },
  // Medium-wide front ¾ — Mini, fire, cottage, night sky.
  {
    t: 0.9,
    position: CAMPFIRE_POSE.position,
    target: CAMPFIRE_POSE.target,
    fov: CAMPFIRE_POSE.fov,
  },
  // Slow farewell pullback.
  {
    t: 0.94,
    position: [-16.5, gy + 9.5, 36.0],
    target: [-25.8, gy + 2.6, 23.5],
    fov: 48,
  },
];

const CLOSE_KEYS: Key[] = [
  {
    t: CLOSE_START,
    position: CAMPFIRE_KEYS[CAMPFIRE_KEYS.length - 1].position,
    target: CAMPFIRE_KEYS[CAMPFIRE_KEYS.length - 1].target,
    fov: 48,
  },
  // Aerial ascent over the kingdom before the fold.
  {
    t: 0.97,
    position: [-4.0, gy + 24.0, 28.0],
    target: [-12.0, gy + 2.0, 4.0],
    fov: 50,
  },
  {
    t: 0.985,
    position: [3.2, 4.4, 5.5],
    target: [-0.15, 1.05, -1.4],
    fov: 46,
  },
  {
    t: 1,
    position: OPENING_POSE.position,
    target: OPENING_POSE.target,
    fov: OPENING_POSE.fov,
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
