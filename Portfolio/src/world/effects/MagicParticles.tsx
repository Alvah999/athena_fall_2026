"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { bedroomAt } from "@/world/timeline";
import { seeded } from "@/world/assets/proceduralTextures";

/**
 * Deterministic particle washes. Positions are generated once per mount from
 * a seeded PRNG, so the same `p` always shows the same cloud; only group
 * transforms and material opacity animate. No per-frame allocation.
 */

const LAVENDER = new THREE.Color("#c9a2ee");
const GOLD = new THREE.Color("#ffd98a");
const ROSE = new THREE.Color("#f0b6c8");
const CREAM = new THREE.Color("#fff1d6");

function fillColors(
  count: number,
  pick: (index: number) => THREE.Color,
): Float32Array {
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const color = pick(i);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  return colors;
}

/**
 * Motes drifting in the window's sun shaft. Fades out with the room and is
 * skipped by the room's material fade so this component owns its opacity.
 */
export function BedroomDust({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const { positions, colors } = useMemo(() => {
    const random = seeded(73);
    const count = 130;
    const points = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      points[i * 3] = 0.25 + random() * 2.5;
      points[i * 3 + 1] = 1.15 + random() * 1.65;
      points[i * 3 + 2] = -4.15 + random() * 2.55;
    }
    return {
      positions: points,
      colors: fillColors(count, (i) => (i % 7 === 0 ? GOLD : CREAM)),
    };
  }, []);

  useFrame((state) => {
    const p = progressRef.current;
    const presence = bedroomAt(p);
    if (material.current) {
      material.current.opacity =
        presence * (animateAmbient ? 0.5 : 0.42);
    }
    if (!group.current) return;
    if (animateAmbient) {
      const t = state.clock.elapsedTime;
      group.current.rotation.y = t * 0.02;
      group.current.position.y = Math.sin(t * 0.35) * 0.04;
    } else {
      group.current.rotation.y = 0.1;
      group.current.position.y = 0;
    }
  });

  return (
    <group ref={group}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={material}
          size={0.022}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          userData={{ skipFade: true }}
        />
      </points>
    </group>
  );
}

/**
 * The kingdom assembling out of the open book: a lavender/gold helix over the
 * desk that rises as she falls, then dissolves into the new world. Sits outside
 * the room fade group so it can outlive the room.
 */
export function AssemblyParticles({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const { positions, colors } = useMemo(() => {
    const random = seeded(1997);
    const count = 520;
    const points = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const lane = i % 3;
      const angle = random() * Math.PI * 2 + lane * ((Math.PI * 2) / 3);
      const radius = 0.25 + random() * 1.15;
      const y = 1.02 + random() * 2.5 + lane * 0.18;
      points[i * 3] = Math.cos(angle) * radius;
      points[i * 3 + 1] = y;
      points[i * 3 + 2] = -2.25 + Math.sin(angle) * radius;
    }
    return {
      positions: points,
      colors: fillColors(count, (i) =>
        i % 5 === 0 ? GOLD : i % 4 === 0 ? ROSE : LAVENDER,
      ),
    };
  }, []);

  useFrame((state) => {
    const p = progressRef.current;
    const appear = smoothstep(0.1, 0.14, p);
    const linger = 1 - smoothstep(0.26, 0.3, p);
    const presence = clamp(appear * linger);
    if (material.current) {
      material.current.opacity = presence * 0.9;
    }
    if (!group.current) return;
    group.current.visible = presence > 0.004;
    const t = animateAmbient ? state.clock.elapsedTime : 0.4;
    group.current.rotation.y = t * (animateAmbient ? 0.5 : 0);
    group.current.scale.setScalar(0.75 + presence * 0.35);
    group.current.position.y = (1 - appear) * -0.35;
  });

  return (
    <group ref={group} visible={false}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={material}
          size={0.045}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
