/**
 * Typed interaction registry for the garden and the mansion study.
 *
 * Positions are authored in two spaces:
 *  - `local` is village-local (ground at y≈0), for meshes mounted inside the
 *    Village group.
 *  - `position` is world space (village-local + BOOK.villageY), for camera
 *    focus poses, HUD projections and any UI that points at the object.
 *
 * This registry intentionally contains no project-linked entries: the six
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
  /** Reserved for future location-linked POIs; never used for the landmarks. */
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
// The music pavilion sits across the rill on the south lawn, reached from the
// garden bridge; the Round 2 gazebo stood where the mansion now stands.
const GARDEN_MUSIC = at(-23.2, 0.9, 1.0);
const GARDEN_STREAM = at(-20.9, 0.08, 3.55);
const GARDEN_FLOWERS = at(-21.35, 0.35, 5.95);

// Study interior, measured from the furniture in Mansion.tsx: the desk under
// the west window, the standing globe at its west end, the low bookshelf along
// the west wall and the daybed by the north wall.
const STUDIO_DESK = at(-28.9, 0.95, 18.35);
const STUDIO_WINDOW = at(-33.35, 1.9, 19.6);
const STUDIO_GLOBE = at(-30.55, 1.13, 18.85);
const STUDIO_SHELF = at(-33.0, 1.3, 16.4);
const STUDIO_DAYBED = at(-30.15, 0.75, 16.85);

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
      // The pavilion now stands on the south lawn across the rill, so the
      // pose looks north from the open meadow: dome, posts and keys read
      // whole, with the mansion façade as the far backdrop.
      position: at(-23.2, worldY(2.4), -5.2),
      target: at(GARDEN_MUSIC[0], worldY(0.95), GARDEN_MUSIC[2]),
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
      // Three-quarter view from the room's open east side, looking south-west
      // across the writing desk: lamp, papers and the leather top read
      // together, and the chair sits off the right edge of the frame.
      position: at(-26.4, worldY(1.9), 20.0),
      target: at(STUDIO_DESK[0], worldY(0.9), STUDIO_DESK[2]),
    },
  },
  "studio-window": {
    local: STUDIO_WINDOW,
    focus: {
      // Set back from the west wall looking out through the window; the desk
      // and globe stay low in the foreground while the night garden reads
      // through the glass.
      position: at(-30.6, worldY(2.0), 20.4),
      target: at(STUDIO_WINDOW[0], worldY(1.9), STUDIO_WINDOW[2]),
    },
  },
  "studio-globe": {
    local: STUDIO_GLOBE,
    focus: {
      // Eased back along the desk's north side so the whole brass globe, its
      // stand and the ring read without cropping against the lamp.
      position: at(-28.4, worldY(1.8), 20.3),
      target: at(STUDIO_GLOBE[0], worldY(1.13), STUDIO_GLOBE[2]),
    },
  },
  "studio-shelf": {
    local: STUDIO_SHELF,
    focus: {
      // Stand in the room's south-west quarter so the low bookshelf reads
      // whole against the west wall, above the daybed's north edge.
      position: at(-29.8, worldY(1.9), 15.3),
      target: at(STUDIO_SHELF[0], worldY(1.3), STUDIO_SHELF[2]),
    },
  },
  "studio-daybed": {
    local: STUDIO_DAYBED,
    focus: {
      // Diagonal from beside the desk: the daybed, cushions and the sleeping
      // cat read head-on, with the west bookshelf behind. The sightline
      // clears the desk top and passes south of the chair.
      position: at(-26.2, worldY(1.6), 19.4),
      target: at(STUDIO_DAYBED[0], worldY(0.72), STUDIO_DAYBED[2]),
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
