/**
 * Inventor's cottage composition. Mount inside the Village group (village-local
 * coordinates, ground at y≈0) so it shares one coordinate space with the book.
 *
 * Progress-driven presence only: the cottage folds out of the page on the
 * normalised scroll axis and leaves no clock-driven geometry behind.
 */

"use client";

import { useRef } from "react";
import type * as THREE from "three";
import type { QualityTier } from "@/world/config";
import type { ProgressRef } from "@/types/journey";
import PoiHotspot from "@/world/interactions/PoiHotspot";
import {
  studioPresence,
  useProgressPresence,
} from "@/world/interactions/presence";
import { getPoi } from "@/world/interactions/registry";
import StaticBatch from "@/world/hobbies/StaticBatch";
import StudioInterior from "./StudioInterior";
import StudioShell from "./StudioShell";
import { STUDIO_FLOOR_Y } from "./shared";

export { STUDIO_SEAT } from "./shared";

type Props = {
  progressRef: ProgressRef;
  focused?: string | null;
  onFocus?: (id: string) => void;
  quality?: QualityTier;
};

const HOTSPOTS = [
  {
    id: "studio-desk",
    size: [1.8, 1.0, 1.2] as [number, number, number],
    ring: 0.55,
    ringY: STUDIO_FLOOR_Y + 0.02,
  },
  {
    id: "studio-window",
    size: [1.7, 1.2, 0.55] as [number, number, number],
    ring: 0.45,
    ringY: 1.0,
  },
  {
    id: "studio-globe",
    size: [0.7, 0.9, 0.7] as [number, number, number],
    ring: 0.36,
    ringY: STUDIO_FLOOR_Y + 0.02,
  },
  {
    id: "studio-shelf",
    size: [1.6, 1.9, 0.55] as [number, number, number],
    ring: 0.62,
    ringY: STUDIO_FLOOR_Y + 0.02,
  },
  {
    id: "studio-daybed",
    size: [1.3, 1.0, 1.8] as [number, number, number],
    ring: 0.5,
    ringY: STUDIO_FLOOR_Y + 0.02,
  },
] as const;

export default function StudioCottage({
  progressRef,
  focused = null,
  onFocus,
  quality = "high",
}: Props) {
  const group = useRef<THREE.Group>(null);
  useProgressPresence(group, progressRef, studioPresence);

  return (
    <group
      ref={group}
      name="studio-cottage"
      scale={[1, 0.0001, 1]}
      visible={false}
    >
      <StaticBatch batchKey={quality}>
        <StudioShell quality={quality} />
        <StudioInterior quality={quality} />
      </StaticBatch>

      {HOTSPOTS.map((hotspot) => {
        const poi = getPoi(hotspot.id);
        if (!poi) return null;
        return (
          <PoiHotspot
            key={hotspot.id}
            id={poi.id}
            position={poi.local}
            size={hotspot.size}
            ringRadius={hotspot.ring}
            ringY={hotspot.ringY}
            focused={focused}
            onFocus={onFocus}
          />
        );
      })}
    </group>
  );
}
