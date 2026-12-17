/**
 * Structural timeline.
 *
 * Every function here is pure in the normalized progress `p`. No clocks, no
 * randomness, no state. Forward and reverse scroll produce the same frame.
 *
 * Contract (owner brief 2026-12-16): `p=0` and `p=1` restore the exact
 * opening bedroom composition after the kingdom folds back into the book.
 */

import { clamp, smoothstep } from "@/lib/motion";

/* ------------------------------------------------------------------ */
/* Storyboard windows                                                  */
/* ------------------------------------------------------------------ */

/** Human-scale bedroom dissolves as the camera dives through the page. */
export const BEDROOM = [0.12, 0.18] as const;
/** Bedroom returns during the fold-close so endpoints match. */
export const BEDROOM_RETURN = [0.96, 0.995] as const;
/** Her bedroom body lingers a beat longer than the room. */
export const BEDROOM_AVATAR = [0.13, 0.2] as const;
export const BEDROOM_AVATAR_RETURN = [0.955, 0.99] as const;
/** Lavender book on the desk. */
export const BOOK_ON_DESK = [0.08, 0.14] as const;
export const BOOK_ON_DESK_RETURN = [0.96, 0.995] as const;
/** Seated pose on the book edge. */
export const AVATAR_SIT = [0.075, 0.1] as const;
/** Jump arc into the opening book. */
export const AVATAR_JUMP = [0.08, 0.14] as const;
/** Particles assemble the kingdom. */
export const ASSEMBLY = [0.1, 0.22] as const;
/** Camera follows her down through the open book. */
export const FALL = [0.14, 0.24] as const;
/** Cottage / mansion interior factor. */
export const MANSION_ENTER = [0.7, 0.78] as const;
/** Campfire farewell on the hill. */
export const CAMPFIRE_IN = [0.85, 0.9] as const;
export const CAMPFIRE_OUT = [0.93, 0.97] as const;
/** Morning (0) to purple night (1). Returns toward morning on close. */
export const DAY_PHASE = [0.15, 0.9] as const;
/** Wildlife / forest life. */
export const WILDLIFE = [0.16, 0.28] as const;
export const FOREST_LIFE = [0.58, 0.7] as const;

export const OPEN_IN = [0.08, 0.16] as const;
export const OPEN_OUT = [0.95, 0.998] as const;
export const RISE_IN = [0.11, 0.2] as const;
export const RISE_OUT = [0.93, 0.985] as const;
export const CHARACTER_IN = [0.2, 0.26] as const;
export const CHARACTER_OUT = [0.94, 0.985] as const;

function presenceWindow(
  p: number,
  outStart: number,
  outEnd: number,
  inStart: number,
  inEnd: number,
): number {
  const leave = 1 - smoothstep(outStart, outEnd, p);
  const ret = smoothstep(inStart, inEnd, p);
  return clamp(Math.max(leave, ret));
}

/** 0..1 presence of the human-scale bedroom set. */
export function bedroomAt(p: number): number {
  return presenceWindow(
    p,
    BEDROOM[0],
    BEDROOM[1],
    BEDROOM_RETURN[0],
    BEDROOM_RETURN[1],
  );
}

/** 0..1 presence of the bedroom mount of the avatar. */
export function bedroomAvatarAt(p: number): number {
  return presenceWindow(
    p,
    BEDROOM_AVATAR[0],
    BEDROOM_AVATAR[1],
    BEDROOM_AVATAR_RETURN[0],
    BEDROOM_AVATAR_RETURN[1],
  );
}

/** 0..1 presence of the closed desk book. */
export function bookOnDeskAt(p: number): number {
  return presenceWindow(
    p,
    BOOK_ON_DESK[0],
    BOOK_ON_DESK[1],
    BOOK_ON_DESK_RETURN[0],
    BOOK_ON_DESK_RETURN[1],
  );
}

/** 1 while she is seated on the book, 0 once she has stood up. */
export function avatarSitAt(p: number): number {
  const sit = 1 - smoothstep(AVATAR_SIT[0], AVATAR_SIT[1], p);
  const returnSit = smoothstep(BEDROOM_RETURN[0], BEDROOM_RETURN[1], p);
  return clamp(Math.max(sit, returnSit));
}

