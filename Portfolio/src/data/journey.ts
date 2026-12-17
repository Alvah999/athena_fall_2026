/**
 * Single source of truth for the scroll timeline.
 *
 * Every value here is narrative data only. Scene structure is derived from the
 * normalized progress value in `src/world/timeline.ts`, never from timers.
 * Spoken lines live in `src/data/dialogue.ts`; chapter cards keep the written
 * beat for HUD / no-JS / plain mode.
 */

export type JourneyState =
  | "LOADING"
  | "OPENING"
  | "ENTERING"
  | "GUIDED_TOUR"
  | "FOCUS"
  | "HOBBY"
  | "STUDIO"
  | "CLOSING"
  | "COMPLETED"
  | "PLAIN"
  | "FALLBACK";

export type Chapter = {
  id: string;
  threshold: number;
  kicker: string;
  title: string;
  body: string;
  dialogue?: string;
  speaker?: string;
};

/** Percentages captured for visual review. */
export const CHECKPOINTS = [0, 0.08, 0.18, 0.28, 0.35, 0.5, 0.65, 0.78, 0.9, 0.96, 1] as const;

export const CHAPTERS: Chapter[] = [
  {
    id: "cover",
    threshold: 0,
    kicker: "01 · The bedroom",
    title: "A lavender book, closed.",
    body: "Morning light on warm wood. Her desk, a plum ribbon, gold botanicals — and a sketchbook that has not decided to open yet.",
  },
  {
    id: "opening",
    threshold: 0.08,
    kicker: "02 · The magical book",
    title: "Oh. You're here.",
    body: "The spine creaks, the paper sighs, and a whole village folds itself upright out of the illustrations.",
    dialogue: "Oh. You're here.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "descent",
    threshold: 0.18,
    kicker: "03 · The kingdom",
    title: "Well? Follow me.",
    body: "The book edge slips out of frame. Roofs rise to shoulder height, cobbles grow underfoot, and the drawing becomes a street.",
    dialogue: "Well? Follow me.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "guild",
    threshold: 0.35,
    kicker: "04 · The guild",
    title: "MEMENTOS OS keeps the work in order.",
    body: "The tall guild hall holds the project / task / person prototype: one assignment followed across three connected views, with sample data clearly labelled.",
  },
  {
    id: "shops",
    threshold: 0.45,
    kicker: "05 · The shop row",
    title: "Three doors, three storefronts.",
    body: "Унана's tailor shop, LOUVE's rose apothecary and FORMA's forest café share a lane — different façades, one hand-built world.",
  },
  {
    id: "lane",
    threshold: 0.52,
    kicker: "06 · The upper lane",
    title: "Maps, stars, and a patient horse.",
    body: "MONAD's lodge, SOLARIS's brass observatory and ТАЛЫН ТУУРАЙ's stable stand above the road, each carrying its real project evidence.",
  },
  {
    id: "garden",
    threshold: 0.65,
    kicker: "07 · The garden",
    title: "I do have a life outside coding, you know.",
    body: "Chess under the pagoda, a library of dog-eared volumes, a music gazebo and a stream that never quite runs straight.",
    dialogue: "I do have a life outside coding, you know.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "studio",
    threshold: 0.78,
    kicker: "08 · The cottage",
    title: "Don't touch anything.",
    body: "A warm inventor's cottage: desk, laptop, sketchbooks, plants, a brass globe. Look freely — invent nothing that is not already catalogued.",
    dialogue: "Don't touch anything.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "closing",
    threshold: 0.9,
    kicker: "09 · Campfire goodbye",
    title: "Not that I care.",
    body: "A small fire by the path, a wave that pretends not to mean it, then the village folds back into the drawings.",
    dialogue: "Come back sometime. Not that I care.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "replay",
    threshold: 0.96,
    kicker: "10 · The cover closes",
    title: "Exactly where we started.",
    body: "Gold botanicals, plum ribbon, cream pages. Scroll back, or open the book again without reloading the page.",
  },
];

export function chapterIndexForProgress(progress: number): number {
  let index = 0;
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (progress >= CHAPTERS[i].threshold) index = i;
  }
  return index;
}

export function stateForProgress(progress: number): JourneyState {
  if (progress <= 0.001) return "OPENING";
  if (progress < 0.18) return "OPENING";
  if (progress < 0.35) return "ENTERING";
  if (progress < 0.65) return "GUIDED_TOUR";
  if (progress < 0.78) return "HOBBY";
  if (progress < 0.9) return "STUDIO";
  if (progress < 0.999) return "CLOSING";
  return "COMPLETED";
}

/** One-beat scroll targets used by the touch next/previous controls. */
export function adjacentThreshold(progress: number, direction: 1 | -1): number {
  const thresholds = CHAPTERS.map((chapter) => chapter.threshold);
  if (direction === 1) {
    return thresholds.find((value) => value > progress + 0.001) ?? 1;
  }
  const previous = [...thresholds]
    .reverse()
    .find((value) => value < progress - 0.001);
  return previous ?? 0;
}
