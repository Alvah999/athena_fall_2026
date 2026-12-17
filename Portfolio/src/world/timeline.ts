/**
 * Structural timeline.
 *
 * Every function here is pure in the normalized progress `p`. No clocks, no
 * randomness, no state. Each value is exactly the same at p=0 and p=1 so the
 * closed-book composition can be recovered without a reload.
 */

import { clamp, smoothstep } from "@/lib/motion";

export const OPEN_IN = [0.065, 0.185] as const;
export const OPEN_OUT = [0.955, 0.998] as const;
export const RISE_IN = [0.1, 0.19] as const;
export const RISE_OUT = [0.9, 0.975] as const;
/** Emerges during the cover-open beat so “Oh. You're here.” has a speaker. */
export const CHARACTER_IN = [0.12, 0.2] as const;
export const CHARACTER_OUT = [0.9, 0.94] as const;

/** Radians. 0 = closed, PI = cover lying open to the left of the spine. */
export function coverAngleAt(p: number): number {
  const open = smoothstep(OPEN_IN[0], OPEN_IN[1], p);
  const close = 1 - smoothstep(OPEN_OUT[0], OPEN_OUT[1], p);
  return Math.PI * open * close;
}

/** 0..1 global village emergence, used for ground, roads and ambient life. */
export function villageRiseAt(p: number): number {
  const rise = smoothstep(RISE_IN[0], RISE_IN[1], p);
  const fold = 1 - smoothstep(RISE_OUT[0], RISE_OUT[1], p);
  return clamp(rise * fold);
}

/**
 * 0..1 per-building upright factor. Buildings fold up out of the page in a
 * short stagger, then fold back down in reverse order.
 *
 * The whole stagger must finish by p=0.19 so the 18% checkpoint shows the
 * fully erected village of the opening reference, not a half-folded page.
 */
export function buildingFoldAt(p: number, index: number): number {
  const start = 0.095 + index * 0.006;
  const end = start + 0.055;
  const up = smoothstep(start, end, p);
  const down = 1 - smoothstep(0.9 + index * 0.008, 0.962 + index * 0.004, p);
  return clamp(up * down);
}

/** 0..1 presence of the guide. She steps in after the descent, steps out before closing. */
export function characterPresenceAt(p: number): number {
  const inP = smoothstep(CHARACTER_IN[0], CHARACTER_IN[1], p);
  const outP = 1 - smoothstep(CHARACTER_OUT[0], CHARACTER_OUT[1], p);
  return clamp(inP * outP);
}

/** Opacity of the painted village ground on the open spread. */
export function groundRevealAt(p: number): number {
  return coverAngleAt(p) / Math.PI;
}

/** 1 when the warm study is visible, 0 while the visitor is inside the village. */
export function roomVisibleAt(p: number): number {
  // The study must be gone by the 18% aerial so the sky dome reads behind the
  // erected village; it fades in step with the cover turning, not later.
  const away = smoothstep(0.09, 0.175, p) * (1 - smoothstep(0.9, 0.985, p));
  return clamp(1 - away);
}

/** 0..1 outdoor sky/backdrop level. */
export function skyVisibleAt(p: number): number {
  return villageRiseAt(p);
}

/** 0..1 fog level; near 0 in the study, near 1 on the street. */
export function fogLevelAt(p: number): number {
  return villageRiseAt(p);
}

/** Flower, grass tuft and cloud opacity — rises with the village, gone at the end. */
export function ambientLifeAt(p: number): number {
  return villageRiseAt(p);
}

/** True only at the exact recovered endpoints. */
export function isRecoveredEndpoint(p: number): boolean {
  return p <= 0.0005 || p >= 0.9995;
}
