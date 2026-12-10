/**
 * Typed interaction registry for the hobby garden and inventor's cottage.
 *
 * Positions are authored in two spaces:
 *  - `local` is village-local (ground at y≈0), for meshes mounted inside the
 *    Village group.
 *  - `position` is world space (village-local + BOOK.villageY), for camera
 *    focus poses, HUD projections and any UI that points at the object.
 *
 * This registry intentionally contains no project-linked entries: the seven
 * landmark POIs already live in `src/data/landmarks.ts`.
 */

import type { LandmarkId } from "@/data/landmarks";
import {
  HOBBY_POI_CONTENT,
  type HobbyPoiId,
  type HobbyPoiKind,
} from "@/data/hobbies";
import { BOOK } from "@/world/config";

export type PoiVec3 = [number, number, number];

export type WorldPoi = {
  id: HobbyPoiId;
  kind: HobbyPoiKind;
  /** World-space centre of the object (BOOK.villageY included). */
  position: PoiVec3;
  /** Village-local centre, ready for use inside the Village group. */
  local: PoiVec3;
  label: string;
  description: string;
  verb: string;
  reaction: string;
  accessibleLabel: string;
  /** Reserved for future location-linked POIs; never used for the 7 landmarks. */
  landmark?: LandmarkId;
};

export type PoiFocus = {
  position: PoiVec3;
  target: PoiVec3;
};

type PoiSpec = {
  local: PoiVec3;
  focus: PoiFocus;
};

function at(x: number, y: number, z: number): PoiVec3 {
  return [x, y, z];
}

/** World y helper so focus poses and positions stay in sync with the book. */
function worldY(localY: number): number {
  return localY + BOOK.villageY;
}

const GARDEN_CHESS = at(-27.9, 0.86, 6.4);
const GARDEN_LIBRARY = at(-31.0, 0.55, 8.2);
const GARDEN_MUSIC = at(-24.2, 0.9, 11.2);
const GARDEN_STREAM = at(-20.9, 0.08, 3.55);
const GARDEN_FLOWERS = at(-21.5, 0.35, 6.0);

// Studio interior: the desk sits under the south window so the garden light
// falls across the work; the door is at the south-east corner, reached from the
// end of the garden path.
const STUDIO_DESK = at(-30.45, 1.03, 11.72);
const STUDIO_WINDOW = at(-30.45, 1.55, 11.12);
const STUDIO_GLOBE = at(-29.25, 1.25, 11.66);
const STUDIO_SHELF = at(-27.6, 1.1, 14.02);
const STUDIO_DAYBED = at(-31.5, 0.72, 13.15);

