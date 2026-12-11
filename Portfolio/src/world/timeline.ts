/**
 * Structural timeline.
 *
 * Every function here is pure in the normalized progress `p`. No clocks, no
 * randomness, no state. Round 3 contract: `p=0` (bedroom) and `p=1` (campfire)
 * are intentionally different views. Determinism is enforced instead — every
 * window is monotone within its range, so the same `p` renders the same scene
 * whether the visitor arrives from above or below.
 *
 * The `@deprecated` helpers below are Round 2 shims kept only until the world
 * components that import them are replaced in the bedroom/kingdom milestones.
 */

import { clamp, smoothstep } from "@/lib/motion";

/* ------------------------------------------------------------------ */
/* Round 3 windows                                                     */
/* ------------------------------------------------------------------ */

/** The human-scale bedroom set dissolves as the camera dives through the page. */
export const BEDROOM = [0.14, 0.185] as const;
/** Her bedroom body lingers a beat longer than the room, falling into the page. */
export const BEDROOM_AVATAR = [0.15, 0.2] as const;
/** Fade-out window for the lavender book resting on the bedroom desk. */
export const BOOK_ON_DESK = [0.09, 0.16] as const;
/** Fade-out window for her seated pose on the book edge. */
export const AVATAR_SIT = [0.1, 0.125] as const;
/** One jump arc: leaves the cover, peaks, lands as the book opens. */
export const AVATAR_JUMP = [0.1, 0.15] as const;
/** Particles gather into the kingdom. */
export const ASSEMBLY = [0.12, 0.24] as const;
/** The camera follows her down through the open book. */
export const FALL = [0.14, 0.22] as const;
/** Exterior road gives way to the mansion's entrance hall. */
export const MANSION_ENTER = [0.67, 0.74] as const;
/** The final campfire scene. */
export const CAMPFIRE_IN = [0.9, 0.96] as const;
/** Morning (0) to purple night (1), a pure function of progress. */
export const DAY_PHASE = [0.15, 0.95] as const;
/** Birds, butterflies, cats, dog and fireflies. */
export const WILDLIFE = [0.16, 0.26] as const;

/** 0..1 presence of the human-scale bedroom set. Holds at 1 from `p=0`. */
export function bedroomAt(p: number): number {
  return clamp(1 - smoothstep(BEDROOM[0], BEDROOM[1], p));
}

/** 0..1 presence of the bedroom mount of the avatar. */
export function bedroomAvatarAt(p: number): number {
  return clamp(1 - smoothstep(BEDROOM_AVATAR[0], BEDROOM_AVATAR[1], p));
}

/** 0..1 presence of the closed copy of the book on the desk. */
export function bookOnDeskAt(p: number): number {
  return clamp(1 - smoothstep(BOOK_ON_DESK[0], BOOK_ON_DESK[1], p));
}

/** 1 while she is seated on the book, 0 once she has stood up. */
export function avatarSitAt(p: number): number {
  return clamp(1 - smoothstep(AVATAR_SIT[0], AVATAR_SIT[1], p));
}

/**
 * 0..1 jump height. Exactly 0 outside the jump window, with a single hump so
 * the arc is reversible when scrolling backwards.
 */
export function jumpAt(p: number): number {
  if (p <= AVATAR_JUMP[0] || p >= AVATAR_JUMP[1]) return 0;
  const t = (p - AVATAR_JUMP[0]) / (AVATAR_JUMP[1] - AVATAR_JUMP[0]);
  return Math.sin(Math.PI * t);
}

/**
 * 0..1 assembly progress for the kingdom. `stagger` delays one element within
 * the window so mountains, then roofs, then flowers appear in order.
 */
export function assemblyAt(p: number, stagger = 0): number {
  const span = ASSEMBLY[1] - ASSEMBLY[0];
  const start = ASSEMBLY[0] + Math.max(0, Math.min(0.5, stagger)) * span;
  return smoothstep(start, ASSEMBLY[1], p);
}

