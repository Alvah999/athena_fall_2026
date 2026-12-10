"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { LandmarkId } from "@/data/landmarks";
import { LANDMARKS } from "@/data/landmarks";
import { BOOK } from "@/world/config";
import { PATH_POINTS } from "@/world/character/characterPath";
import { groundRevealAt, villageRiseAt } from "@/world/timeline";
import {
  cobbleTexture,
  meadowTexture,
  pageBorderTexture,
} from "@/world/assets/proceduralTextures";
import { ribbonGeometry, mergeParts } from "@/world/lib/geometry";
import type { ProgressRef } from "@/types/journey";
import LandmarkBuilding from "@/world/village/LandmarkBuilding";
import Landscape from "@/world/village/Landscape";
import Props from "@/world/village/Props";

type Props_ = {
  progressRef: ProgressRef;
  quality: "high" | "medium" | "low";
  selected?: LandmarkId | null;
  onSelect?: (id: LandmarkId) => void;
};

/**
 * Layer heights, local to the village group. The painted page sits almost on
 * the page block; the inset meadow, lane and plaza step up in small, clearly
 * separated layers so nothing z-fights at a distance.
 */
const PAGE_Y = 0;
const MEADOW_Y = 0.012;
const ROAD_Y = 0.026;
const PLAZA_Y = 0.025;