const SPECS: Record<HobbyPoiId, PoiSpec> = {
  "garden-chess": {
    local: GARDEN_CHESS,
    focus: {
      position: at(-24.9, worldY(1.54), 8.35),
      target: at(GARDEN_CHESS[0], worldY(0.79), GARDEN_CHESS[2]),
    },
  },
  "garden-library": {
    local: GARDEN_LIBRARY,
    focus: {
      position: at(-28.9, worldY(1.24), 8.4),
      target: at(GARDEN_LIBRARY[0], worldY(0.54), GARDEN_LIBRARY[2]),
    },
  },
  "garden-music": {
    local: GARDEN_MUSIC,
    focus: {
      // Stand back and high enough that the sightline clears the gazebo's
      // south railing and garlands; the old pose looked through them from
      // just outside, filling the foreground with rails and foliage.
      position: at(-24.0, worldY(2.7), 15.4),
      target: at(-24.2, worldY(0.95), 11.35),
    },
  },
  "garden-stream": {
    local: GARDEN_STREAM,
    focus: {
      // Look west along the rill so both stone arches and their reflection
      // read; the old south-side pose was underneath the bridge deck.
      position: at(-17.55, worldY(1.0), 3.55),
      target: at(GARDEN_STREAM[0], worldY(0.3), GARDEN_STREAM[2]),
    },
  },
  "garden-flowers": {
    local: GARDEN_FLOWERS,
    focus: {
      position: at(-24.3, worldY(1.09), 7.4),
      target: at(GARDEN_FLOWERS[0], worldY(0.44), GARDEN_FLOWERS[2]),
    },
  },
  "studio-desk": {
    local: STUDIO_DESK,
    focus: {
      // Door-side three-quarter view. The old head-on pose sat 0.4 units
      // behind the chair, so its ribboned back filled the frame.
      position: at(-28.55, worldY(1.55), 12.95),
      target: at(-30.45, worldY(1.0), 11.72),
    },
  },
  "studio-window": {
    local: STUDIO_WINDOW,
    focus: {
      // Offset east of the desk chair so the window, sill plants and the desk
      // corner read together; the chair stays out of the sightline.
      position: at(-28.9, worldY(1.8), 13.6),
      target: at(-30.45, worldY(1.5), 11.1),
    },
  },
  "studio-globe": {
    local: STUDIO_GLOBE,
    focus: {
      // Eased back to the room's centre line so the whole globe and its stand
      // read; the old pose sat 1.2 units from the ring and cropped the table.
      position: at(-29.25, worldY(1.6), 13.45),
      target: at(STUDIO_GLOBE[0], worldY(1.2), STUDIO_GLOBE[2]),
    },
  },
  "studio-shelf": {
    local: STUDIO_SHELF,
    focus: {
      // Stand back in the south-west corner so the whole overstuffed shelf
      // reads against the north wall. The old pose sat inside the
      // inward-swung door leaf, which filled the frame with a black slab.
      position: at(-31.4, worldY(1.7), 11.5),
      target: at(-27.6, worldY(1.15), 14.02),
    },
  },
  "studio-daybed": {
    local: STUDIO_DAYBED,
    focus: {
      // Looking in from the cottage door: the whole bed reads at a diagonal,
      // headboard and cushions centre-left, the quilt and ribbon bow under the
      // focus card at the right. The chair sits ~12° right of the sightline,
      // behind the card, and the inward-swung door leaf is behind the camera.
      // Closer poses either crossed the chair or filled the frame with the
      // mattress.
      position: at(-27.0, worldY(1.6), 12.15),
      target: at(-31.5, worldY(0.58), 13.4),
    },
  },
};

function makePoi(id: HobbyPoiId): WorldPoi {
  const content = HOBBY_POI_CONTENT[id];
  const spec = SPECS[id];
  return {
    id,
    kind: content.kind,
    local: spec.local,
    position: at(spec.local[0], worldY(spec.local[1]), spec.local[2]),
    label: content.label,
    description: content.description,
    verb: content.verb,
    reaction: content.quote,
    accessibleLabel: content.accessibleLabel,
  };
}

/** The canonical interaction list consumed by the HUD, dialogue and camera. */
export const WORLD_POIS: readonly WorldPoi[] = (
  Object.keys(SPECS) as HobbyPoiId[]
).map(makePoi);

/** Alias required by the orchestration contract. */
export const HOBBY_POIS = WORLD_POIS;

export const WORLD_POIS_BY_ID: Record<HobbyPoiId, WorldPoi> = WORLD_POIS.reduce(
  (index, poi) => {
    index[poi.id] = poi;
    return index;
  },
  {} as Record<HobbyPoiId, WorldPoi>,
);

export function getPoi(id: string): WorldPoi | null {
  return (WORLD_POIS_BY_ID as Record<string, WorldPoi | undefined>)[id] ?? null;
}

export function isPoiId(id: string): id is HobbyPoiId {
  return id in WORLD_POIS_BY_ID;
}

/**
 * Camera pose for a POI. Returns null for unknown ids so callers can fall back
 * to the landmark camera. `position` and `target` are world space.
 */
export function focusTargetForPoi(id: string): PoiFocus | null {
  if (!isPoiId(id)) return null;
  return SPECS[id].focus;
}

/** Convenience for the garden/studio roots: local height of a POI. */
export function localPositionForPoi(id: HobbyPoiId): PoiVec3 {
  return SPECS[id].local;
}
