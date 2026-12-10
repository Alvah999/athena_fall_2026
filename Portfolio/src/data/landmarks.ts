/**
 * The seven public landmarks inside the village.
 *
 * AKA OS and Virtual Gallery are deliberately absent: AKA OS is local-only and
 * must never be exposed, and Virtual Gallery waits for artwork permissions.
 */

export type LandmarkId =
  | "mementos"
  | "unana"
  | "louve"
  | "forma"
  | "monad"
  | "solaris"
  | "talyn";

export type LandmarkKind =
  | "guild"
  | "tailor"
  | "apothecary"
  | "cafe"
  | "lodge"
  | "observatory"
  | "stable";

export type Vec3 = [number, number, number];

export type Landmark = {
  id: LandmarkId;
  /** Canonical catalog slug. Project text comes from `src/data/projects.ts`. */
  slug: string;
  /** True catalog name shown on the 3D sign. */
  name: string;
  /** A short label for compact menus. */
  shortName: string;
  kind: LandmarkKind;
  /** Ground position on the open page, [x, z]. */
  position: [number, number];
  /** Y rotation in radians so the front faces the path. */
  rotation: number;
  accent: string;
  wall: string;
  roof: string;
  /** Camera pose used when the visitor focuses this landmark. */
  focus: { position: Vec3; target: Vec3 };
  /** Where the character looks when the landmark is focused. */
  lookAt: Vec3;
  reaction: string;
};

export const LANDMARKS: Landmark[] = [
  {
    id: "mementos",
    slug: "mementos-os",
    name: "MEMENTOS OS",
    shortName: "Guild HQ",
    kind: "guild",
    // Set back far enough that the guide's path clears its footprint; the old
    // position left 0.19 m and the façade filled the descent frame.
    position: [-4.2, 4.6],
    rotation: -0.3,
    accent: "#5e448a",
    wall: "#e8dccb",
    roof: "#9b86bd",
    focus: { position: [-6.1, 3.2, 10.8], target: [-4.2, 2.5, 4.6] },
    lookAt: [-4.2, 2.3, 4.6],
    reaction: "She squares her shoulders. Guild business.",
  },
  {
    id: "unana",
    slug: "unana",
    name: "Унана",
    shortName: "Tailor",
    kind: "tailor",
    position: [-19.2, -8.4],
    rotation: 0.6,
    accent: "#6f5aa8",
    wall: "#efd4dc",
    roof: "#c08ba8",
    focus: { position: [-16.1, 3.0, -3.9], target: [-19.2, 2.5, -8.4] },
    lookAt: [-19.2, 2.3, -8.4],
    reaction: "She smooths her cardigan, pretending not to care about the fabric.",
  },
  {
    id: "louve",
    slug: "louve",
    name: "LOUVE",
    shortName: "Apothecary",
    kind: "apothecary",
    position: [-3.4, -4.8],
    rotation: 0.5,
    accent: "#491d29",
    wall: "#dcc4c7",
    roof: "#9a6273",
    focus: { position: [-0.8, 2.9, 0.0], target: [-3.4, 2.4, -4.8] },
    lookAt: [-3.4, 2.2, -4.8],
    reaction: "A small sniff. Rose and bergamot. She approves.",
  },
  {
    id: "forma",
    slug: "forma",
    name: "FORMA",
    shortName: "Café",
    kind: "cafe",
    position: [2.8, 1.0],
    rotation: -0.6,
    accent: "#795548",
    wall: "#e4d6c0",
    roof: "#7d9b7c",
    focus: { position: [-0.4, 2.9, 5.6], target: [2.8, 2.4, 1.0] },
    lookAt: [2.8, 2.2, 1.0],
    reaction: "She would like a coffee. She will not admit it.",
  },
  {
    id: "monad",
    slug: "monad",
    name: "MONAD",
    shortName: "Lodge",
    kind: "lodge",
    position: [-5.4, -12.2],
    rotation: 0.9,
    accent: "#1f4d3f",
    wall: "#9b7a58",
    roof: "#728f79",
    focus: { position: [-1.1, 3.2, -8.8], target: [-5.4, 2.7, -12.2] },
    lookAt: [-5.4, 2.5, -12.2],
    reaction: "She reads the map upside down, then turns it around.",
  },
  {
    id: "solaris",
    slug: "solaris",
    name: "SOLARIS",
    shortName: "Observatory",
    kind: "observatory",
    position: [4.0, -9.8],
    rotation: -0.6,
    accent: "#22304f",
    wall: "#cfc6b8",
    roof: "#66789f",
    focus: { position: [0.9, 3.9, -5.2], target: [4.0, 3.8, -9.8] },
    lookAt: [4.0, 3.6, -9.8],
    reaction: "She counts the brass rings under her breath.",
  },
  {
    id: "talyn",
    slug: "talyn-tuuray",
    name: "ТАЛЫН ТУУРАЙ",
    shortName: "Stable",
    kind: "stable",
    position: [-11.6, -11.0],
    rotation: 0.8,
    accent: "#5c6b3d",
    wall: "#a9825e",
    roof: "#87995f",
    focus: { position: [-7.7, 3.0, -7.2], target: [-11.6, 2.3, -11.0] },
    lookAt: [-11.6, 2.1, -11.0],
    reaction: "The horse likes her. She pretends this is a coincidence.",
  },
];

export function getLandmark(id: LandmarkId | null): Landmark | undefined {
  if (!id) return undefined;
  return LANDMARKS.find((landmark) => landmark.id === id);
}
