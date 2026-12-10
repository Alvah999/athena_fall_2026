/**
 * Shared world constants. One unit is one village metre.
 *
 * The book, desk, village, character and camera all live in this single
 * coordinate space; nothing is rescaled or swapped between beats.
 */

export const PALETTE = {
  lavender: "#e6d9f2",
  rose: "#e8a0b9",
  cream: "#f5e8d3",
  sage: "#a8b99b",
  gold: "#c5a363",
  wood: "#795440",
  graphite: "#201a30",
  leather: "#6d4a8c",
  leatherDeep: "#4b2f66",
  goldDeep: "#a57f3f",
  page: "#f7eeda",
  pageShade: "#e9dcc0",
  plaster: "#efe2cc",
  grass: "#a9bd92",
  grassDeep: "#83996f",
  cobble: "#cdb995",
  cobbleShade: "#a98f6f",
  sky: "#dfe7f4",
  skyWarm: "#f6e3c8",
  fog: "#efe0c8",
  ink: "#2c2233",
} as const;

export const BOOK = {
  /** World x of the spine (hinge) line. */
  spineX: -11,
  /** Half-width of the closed book. */
  halfWidth: 11,
  /** Depth of the book on z. */
  depth: 30,
  /** Desk top surface height. */
  deskY: 0.64,
  /** Thickness of the closed page block: a substantial tome, not a sheet. */
  pageBlock: 1.8,
  /** Top of the closed page block / open spread. */
  pageTop: 2.44,
  /** Ground plane the village stands on. */
  villageY: 2.46,
  coverThickness: 0.2,
} as const;

export const VILLAGE = {
  center: [-11, 0] as [number, number],
  halfWidth: 22,
  halfDepth: 15,
  /** Character height, metres. */
  characterHeight: 1.72,
} as const;

export const CAMERA = {
  fov: 32,
  near: 0.05,
  // Must clear the painted study/sky domes (r145/r150) from any camera position:
  // the portrait pull moves the camera up to ~119 units from origin, so the far
  // side of the dome reaches ~264. At far 220 the dome was clipped and the clear
  // colour showed through as a cream mound on narrow viewports.
  far: 320,
} as const;

export type QualityTier = "high" | "medium" | "low";

export const QUALITY_SETTINGS: Record<
  QualityTier,
  { dpr: number; shadowMap: number; shadows: boolean; props: number }
> = {
  high: { dpr: 1.75, shadowMap: 2048, shadows: true, props: 1 },
  medium: { dpr: 1.5, shadowMap: 1024, shadows: true, props: 0.75 },
  low: { dpr: 1, shadowMap: 512, shadows: false, props: 0.45 },
};

/** Warm serif stack for in-world signage, Cyrillic included. */
export const SIGN_FONT =
  '"Iowan Old Style", "Palatino Linotype", Palatino, "Songti SC", "Times New Roman", serif';

export const HAND_FONT =
  '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
