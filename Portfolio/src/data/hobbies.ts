/**
 * Catalogue-safe copy for the hobby garden and inventor's cottage.
 *
 * These are fictional, object-first captions for the 3D POIs. They describe
 * what is visible in the set-piece — never biography, contact details,
 * education, employers or unreleased work. The labels are the canonical
 * accessible names used by the HUD and any DOM alternative.
 */

export type HobbyPoiId =
  | "garden-chess"
  | "garden-library"
  | "garden-music"
  | "garden-stream"
  | "garden-flowers"
  | "studio-desk"
  | "studio-window"
  | "studio-globe"
  | "studio-shelf"
  | "studio-daybed";

export type HobbyPoiKind = "hobby" | "studio";

export type HobbyPoiContent = {
  id: HobbyPoiId;
  kind: HobbyPoiKind;
  /** Short in-world name shown beside the object. */
  label: string;
  /** Full accessible name for focus panels, lists and screen readers. */
  accessibleLabel: string;
  /** One-line, catalogue-safe description. */
  description: string;
  /** Imperative action offered by the interaction. */
  verb: string;
  /** Playful reaction line, optionally surfaced by the dialogue UI. */
  quote: string;
};

export const HOBBY_POI_CONTENT: Record<HobbyPoiId, HobbyPoiContent> = {
  "garden-chess": {
    id: "garden-chess",
    kind: "hobby",
    label: "The Unfinished Match",
    accessibleLabel: "Chess table beneath the rose pergola",
    description:
      "Two seats, thirty-two pieces and one very patient scorebook.",
    verb: "Study the position",
    quote: "Nobody remembers whose turn it is. The garden has opinions.",
  },
  "garden-library": {
    id: "garden-library",
    kind: "hobby",
    label: "The Borrowed Book Nook",
    accessibleLabel: "Reading bench and stacked books beside the west wall",
    description:
      "A bench, a blanket and a tower of well-loved, dog-eared volumes.",
    verb: "Borrow a book",
    quote:
      "Every book here has a folded corner and a pressed flower inside.",
  },
  "garden-music": {
    id: "garden-music",
    kind: "hobby",
    label: "The Music Gazebo",
    accessibleLabel:
      "Pink-domed garden gazebo with a grand piano and a violin stand",
    description:
      "A grand piano, a patient violin and a dome that makes everything sound kind.",
    verb: "Try the piano",
    quote: "The acoustics are excellent. The audience is mostly bees.",
  },
  "garden-stream": {
    id: "garden-stream",
    kind: "hobby",
    label: "The Gossiping Stream",
    accessibleLabel: "Arched stone bridge over the garden stream",
    description:
      "A narrow stream, a humped stone bridge and a chorus of very small frogs.",
    verb: "Listen at the bridge",
    quote:
      "The stream knows every secret in the garden and repeats it to the lavender.",
  },
  "garden-flowers": {
    id: "garden-flowers",
    kind: "hobby",
    label: "The Cutting Garden",
    accessibleLabel: "Flower beds, lavender rows and climbing roses",
    description:
      "Roses, lavender and a few flowers that have simply decided where they want to live.",
    verb: "Smell the flowers",
    quote: "The lavender is for calm. The roses are for drama.",
  },
  "studio-desk": {
    id: "studio-desk",
    kind: "studio",
    label: "The Idea Desk",
    accessibleLabel:
      "Inventor's desk with an open laptop, sketchbooks and blueprints",
    description:
      "A desk caught mid-thought: laptop open, pencils out, blueprints holding down the important corners.",
    verb: "Look at the desk",
    quote:
      "Nothing on this desk is finished, which is exactly how it should be.",
  },
  "studio-window": {
    id: "studio-window",
    kind: "studio",
    label: "The Garden Window",
    accessibleLabel:
      "Deep-set mullioned window looking out onto the garden",
    description:
      "A deep sill of warm light, mullioned panes and a garden that keeps growing while you work.",
    verb: "Look through the window",
    quote: "The garden is very good at suggesting breaks.",
  },
  "studio-globe": {
    id: "studio-globe",
    kind: "studio",
    label: "The Brass Globe",
    accessibleLabel: "Brass globe on a small table beside the desk",
    description:
      "A small brass globe with real places in gold and imagined places in pencil.",
    verb: "Spin the globe",
    quote:
      "Every destination is hypothetical until the tea is finished.",
  },
  "studio-shelf": {
    id: "studio-shelf",
    kind: "studio",
    label: "The Overstuffed Shelf",
    accessibleLabel:
      "Bookshelf filled with books, plants and small brass treasures",
    description:
      "Books, plants and little brass things that may or may not be tools.",
    verb: "Browse the shelf",
    quote: "The shelf has a system. The system is enthusiasm.",
  },
  "studio-daybed": {
    id: "studio-daybed",
    kind: "studio",
    label: "The Reading Daybed",
    accessibleLabel:
      "Pink daybed with too many cushions and a ribbon-tied quilt",
    description:
      "A pink daybed with too many cushions and one ribbon tied exactly right.",
    verb: "Sit for a moment",
    quote: "The daybed is for reading. Naps are a documented side effect.",
  },
};

export const GARDEN_POI_IDS: readonly HobbyPoiId[] = [
  "garden-chess",
  "garden-library",
  "garden-music",
  "garden-stream",
  "garden-flowers",
] as const;

export const STUDIO_POI_IDS: readonly HobbyPoiId[] = [
  "studio-desk",
  "studio-window",
  "studio-globe",
  "studio-shelf",
  "studio-daybed",
] as const;

export const HOBBY_POI_IDS: readonly HobbyPoiId[] = [
  ...GARDEN_POI_IDS,
  ...STUDIO_POI_IDS,
] as const;

export function getHobbyPoiContent(id: HobbyPoiId): HobbyPoiContent {
  return HOBBY_POI_CONTENT[id];
}
