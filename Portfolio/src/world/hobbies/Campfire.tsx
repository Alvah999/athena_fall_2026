/**
 * Campfire farewell set-piece near the end of Mini KHUSLEN's path.
 * Presence is pure progress; flame flicker is ambient-only and gated off in
 * capture mode so endpoints stay deterministic.
 */

"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import type { QualityTier } from "@/world/config";
import { GARDEN_Y, gardenMaterials } from "./shared";

type Props = {
  progressRef: ProgressRef;
  quality?: QualityTier;
  animateAmbient?: boolean;
};

/** Village-local seat beside the path terminus. */
export const CAMPFIRE_POS: [number, number, number] = [-24.6, GARDEN_Y, 9.05];

export function campfirePresence(progress: number): number {
  const rise = smoothstep(0.8, 0.86, progress);
  const fall = 1 - smoothstep(0.9, 0.945, progress);
  return clamp(rise * fall);
}

export default function Campfire({
  progressRef,
  quality = "high",
  animateAmbient = true,
}: Props) {
  const root = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const materials = useMemo(() => gardenMaterials(), []);

  const logMat = materials.woodDark;
  const stoneMat = materials.stoneShade;
  const emberMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ff8a3c",
        emissive: "#ff6a1a",
        emissiveIntensity: 1.4,
        roughness: 0.55,
      }),
    [],
  );
  const flameMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffc978",
        emissive: "#ff9a3a",
        emissiveIntensity: 2.2,
        roughness: 0.4,
        transparent: true,
        opacity: 0.92,
      }),
    [],
  );

  useFrame((state) => {
    const p = progressRef.current;
    const presence = campfirePresence(p);
    const node = root.current;
    if (node) {
      node.visible = presence > 0.004;
      node.scale.setScalar(Math.max(0.0001, presence));
    }

    if (!animateAmbient || presence < 0.05) {
      if (flame.current) flame.current.scale.set(1, 1, 1);
      if (glow.current) glow.current.intensity = presence * 1.6;
      return;
    }

    const t = state.clock.elapsedTime;
    const flicker = 0.92 + Math.sin(t * 9.2) * 0.06 + Math.sin(t * 14.1) * 0.04;
    if (flame.current) {
      flame.current.scale.set(0.95 + Math.sin(t * 7.4) * 0.08, flicker, 0.95);
    }
    if (glow.current) {
      glow.current.intensity = presence * (1.35 + Math.sin(t * 11) * 0.25);
    }
  });

  return (
    <group
      ref={root}
      name="campfire"
      position={CAMPFIRE_POS}
      scale={0.0001}
      visible={false}
    >
      {/* Stone ring */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42]}
            rotation={[0.2, a, 0.15]}
            castShadow
            receiveShadow
            material={stoneMat}
          >
            <dodecahedronGeometry args={[0.12, 0]} />
          </mesh>
        );
      })}

      {/* Crossed logs */}
      <mesh
        position={[0, 0.1, 0]}
        rotation={[0.15, 0.4, 0.1]}
        castShadow
        material={logMat}
      >
        <cylinderGeometry args={[0.07, 0.08, 0.85, 6]} />
      </mesh>
      <mesh
        position={[0, 0.14, 0]}
        rotation={[0.1, -0.7, -0.2]}
        castShadow
        material={logMat}
      >
        <cylinderGeometry args={[0.065, 0.075, 0.8, 6]} />
      </mesh>

      {/* Embers */}
      <mesh position={[0, 0.18, 0]} material={emberMat}>
        <sphereGeometry args={[0.14, 8, 6]} />
      </mesh>

      {/* Flame */}
      <mesh ref={flame} position={[0, 0.42, 0]} material={flameMat}>
        <coneGeometry args={[0.16, 0.48, 7]} />
      </mesh>
      <mesh position={[0.05, 0.55, -0.02]} scale={0.55} material={flameMat}>
        <coneGeometry args={[0.12, 0.36, 6]} />
      </mesh>

      {quality !== "low" ? (
        <pointLight
          ref={glow}
          position={[0, 0.7, 0]}
          color="#ffb070"
          intensity={1.6}
          distance={5.5}
          decay={2}
        />
      ) : null}

      {/* Two little sitting stones */}
      <mesh
        position={[0.55, 0.08, 0.35]}
        rotation={[0.1, 0.3, 0]}
        castShadow
        receiveShadow
        material={stoneMat}
      >
        <dodecahedronGeometry args={[0.16, 0]} />
      </mesh>
      <mesh
        position={[-0.5, 0.08, 0.4]}
        rotation={[-0.05, -0.4, 0.1]}
        castShadow
        receiveShadow
        material={stoneMat}
      >
        <dodecahedronGeometry args={[0.15, 0]} />
      </mesh>
    </group>
  );
}
