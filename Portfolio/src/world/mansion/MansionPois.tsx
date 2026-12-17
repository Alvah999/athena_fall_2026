"use client";

/**
 * Study interaction volumes inside the mansion.
 *
 * The furniture itself is part of Mansion.tsx; these invisible volumes mirror
 * the same ids as the Places list so pointer and DOM navigation open the same
 * content. They exist only while the study is present, so an invisible box
 * never blocks a raycast in an empty field before the mansion rises.
 */

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type * as THREE from "three";
import type { ProgressRef } from "@/types/journey";
import { studioPresence } from "@/world/interactions/presence";
import { getPoi, type PoiVec3 } from "@/world/interactions/registry";
import PoiHotspot from "@/world/interactions/PoiHotspot";
import type { HobbyPoiId } from "@/data/hobbies";

type HotspotSpec = {
  id: HobbyPoiId;
  size: PoiVec3;
  ring: number;
  ringY: number;
};

// Sizes and floor heights remain those validated against the cottage study;
// the mansion reuses the same furniture footprints, measured in registry.ts.
const HOTSPOTS: HotspotSpec[] = [
  { id: "studio-desk", size: [1.8, 1.0, 1.2], ring: 0.55, ringY: 0.04 },
  { id: "studio-window", size: [1.7, 1.2, 0.55], ring: 0.45, ringY: 1.0 },
  { id: "studio-globe", size: [0.7, 0.9, 0.7], ring: 0.36, ringY: 0.04 },
  { id: "studio-shelf", size: [1.6, 1.9, 0.55], ring: 0.62, ringY: 0.04 },
  { id: "studio-daybed", size: [1.3, 1.0, 1.8], ring: 0.5, ringY: 0.04 },
];

type Props = {
  progressRef: ProgressRef;
  focused?: string | null;
  onFocus?: (id: string) => void;
};

export default function MansionPois({
  progressRef,
  focused = null,
  onFocus,
}: Props) {
  const group = useRef<THREE.Group>(null);

  useFrame(() => {
    if (group.current) {
      group.current.visible = studioPresence(progressRef.current) > 0.5;
    }
  });

  return (
    <group ref={group} name="mansion-pois" visible={false}>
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
