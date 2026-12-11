"use client";

/**
 * The mansion's rear terrace.
 *
 * The village page stops at z=15, but the mansion's rear arch opens at z=21.5
 * and the campfire sits at z≈24.7. Without ground behind the house the campfire
 * scene would float in the void, so this component extends the same painted
 * meadow north, lays a short flagstone walk from the rear arch to the fire and
 * gives the fire a cobbled apron.
 *
 * Authored in village-local space (ground at y≈0); mount inside the
 * BOOK.villageY group. Presence is pure progress, with no clock-driven state.
 */

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { ProgressRef } from "@/types/journey";
import { smoothstep } from "@/lib/motion";
import {
  cobbleTexture,
  meadowTexture,
} from "@/world/assets/proceduralTextures";
import { CAMPFIRE_X, CAMPFIRE_Z } from "@/world/ending/Campfire";

const MEADOW_Y = -0.03;
const APRON_Y = 0.006;
const STONE_Y = 0.016;

function useGround() {
  return useMemo(() => {
    const meadowSource = meadowTexture();
    const meadowMap = meadowSource ? meadowSource.clone() : null;
    if (meadowMap) {
      meadowMap.wrapS = THREE.RepeatWrapping;
      meadowMap.wrapT = THREE.RepeatWrapping;
      // Four tiles across a 44-unit field: same soft painted grass as the
      // village meadow, never a repeating tile grid.
      meadowMap.repeat.set(4, 3);
      meadowMap.needsUpdate = true;
    }

    const cobbleSource = cobbleTexture();
    const cobbleMap = cobbleSource ? cobbleSource.clone() : null;
    if (cobbleMap) {
      cobbleMap.wrapS = THREE.RepeatWrapping;
      cobbleMap.wrapT = THREE.RepeatWrapping;
      cobbleMap.repeat.set(4, 4);
      cobbleMap.needsUpdate = true;
    }

    const meadowMaterial = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: meadowMap ?? undefined,
      roughness: 0.96,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const apronMaterial = new THREE.MeshStandardMaterial({
      color: "#f1e3c8",
      map: cobbleMap ?? undefined,
      roughness: 0.95,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: "#d9c6a5",
      roughness: 0.94,
      transparent: true,
      opacity: 0,
    });

    return { meadowMaterial, apronMaterial, stoneMaterial };
  }, []);
}

/** Short walk from the rear arch (x≈-28, z≈21.6) to the fire. */
const WALK: Array<[number, number, number]> = [
  [-27.95, 21.85, -0.06],
  [-27.8, 22.35, 0.04],
  [-27.62, 22.82, -0.03],
  [-27.5, 23.28, 0.05],
  [-27.42, 23.72, -0.02],
];

export default function Terrace({ progressRef }: { progressRef: ProgressRef }) {
  const materials = useGround();
  const meadow = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const p = progressRef.current;
    // Bound to the mansion's own rise; the terrace leaves with the page.
    const presence =
      smoothstep(0.6, 0.66, p) * (1 - smoothstep(0.978, 0.998, p));
    materials.meadowMaterial.opacity = presence;
    materials.apronMaterial.opacity = presence;
    materials.stoneMaterial.opacity = presence;
    if (meadow.current) meadow.current.visible = presence > 0.003;
  });

  return (
    <group name="mansion-terrace">
      {/* The rear field, wide enough to hold the campfire's whole sightline. */}
      <mesh
        ref={meadow}
        position={[-24, MEADOW_Y, 26]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.meadowMaterial}
        receiveShadow
      >
        <planeGeometry args={[44, 26]} />
      </mesh>

      {/* Cobbled apron around the fire. */}
      <mesh
        position={[CAMPFIRE_X, APRON_Y, CAMPFIRE_Z]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.apronMaterial}
        receiveShadow
      >
        <circleGeometry args={[2.7, 36]} />
      </mesh>

      {/* Flagstone walk out of the rear arch. */}
      {WALK.map(([x, z, tilt], index) => (
        <mesh
          key={index}
          position={[x, STONE_Y, z]}
          rotation={[-Math.PI / 2, 0, tilt]}
          material={materials.stoneMaterial}
          receiveShadow
        >
          <planeGeometry args={[0.62, 0.44, 1, 1]} />
        </mesh>
      ))}
    </group>
  );
}