/** 0..1 follow-fall strength during the drop through the book. */
export function fallAt(p: number): number {
  return smoothstep(FALL[0], FALL[1], p);
}

/** 0..1 interior factor for the mansion entrance and rooms. */
export function mansionEnterAt(p: number): number {
  return smoothstep(MANSION_ENTER[0], MANSION_ENTER[1], p);
}

/** 0..1 presence of the campfire ending. Holds at 1 through the end. */
export function campfireAt(p: number): number {
  return smoothstep(CAMPFIRE_IN[0], CAMPFIRE_IN[1], p);
}

/** 0 = morning, 1 = purple night. Does not move `p`. */
export function dayPhaseAt(p: number): number {
  return smoothstep(DAY_PHASE[0], DAY_PHASE[1], p);
}

/** 0..1 wildlife presence; animals stay through night as fireflies and cats. */
export function wildlifeAt(p: number): number {
  return smoothstep(WILDLIFE[0], WILDLIFE[1], p);
}

/* ------------------------------------------------------------------ */
/* Round 2 shims — remove when their last world import moves           */
/* ------------------------------------------------------------------ */

/** @deprecated Round 2 shim. */
export const OPEN_IN = [0.065, 0.185] as const;
/** @deprecated Round 2 shim. */
export const OPEN_OUT = [0.955, 0.998] as const;
/** @deprecated Round 2 shim. */
export const RISE_IN = [0.1, 0.19] as const;
/** @deprecated Round 2 shim. */
export const RISE_OUT = [0.9, 0.975] as const;
/** @deprecated Round 2 shim. */
export const CHARACTER_IN = [0.245, 0.3] as const;

/** @deprecated Round 2 shim. */
export function coverAngleAt(p: number): number {
  const open = smoothstep(OPEN_IN[0], OPEN_IN[1], p);
  const close = 1 - smoothstep(OPEN_OUT[0], OPEN_OUT[1], p);
  return Math.PI * open * close;
}

/** @deprecated Round 2 shim. */
export function villageRiseAt(p: number): number {
  const rise = smoothstep(RISE_IN[0], RISE_IN[1], p);
  const fold = 1 - smoothstep(RISE_OUT[0], RISE_OUT[1], p);
  return clamp(rise * fold);
}

/** @deprecated Round 2 shim. */
export function buildingFoldAt(p: number, index: number): number {
  const start = 0.095 + index * 0.006;
  const end = start + 0.055;
  const up = smoothstep(start, end, p);
  const down = 1 - smoothstep(0.9 + index * 0.008, 0.962 + index * 0.004, p);
  return clamp(up * down);
}

/**
 * Mini KHUSLEN's presence in the kingdom. She fades in as the fall lands and
 * stays at full presence through the campfire ending; this is a Round 3
 * replacement for the Round 2 shim that faded her out at p=.94.
 */
export function characterPresenceAt(p: number): number {
  return smoothstep(CHARACTER_IN[0], CHARACTER_IN[1], p);
}

/** @deprecated Round 2 shim. */
export function groundRevealAt(p: number): number {
  return coverAngleAt(p) / Math.PI;
}

/** @deprecated Round 2 shim. */
export function roomVisibleAt(p: number): number {
  const away = smoothstep(0.09, 0.175, p) * (1 - smoothstep(0.9, 0.985, p));
  return clamp(1 - away);
}

/** @deprecated Round 2 shim. */
export function skyVisibleAt(p: number): number {
  return villageRiseAt(p);
}

/** @deprecated Round 2 shim. */
export function fogLevelAt(p: number): number {
  return villageRiseAt(p);
}

/** @deprecated Round 2 shim. */
export function ambientLifeAt(p: number): number {
  return villageRiseAt(p);
}

/** @deprecated Round 2 shim. Replay-to-zero is the Round 3 recovery path. */
export function isRecoveredEndpoint(p: number): boolean {
  return p <= 0.0005 || p >= 0.9995;
}