/** 0..1 jump height. Zero outside the window; reversible hump inside. */
export function jumpAt(p: number): number {
  if (p <= AVATAR_JUMP[0] || p >= AVATAR_JUMP[1]) return 0;
  const t = (p - AVATAR_JUMP[0]) / (AVATAR_JUMP[1] - AVATAR_JUMP[0]);
  return Math.sin(Math.PI * t);
}

/** 0..1 assembly progress for the kingdom. */
export function assemblyAt(p: number, stagger = 0): number {
  const span = ASSEMBLY[1] - ASSEMBLY[0];
  const start = ASSEMBLY[0] + Math.max(0, Math.min(0.5, stagger)) * span;
  const rise = smoothstep(start, ASSEMBLY[1], p);
  const fold = 1 - smoothstep(RISE_OUT[0], RISE_OUT[1], p);
  return clamp(rise * fold);
}

/** 0..1 follow-fall strength during the drop through the book. */
export function fallAt(p: number): number {
  return smoothstep(FALL[0], FALL[1], p);
}

/** 0..1 interior factor for the cottage / mansion rooms. */
export function mansionEnterAt(p: number): number {
  const enter = smoothstep(MANSION_ENTER[0], MANSION_ENTER[1], p);
  const leave = 1 - smoothstep(0.88, 0.94, p);
  return clamp(enter * leave);
}

/** 0..1 presence of the campfire farewell. */
export function campfireAt(p: number): number {
  return clamp(
    smoothstep(CAMPFIRE_IN[0], CAMPFIRE_IN[1], p) *
      (1 - smoothstep(CAMPFIRE_OUT[0], CAMPFIRE_OUT[1], p)),
  );
}

/** 0 = morning, 1 = purple night. Softens back toward morning on close. */
export function dayPhaseAt(p: number): number {
  return clamp(
    smoothstep(DAY_PHASE[0], DAY_PHASE[1], p) *
      (1 - smoothstep(0.95, 0.995, p)),
  );
}

/** 0..1 wildlife presence across descent, tour and forest. */
export function wildlifeAt(p: number): number {
  const early = smoothstep(WILDLIFE[0], WILDLIFE[1], p);
  const forest = smoothstep(FOREST_LIFE[0], FOREST_LIFE[1], p);
  const leave = 1 - smoothstep(0.92, 0.97, p);
  return clamp(Math.max(early, forest) * leave);
}

export function coverAngleAt(p: number): number {
  const open = smoothstep(OPEN_IN[0], OPEN_IN[1], p);
  const close = 1 - smoothstep(OPEN_OUT[0], OPEN_OUT[1], p);
  return Math.PI * open * close;
}

export function villageRiseAt(p: number): number {
  const rise = smoothstep(RISE_IN[0], RISE_IN[1], p);
  const fold = 1 - smoothstep(RISE_OUT[0], RISE_OUT[1], p);
  return clamp(rise * fold);
}

export function buildingFoldAt(p: number, index: number): number {
  const start = 0.11 + index * 0.006;
  const end = start + 0.055;
  const up = smoothstep(start, end, p);
  const down = 1 - smoothstep(0.93 + index * 0.004, 0.975 + index * 0.003, p);
  return clamp(up * down);
}

/** Mini KHUSLEN's presence on the kingdom path. */
export function characterPresenceAt(p: number): number {
  return clamp(
    smoothstep(CHARACTER_IN[0], CHARACTER_IN[1], p) *
      (1 - smoothstep(CHARACTER_OUT[0], CHARACTER_OUT[1], p)),
  );
}

export function groundRevealAt(p: number): number {
  return coverAngleAt(p) / Math.PI;
}

export function roomVisibleAt(p: number): number {
  return bedroomAt(p);
}

export function skyVisibleAt(p: number): number {
  return villageRiseAt(p);
}

export function fogLevelAt(p: number): number {
  return villageRiseAt(p);
}

export function ambientLifeAt(p: number): number {
  return villageRiseAt(p);
}

/** True at the recovered endpoints (open book closed / replay start). */
export function isRecoveredEndpoint(p: number): boolean {
  return p <= 0.0005 || p >= 0.9995;
}