/** Cream page with a gold botanical border, inset meadow and cobbled lane. */
export default function Village({
  progressRef,
  quality,
  selected,
  onSelect,
}: Props_) {
  const root = useRef<THREE.Group>(null);
  const meadow = useRef<THREE.Mesh>(null);
  const road = useRef<THREE.Mesh>(null);
  const plaza = useRef<THREE.Mesh>(null);
  const page = useRef<THREE.Mesh>(null);
  const gilt = useRef<THREE.Mesh>(null);

  const textures = useMemo(() => {
    const pageSource = pageBorderTexture();
    const meadowSource = meadowTexture();
    const cobbleSource = cobbleTexture();
    let meadowMap: THREE.Texture | null = meadowSource;
    if (meadowSource) {
      meadowMap = meadowSource.clone();
      meadowMap.wrapS = THREE.RepeatWrapping;
      meadowMap.wrapT = THREE.RepeatWrapping;
      // Large tiles: the meadow is painted softly, so a lower repeat reads as
      // one continuous sunlit field rather than a pattern.
      meadowMap.repeat.set(3, 2);
      meadowMap.needsUpdate = true;
    }
    let cobbleMap: THREE.Texture | null = cobbleSource;
    if (cobbleSource) {
      cobbleMap = cobbleSource.clone();
      cobbleMap.wrapS = THREE.RepeatWrapping;
      cobbleMap.wrapT = THREE.RepeatWrapping;
      cobbleMap.needsUpdate = true;
    }
    return { page: pageSource, meadow: meadowMap, cobble: cobbleMap };
  }, []);

  const materials = useMemo(
    () => ({
      page: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.page ?? undefined,
        roughness: 0.93,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      meadow: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.meadow ?? undefined,
        roughness: 0.96,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      road: new THREE.MeshStandardMaterial({
        color: "#fbf4e6",
        map: textures.cobble ?? undefined,
        roughness: 0.95,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      gilt: new THREE.MeshStandardMaterial({
        color: "#c9a45f",
        roughness: 0.36,
        metalness: 0.34,
        emissive: new THREE.Color("#4a3517"),
        emissiveIntensity: 0.36,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    }),
    [textures],
  );

  const roadGeometry = useMemo(
    () => ribbonGeometry(PATH_POINTS, 3.2, ROAD_Y),
    [],
  );

  // One merged draw for the four gilt page-edge bars.
  const giltGeometry = useMemo(() => {
    const bars: Array<{
      geometry: THREE.BufferGeometry;
      matrix: THREE.Matrix4;
    }> = [];
    const bar = (width: number, depth: number, x: number, z: number) => {
      const matrix = new THREE.Matrix4().setPosition(x, PAGE_Y + 0.004, z);
      bars.push({
        geometry: new THREE.BoxGeometry(width, 0.016, depth),
        matrix,
      });
    };
    bar(43.6, 0.16, -11, 14.86);
    bar(43.6, 0.16, -11, -14.86);
    bar(0.16, 29.6, -32.86, 0);
    bar(0.16, 29.6, 10.86, 0);
    return mergeParts(bars);
  }, []);

  useFrame(() => {
    const p = progressRef.current;
    const reveal = Math.max(0, Math.min(1, groundRevealAt(p)));
    const rise = villageRiseAt(p);
    const visible = reveal > 0.002 || rise > 0.002;

    // The painted layers are ordered explicitly by renderOrder. They must not
    // write depth: at wide camera distances the 0.01-unit gaps between page,
    // meadow, lane and plaza are below depth-buffer precision, so depth writes
    // made the cream page punch through the field as pale z-fighting patches.
    if (page.current) {
      const material = page.current.material as THREE.MeshStandardMaterial;
      material.opacity = reveal;
      page.current.visible = reveal > 0.002;
    }
    if (gilt.current) gilt.current.visible = reveal > 0.002;
    materials.gilt.opacity = reveal;

    if (meadow.current) {
      const material = meadow.current.material as THREE.MeshStandardMaterial;
      material.opacity = reveal;
      meadow.current.visible = reveal > 0.002;
    }
    if (road.current) {
      const material = road.current.material as THREE.MeshStandardMaterial;
      material.opacity = reveal;
      road.current.visible = reveal > 0.002;
    }
    if (plaza.current) {
      const material = plaza.current.material as THREE.MeshStandardMaterial;
      material.opacity = reveal;
      plaza.current.visible = reveal > 0.002;
    }
    // The village only exists once the cover has begun to turn: props and
    // landmarks must never render flattened on the closed book.
    if (root.current) root.current.visible = visible;
  });

  return (
    <group ref={root} position={[0, BOOK.villageY, 0]} visible={false}>
      {/* Painted page: cream paper margin with a gilded botanical border. The
          meadow is inset over the centre so the border reads all the way
          around the miniature village. */}
      <mesh
        ref={page}
        position={[-11, PAGE_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.page}
        receiveShadow
        renderOrder={0}
        visible={false}
      >
        <planeGeometry args={[44, 30, 1, 1]} />
      </mesh>

      {/* Gilt page edge: a thin warm metal rim just inside the paper edge. */}
      <mesh
        ref={gilt}
        geometry={giltGeometry}
        material={materials.gilt}
        renderOrder={3}
        visible={false}
      />

      {/* Sunlit meadow, inset from the page border. */}
      <mesh
        ref={meadow}
        position={[-11, MEADOW_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.meadow}
        receiveShadow
        renderOrder={1}
        visible={false}
      >
        <planeGeometry args={[38, 26, 1, 1]} />
      </mesh>

      {/* Cobbled lane following the character path */}
      <mesh
        ref={road}
        geometry={roadGeometry}
        material={materials.road}
        receiveShadow
        renderOrder={2}
        visible={false}
      />

      {/* Small plaza in front of the guild, bridging the lane to its steps */}
      <mesh
        ref={plaza}
        position={[-6.0, PLAZA_Y, 7.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.road}
        renderOrder={2}
        visible={false}
      >
        <circleGeometry args={[3.0, 28]} />
      </mesh>

      <Landscape progressRef={progressRef} quality={quality} />
      <Props progressRef={progressRef} lowQuality={quality === "low"} />

      {LANDMARKS.map((landmark, index) => (
        <LandmarkBuilding
          key={landmark.id}
          landmark={landmark}
          index={index}
          progressRef={progressRef}
          selected={selected === landmark.id}
          onSelect={onSelect}
        />
      ))}

      {/* Rising garden marker: the gazebo arrives in the hobby milestone. */}
      <group position={[-26.6, 0, 12.2]}>
        <mesh position={[0, 0.05, 0]} material={materials.road} receiveShadow>
          <cylinderGeometry args={[2.2, 2.3, 0.08, 20]} />
        </mesh>
      </group>
    </group>
  );
}

export { MEADOW_Y, PAGE_Y, PLAZA_Y, ROAD_Y };
export const GROUND_Y = MEADOW_Y;
