/**
 * Camera director data.
 *
 * `sampleCamera(p)` is a pure function of normalized progress. It combines an
 * authored opening/descent spline with a trailing camera derived from the
 * character path, then a closing spline that lands exactly on the opening key.
 *
 * Opening (0 → .18): the closed book is framed as a photographed prop, then
 * the camera arcs up and forward over the turning cover into a high aerial
 * that holds the whole open spread with margin.
 * Descent (.18 → .28): the aerial drops behind the page's front edge and
 * settles into the trailing street rig at the start of the walk.
 * Tour (.28 → .9): the camera trails the guide *along the lane* (not a
 * straight tangent), so it never cuts a corner through a façade.
 * Closing (.9 → 1): a reverse ascent that rejoins the p=0 pose exactly.
 */

import { clamp, smoothstep } from "@/lib/motion";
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

/**
 * The establishing shot, shared verbatim by p=0 and p=1 so the journey is
 * numerically reversible. Chosen so the closed book reads as a prop at
 * roughly 55–65% of the desktop frame width rather than filling it.
 */
const START_POSE = {
  position: [28, 28, 49] as [number, number, number],
  target: [0, 2.3, 0] as [number, number, number],
};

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
  /** Lateral aim offset (world space) added to the look target only. */
  aimX: number;
  aimZ: number;
};

/**
 * District-specific trailing rig. `back` is measured *along the lane* from
 * the guide; larger values widen the shot. Lower heights at the market and
 * studio keep the eye with the character; the garden gets a slightly higher,
 * wider view so its breadth can read.
 */
function trailingSettings(p: number): TrailingRig {
  const keys: Array<
    [number, number, number, number, number, number, number]
  > = [
    // p, back, height, lead, side, aimX, aimZ
    [0.28, 7.2, 2.95, 2.2, -0.35, 0, 0],
    [0.35, 8.6, 3.0, 2.2, -0.4, 0, 0],
    // Swing around the shop row rather than through it: the lane bends and
    // the rig steps to the outside of the turn for the p=.5 block. The lane
    // also passes directly under the LOUVE sign here, so the rig lifts its
    // eye a little over the board rather than staring into its back; the
    // lift is feathered across the turn and leaves back/side untouched.
    [0.42, 8.6, 2.95, 2.2, -0.2, 0, 0],
    [0.44, 8.2, 2.93, 2.2, 0.2, 0, 0],
    [0.46, 7.4, 3.0, 2.2, 1.2, 0, 0],
    [0.48, 6.5, 4.05, 2.0, 2.2, 0, 0],
    [0.49, 6.5, 4.5, 2.0, 2.2, 0, 0],
    [0.5, 6.6, 4.5, 2.0, 2.0, 0, 0],
    [0.52, 7.0, 3.7, 2.0, 1.5, 0, 0],
    [0.54, 7.6, 2.95, 2.0, 0.9, 0, 0],
    [0.56, 8.1, 2.8, 2.0, 0.2, 0, 0],
    [0.58, 8.5, 2.8, 2.0, -1.2, 0, 0],
    [0.6, 8.6, 2.8, 2.0, -1.3, 0, 0],
    [0.62, 8.5, 2.85, 2.1, -1.3, 0, 0],
    // Garden: aim right of the guide so the garden set-piece and the studio
    // façade share the frame instead of sitting off to the left.
    [0.65, 9.2, 3.2, 2.8, -0.3, 0.8, 1.8],
    // Studio approach: the aim eases back as the camera steps left across
    // the garden frontage to keep the door and interior in view.
    [0.72, 8.4, 3.0, 2.2, -0.5, 0.2, 0.5],
    [0.75, 8.0, 2.8, 2.3, -1.4, 0, 0],
    [0.78, 7.8, 2.6, 2.4, -3.0, 0, 0],
    [0.82, 8.0, 2.7, 2.3, -2.6, 0, 0],
    [0.86, 8.2, 2.8, 2.3, -1.8, 0, 0],
    [0.9, 8.8, 2.7, 2.4, -0.3, 0, 0],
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
    // Before the lane begins, extend straight back from its first tangent so
    // the .28 camera sits just behind the page's front edge.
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

const TRAIL_START = trailingCamera(0.28);
const TRAIL_END = trailingCamera(0.9);

const OPENING_KEYS: Key[] = [
  // The closed book: a three-quarter product shot with the whole volume
  // inside the frame and air around it.
  { t: 0, position: START_POSE.position, target: START_POSE.target },
  { t: 0.045, position: [24, 29, 47.5], target: [-0.5, 2.45, 0] },
  // The cover begins to lift; the camera rises and swings toward the spread.
  { t: 0.085, position: [17, 32, 45], target: [-3.5, 2.55, 0] },
  { t: 0.12, position: [9, 38, 43], target: [-7, 2.6, 0] },
  { t: 0.15, position: [2, 45, 42], target: [-9.5, 2.6, 0] },
  // Aerial: whole spread with page margin, village filling the page.
  { t: 0.18, position: [-9, 52, 40], target: [-11, 2.7, 0] },
  // Descent toward the lane behind the page's front edge.
  { t: 0.215, position: [-8, 42, 37], target: [-11, 3.0, 2] },
  { t: 0.245, position: [-7.5, 22, 28], target: [-10.5, 3.4, 6] },
  { t: 0.265, position: [-7.8, 10, 19], target: [-10, 3.9, 7.2] },
  // Exactly the trailing pose: the two branches meet without a seam.
  { t: 0.28, position: TRAIL_START.position, target: TRAIL_START.target },
];

const CLOSING_KEYS: Key[] = [
  // Starts on the trailing pose, then climbs back the way it came.
  { t: 0.9, position: TRAIL_END.position, target: TRAIL_END.target },
  { t: 0.925, position: [-20, 9, 10], target: [-17, 3.3, 7] },
  { t: 0.945, position: [-16, 20, 20], target: [-14, 3.0, 5] },
  { t: 0.965, position: [-10, 38, 34], target: [-11, 2.8, 1] },
  { t: 0.985, position: [6, 30, 45], target: [-2, 2.4, 0] },
  { t: 1, position: START_POSE.position, target: START_POSE.target },
];

/** The one pure camera pose used everywhere. */
export function sampleCamera(progress: number): CameraPose {
  const p = clamp(progress);

  if (p <= 0.28) return sampleKeys(OPENING_KEYS, p);
  if (p < 0.9) return trailingCamera(p);
  return sampleKeys(CLOSING_KEYS, p);
}

/** Reused by tests and the ENDPOINT parity check. */
export const CAMERA_ENDPOINTS = {
  start: sampleCamera(0),
  end: sampleCamera(1),
} as const;

export { trailingCamera };
