export type Chapter = {
  id: string;
  threshold: number;
  kicker: string;
  title: string;
  body: string;
};

export const CHAPTERS: Chapter[] = [
  {
    id: "peek",
    threshold: 0,
    kicker: "01 · The cover",
    title: "Something is peeking.",
    body: "Mini K waits between the pages, holding a plum thread that is longer than it looks.",
  },
  {
    id: "rise",
    threshold: 0.12,
    kicker: "02 · The opening",
    title: "The page lifts.",
    body: "The paper folds back and the little guide climbs out of the drawing.",
  },
  {
    id: "dance",
    threshold: 0.28,
    kicker: "03 · First steps",
    title: "A small dance.",
    body: "A stretch, a wobble, a bow. Nothing here is in a hurry.",
  },
  {
    id: "thread",
    threshold: 0.45,
    kicker: "04 · The thread",
    title: "A plum thread unspools.",
    body: "The line runs from the sketchbook toward the work, stitching the story to the projects.",
  },
  {
    id: "doorway",
    threshold: 0.62,
    kicker: "05 · The doorway",
    title: "The book becomes a door.",
    body: "Two folded panels swing shut into a frame. The camera steps through.",
  },
  {
    id: "settle",
    threshold: 0.85,
    kicker: "06 · The landing",
    title: "Landing on the work.",
    body: "Mini K settles beside the index, ready to point at the next page.",
  },
];

export function chapterIndexForProgress(progress: number): number {
  let index = 0;
  for (let i = 0; i < CHAPTERS.length; i += 1) {
    if (progress >= CHAPTERS[i].threshold) index = i;
  }
  return index;
}
