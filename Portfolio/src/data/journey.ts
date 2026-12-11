/**
 * Single source of truth for the scroll timeline.
 *
 * Round 3: twelve navigable chapters grouped from fourteen timed segments.
 * Every value here is narrative data only. Scene structure is derived from the
 * normalized progress value in `src/world/timeline.ts`, never from timers.
 *
 * Chapter copy lives in `src/content/copy.ts` so a future locale can replace it
 * without touching progress logic.
 */

import { CHAPTER_COPY, type ChapterCopy } from "@/content/copy";

/**
 * Progress states. The Round 3 names are used by the journey; the older names
 * are kept as aliases until their last importers move, so no consumer breaks
 * mid-migration.
 */
export type JourneyState =
  | "LOADING"
  | "HOME"
  | "DESCENT"
  | "PROJECT_TOUR"
  | "MANSION"
  | "HOBBY"
  | "STUDY"
  | "CAMPFIRE"
  | "PLAIN"
  | "FALLBACK"
  // Deprecated Round 2 aliases, retained for type compatibility.
  | "OPENING"
  | "ENTERING"
  | "GUIDED_TOUR"
  | "FOCUS"
  | "STUDIO"
  | "CLOSING"
  | "COMPLETED";

export type Chapter = ChapterCopy;

/** Fourteen timed segments. Chapters group these; see CHAPTERS. */
export type Segment = {
  id: string;
  /** Inclusive start. */
  start: number;
  /** Exclusive end, except the final segment which includes 1. */
  end: number;
  label: string;
};

export const SEGMENTS: Segment[] = [
  { id: "bedroom", start: 0, end: 0.05, label: "The bedroom" },
  { id: "book", start: 0.05, end: 0.1, label: "The book and a name" },
  { id: "jump", start: 0.1, end: 0.15, label: "The jump and the assembly" },
  { id: "fall", start: 0.15, end: 0.28, label: "Into the kingdom" },
  { id: "unana", start: 0.28, end: 0.34, label: "Унана" },
  { id: "louve", start: 0.34, end: 0.4, label: "LOUVE" },
  { id: "forma", start: 0.4, end: 0.46, label: "FORMA" },
  { id: "monad", start: 0.46, end: 0.52, label: "MONAD" },
  { id: "solaris", start: 0.52, end: 0.58, label: "SOLARIS" },
  { id: "talyn", start: 0.58, end: 0.64, label: "ТАЛЫН ТУУРАЙ" },
  { id: "mansion", start: 0.64, end: 0.72, label: "The mansion" },
  { id: "hobbies", start: 0.72, end: 0.85, label: "The hobby room" },
  { id: "study", start: 0.85, end: 0.92, label: "The study" },
  { id: "campfire", start: 0.92, end: 1, label: "The campfire" },
];

/** Percentages captured for visual review (16 checkpoints). */
export const CHECKPOINTS = [
  0, 0.05, 0.1, 0.15, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.72, 0.85, 0.92, 1,
] as const;

export const CHAPTERS: Chapter[] = CHAPTER_COPY;

export function chapterIndexForProgress(progress: number): number {
  let index = 0;
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (progress >= CHAPTERS[i].threshold) index = i;
  }
  return index;
}

/** Index into SEGMENTS for a normalized progress value. */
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
  if (progress < 0.1) return "HOME";
  if (progress < 0.22) return "DESCENT";
  if (progress < 0.64) return "PROJECT_TOUR";
  if (progress < 0.72) return "MANSION";
  if (progress < 0.85) return "HOBBY";
  if (progress < 0.92) return "STUDY";
  return "CAMPFIRE";
}
