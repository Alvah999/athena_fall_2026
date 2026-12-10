/**
 * Hobby garden composition. Mount inside the Village group (village-local
 * coordinates, ground at y≈0) so it shares one coordinate space with the book.
 *
 * Progress-driven presence only: the whole garden folds out of the page on the
 * normalised scroll axis and leaves no clock-driven geometry behind.
 */

"use client";

import { useRef } from "react";
import type * as THREE from "three";
import type { QualityTier } from "@/world/config";
import type { ProgressRef } from "@/types/journey";
import PoiHotspot from "@/world/interactions/PoiHotspot";
import { gardenPresence, useProgressPresence } from "@/world/interactions/presence";
import { getPoi } from "@/world/interactions/registry";
import ChessPergola from "./ChessPergola";
import GardenGrounds from "./GardenGrounds";
import LibraryNook from "./LibraryNook";
import MusicGazebo from "./MusicGazebo";
import { GARDEN_Y } from "./shared";
import StaticBatch from "./StaticBatch";

type Props = {
  progressRef: ProgressRef;
  focused?: string | null;
  onFocus?: (id: string) => void;
  quality?: QualityTier;
};

const HOTSPOTS = [
  { id: "garden-chess", size: [2.0, 1.2, 2.0] as [number, number, number], ring: 1.05 },
  { id: "garden-library", size: [1.6, 1.7, 1.6] as [number, number, number], ring: 0.85 },
  { id: "garden-music", size: [4.4, 2.2, 4.4] as [number, number, number], ring: 2.2 },
  { id: "garden-stream", size: [1.7, 0.8, 1.7] as [number, number, number], ring: 0.9 },
  { id: "garden-flowers", size: [1.4, 0.7, 1.4] as [number, number, number], ring: 0.8 },
] as const;

export default function HobbyGarden({
  progressRef,
  focused = null,
  onFocus,
  quality = "high",
}: Props) {
  const group = useRef<THREE.Group>(null);
  useProgressPresence(group, progressRef, gardenPresence);

  return (
    <group ref={group} name="hobby-garden" scale={[1, 0.0001, 1]} visible={false}>
      <StaticBatch batchKey={quality}>
        <GardenGrounds quality={quality} />
        <ChessPergola quality={quality} />
        <LibraryNook quality={quality} />
        <MusicGazebo quality={quality} />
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
            ringY={GARDEN_Y}
            focused={focused}
            onFocus={onFocus}
          />
        );
      })}

      {/* One warm pool of light on the path junction; the lanterns and the
          pergola/gazebo carry their own practicals. */}
      {quality === "high" ? (
        <pointLight
          position={[-25.4, 1.9, 7.4]}
          intensity={1.5}
          distance={5.5}
          decay={2}
          color="#ffcf96"
        />
      ) : null}
    </group>
  );
}
