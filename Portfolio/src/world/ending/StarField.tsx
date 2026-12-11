"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { CAMPFIRE_X, CAMPFIRE_Z } from "@/world/ending/Campfire";
import { seeded } from "@/world/lib/geometry";

/**
 * The night dome that arrives with the campfire. It is authored relative to
 * the fire so it can share the village-local group without any extra offset.
 *
 * Star colour is the only per-frame animation: one deterministic wave per
 * point multiplies the precomputed base colour in place. There is no custom
 * shader, no per-frame allocation, and opacity is the pure `smoothstep` of
 * progress. The low moon is a single unlit sphere with an additive halo,
 * placed where the final camera's upper frame can find it.
 */

const STAR_COUNT = 600;
const TWO_PI = Math.PI * 2;
const STAR_RADIUS_MIN = 24;
const STAR_RADIUS_RANGE = 14;
const DOME_BASE_Y = 0.55;
const DOME_HEIGHT = 1.35;

const PURPLE = new THREE.Color("#d9c8ff");
const CREAM = new THREE.Color("#fff3d0");
const GOLD = new THREE.Color("#ffd27a");

let softDiscCache: THREE.Texture | null = null;

/** Round point sprite generated at runtime; no asset or network request. */
function softDiscTexture(): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  if (softDiscCache) return softDiscCache;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.28, "rgba(255,255,255,0.82)");
  gradient.addColorStop(0.62, "rgba(255,255,255,0.26)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  softDiscCache = texture;
  return texture;
}

function useSoftDiscTexture(): THREE.Texture | null {
  return useMemo(() => softDiscTexture(), []);
}

type StarField = {
  positions: Float32Array;
  base: Float32Array;
  colors: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
};

function buildStars(count: number): StarField {
  const random = seeded(271828);
  const positions = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const azimuth = random() * TWO_PI;
    // Squared elevation keeps most points near the horizon, where the final
    // camera can actually see them, while still completing the dome overhead.
    const elevation = Math.pow(random(), 2.2) * DOME_HEIGHT;
    const radius = STAR_RADIUS_MIN + random() * STAR_RADIUS_RANGE;
    const horizontal = Math.cos(elevation) * radius;
    positions[i * 3] = Math.cos(azimuth) * horizontal;
    positions[i * 3 + 1] = DOME_BASE_Y + Math.sin(elevation) * radius;
    positions[i * 3 + 2] = Math.sin(azimuth) * horizontal;

    const warmth = random();
    const brightness = 0.58 + random() * 0.42;
    color.copy(PURPLE).lerp(CREAM, warmth);
    if (random() < 0.12) color.lerp(GOLD, 0.55);
    base[i * 3] = color.r * brightness;
    base[i * 3 + 1] = color.g * brightness;
    base[i * 3 + 2] = color.b * brightness;
    colors[i * 3] = base[i * 3];
    colors[i * 3 + 1] = base[i * 3 + 1];
    colors[i * 3 + 2] = base[i * 3 + 2];

    phases[i] = random() * TWO_PI;
    speeds[i] = 0.35 + random() * 0.75;
  }
  return { positions, base, colors, phases, speeds };
}

export default function StarField({
  progressRef,
}: {
  progressRef: ProgressRef;
}) {
  const root = useRef<THREE.Group>(null);
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.PointsMaterial>(null);
  const moon = useRef<THREE.Mesh>(null);
  const moonMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const haloMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const stars = useMemo(() => buildStars(STAR_COUNT), []);
  const sprite = useSoftDiscTexture();

  useFrame((state) => {
    const presence = smoothstep(0.92, 0.98, progressRef.current);
    const visible = presence > 0.003;

    if (root.current) root.current.visible = visible;
    if (material.current) material.current.opacity = presence;
    if (moonMaterial.current) moonMaterial.current.opacity = presence;
    if (haloMaterial.current) haloMaterial.current.opacity = presence * 0.16;
    if (moon.current) moon.current.visible = visible;

    if (!visible) return;

    const geometry = points.current?.geometry;
    if (!geometry) return;
    const attribute = geometry.attributes.color;
    if (!(attribute instanceof THREE.BufferAttribute)) return;
    const data = attribute.array as Float32Array;
    const time = state.clock.elapsedTime;
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const phase = stars.phases[i];
      const wave =
        0.72 +
        0.28 *
          Math.sin(time * stars.speeds[i] * 0.55 + phase) *
          (0.6 + 0.4 * Math.cos(time * 0.19 + phase * 1.7));
      data[i * 3] = stars.base[i * 3] * wave;
      data[i * 3 + 1] = stars.base[i * 3 + 1] * wave;
      data[i * 3 + 2] = stars.base[i * 3 + 2] * wave;
    }
    attribute.needsUpdate = true;
  });

  return (
    <group ref={root} position={[CAMPFIRE_X, 0, CAMPFIRE_Z]} visible={false}>
      <points ref={points} frustumCulled={false} renderOrder={0}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[stars.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[stars.colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={material}
          map={sprite ?? undefined}
          color="#ffffff"
          size={0.085}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>

      {/* A single small moon, with a cheap additive halo. */}
      <mesh
        position={[13.65, 2.75, -24.47]}
        visible={false}
        ref={moon}
        renderOrder={2}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.32, 18, 14]} />
        <meshBasicMaterial
          ref={moonMaterial}
          color="#fff3d0"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh
        position={[13.65, 2.75, -24.47]}
        renderOrder={1}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.58, 18, 14]} />
        <meshBasicMaterial
          ref={haloMaterial}
          color="#d9c8ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}
