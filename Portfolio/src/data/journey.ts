/**
 * Single source of truth for the scroll timeline.
 *
 * KHUSLEN'S KINGDOM storyboard (owner brief 2026-12-16): bedroom → jump →
 * aerial descent → six project doors → forest → cottage/garden → campfire →
 * fold-close with exact opening composition restored.
 *
 * Chapter copy lives in `src/content/copy.ts`.
 */

import { CHAPTER_COPY, type ChapterCopy } from "@/content/copy";

/**
 * Progress states. Older Round 2/3 names remain as aliases so mid-migration
 * importers keep typechecking.
 */
export type JourneyState =
  | "LOADING"
  | "HOME"
  | "DESCENT"
  | "PROJECT_TOUR"
  | "FOREST"
  | "COTTAGE"
  | "CAMPFIRE"
  | "CLOSING"
  | "PLAIN"
  | "FALLBACK"
  | "MANSION"
  | "HOBBY"
  | "STUDY"
  | "OPENING"
  | "ENTERING"
  | "GUIDED_TOUR"
  | "FOCUS"
  | "STUDIO"
  | "COMPLETED";

export type Chapter = ChapterCopy;

export type Segment = {
  id: string;
  /** Inclusive start. */
  start: number;
  /** Exclusive end, except the final segment which includes 1. */
  end: number;
  label: string;
};

export const SEGMENTS: Segment[] = [
  { id: "bedroom", start: 0, end: 0.08, label: "The bedroom" },
  { id: "jump", start: 0.08, end: 0.15, label: "Into the book" },
  { id: "descent", start: 0.15, end: 0.25, label: "Aerial descent" },
  { id: "unana", start: 0.25, end: 0.31, label: "Унана" },
  { id: "louve", start: 0.31, end: 0.37, label: "LOUVE" },
  { id: "forma", start: 0.37, end: 0.43, label: "FORMA" },
  { id: "monad", start: 0.43, end: 0.48, label: "MONAD" },
  { id: "solaris", start: 0.48, end: 0.54, label: "SOLARIS" },
  { id: "talyn", start: 0.54, end: 0.6, label: "ТАЛЫН ТУУРАЙ" },
  { id: "forest", start: 0.6, end: 0.7, label: "Forest adventure" },
  { id: "cottage", start: 0.7, end: 0.85, label: "Cottage and garden" },
  { id: "campfire", start: 0.85, end: 0.95, label: "Campfire farewell" },
  { id: "closing", start: 0.95, end: 1, label: "The book closes" },
];

/** Visual QA checkpoints from the owner brief. */
export const CHECKPOINTS = [
  0, 0.04, 0.08, 0.12, 0.15, 0.2, 0.25, 0.31, 0.37, 0.43, 0.48, 0.54, 0.6,
  0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1,
] as const;

export const CHAPTERS: Chapter[] = CHAPTER_COPY;

export function chapterIndexForProgress(progress: number): number {
  let index = 0;
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (progress >= CHAPTERS[i].threshold) index = i;
  }
  return index;
}

export function segmentIndexForProgress(progress: number): number {
  let index = 0;
  for (let i = 0; i < SEGMENTS.length; i += 1) {
    if (progress >= SEGMENTS[i].start) index = i;
  }
  return index;
}

export function segmentForProgress(progress: number): Segment {
  return SEGMENTS[segmentIndexForProgress(progress)];
}

export function stateForProgress(progress: number): JourneyState {
  if (progress < 0.08) return "HOME";
  if (progress < 0.25) return "DESCENT";
  if (progress < 0.6) return "PROJECT_TOUR";
  if (progress < 0.7) return "FOREST";
  if (progress < 0.85) return "COTTAGE";
  if (progress < 0.95) return "CAMPFIRE";
  return "CLOSING";
}
