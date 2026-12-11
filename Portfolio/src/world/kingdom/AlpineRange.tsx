"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { mergeParts, seeded } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";

type Quality = "high" | "medium" | "low";

/**
 * Distant alpine range.
 *
 * The range is authored in village-local space, with the village centre at
 * [-11, 0]. It rings the page beyond the existing rolling hills, so it never
 * competes with the near Landscape silhouette or the windmill. Three instanced
 * depth bands (each a single draw) plus one instanced snow-cap band and one
 * merged castle keep the whole thing to seven draw calls.
 */

const CENTRE_X = -11;
const CENTRE_Z = 0;

/** Where the castle peak sits on the middle band. */
const CASTLE_ANGLE = -Math.PI * 0.68;
const CASTLE_RADIUS = 71;
const CASTLE_HEIGHT = 27;

type BandConfig = {
  color: string;
  baseY: number;
  radius: [number, number];
  height: [number, number];
  width: [number, number];
  count: Record<Quality, number>;
  segments: Record<Quality, number>;
  seed: number;
};

/**
 * Near band is the darkest and most saturated; the far band is pale enough to
 * dissolve into the valley fog. Bases sit below the field plane (the existing
 * Landscape skirt hides them), so the peaks appear to grow out of the horizon.
 */
const BANDS: readonly BandConfig[] = [
  {
    color: "#6f7fa8",
    baseY: -6.2,
    radius: [53, 62],
    height: [11, 19],
    width: [13, 19],
    count: { high: 20, medium: 15, low: 11 },
    segments: { high: 7, medium: 6, low: 5 },
    seed: 9031,
  },
  {
    color: "#8b9ac0",
    baseY: -6.8,
    radius: [65, 76],
    height: [17, 27],
    width: [17, 25],
    count: { high: 18, medium: 14, low: 10 },
    segments: { high: 7, medium: 6, low: 5 },
    seed: 4409,
  },
  {
    color: "#b9c4de",
    baseY: -7.4,
    radius: [80, 94],
    height: [23, 36],
    width: [21, 31],
    count: { high: 18, medium: 14, low: 10 },
    segments: { high: 6, medium: 5, low: 5 },
    seed: 2711,
  },
];

const DAY_WHITE = new THREE.Color("#ffffff");
const NIGHT_TINT = new THREE.Color("#b7c5ea");
const SNOW_DAY = new THREE.Color("#f2ecff");
const SNOW_NIGHT = new THREE.Color("#c8d4f4");
const NIGHT_EMISSIVE = new THREE.Color("#1b2447");
const CASTLE_DAY = new THREE.Color("#4b3f6b");
const CASTLE_NIGHT = new THREE.Color("#2f2a4e");
const BLACK = new THREE.Color("#000000");

/**
 * A low-poly peak: three jittered radial rows meeting at a single apex. The
 * seam uses one height per ring, so the surface closes without cracks, and
 * non-indexed output gives the flat-faceted alpine read.
 */
function peakGeometry(seed: number, segments: number): THREE.BufferGeometry {
  const random = seeded(seed);
  const rows = 3;
  const rings: Array<Array<[number, number, number]>> = [];

  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const ring: Array<[number, number, number]> = [];
    for (let seg = 0; seg < segments; seg += 1) {
      const angle = (seg / segments) * Math.PI * 2;
      const wobble = 0.76 + random() * 0.34;
      const radius =
        row === rows ? 0 : Math.pow(1 - t, 1.18) * wobble;
      const y =
        row === rows ? 1 : t + (row === 0 ? 0 : (random() - 0.5) * 0.045);
      ring.push([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
    }
    rings.push(ring);
  }

  const positions: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let seg = 0; seg < segments; seg += 1) {
      const a = rings[row][seg];
      const b = rings[row][(seg + 1) % segments];
      const c = rings[row + 1][seg];
      const d = rings[row + 1][(seg + 1) % segments];
      positions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
      if (row < rows - 1) {
        positions.push(b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function snowCapGeometry(segments: number): THREE.BufferGeometry {
  const geometry = new THREE.ConeGeometry(1, 1, segments, 1, true);
  // Base at local y=0, apex at y=1 so the instance scale is readable.
  geometry.translate(0, 0.5, 0);
  return geometry;
}

/** A tiny merged silhouette: keep, four corner towers, roofs and merlons. */
function castleGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const add = (
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) => {
    const matrix = new THREE.Matrix4().setPosition(x, y, z);
    parts.push({ geometry, matrix });
  };

  // Plinth planted on the summit.
  add(new THREE.BoxGeometry(2.4, 0.32, 1.8), 0, 0.16, 0);
  // Keep and its steep roof.
  add(new THREE.BoxGeometry(1.45, 1.25, 1.0), 0, 0.92, 0);
  add(new THREE.ConeGeometry(1.05, 0.72, 4), 0, 1.9, 0);
  // Four corner towers with conical caps.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(new THREE.BoxGeometry(0.42, 1.85, 0.42), sx * 0.88, 1.24, sz * 0.58);
      add(new THREE.ConeGeometry(0.34, 0.6, 4), sx * 0.88, 2.46, sz * 0.58);
    }
  }
  // Merlons along the keep's long sides.
  for (let i = -1; i <= 1; i += 1) {
    add(new THREE.BoxGeometry(0.16, 0.24, 0.12), i * 0.42, 1.62, 0.52);
    add(new THREE.BoxGeometry(0.16, 0.24, 0.12), i * 0.42, 1.62, -0.52);
  }
  // Gatehouse block facing the village.
  add(new THREE.BoxGeometry(0.5, 0.7, 0.42), 0, 0.67, 0.6);

  return mergeParts(parts);
}

type AlpineWorld = {
  root: THREE.Group;
  mountainMaterial: THREE.MeshStandardMaterial;
  snowMaterial: THREE.MeshStandardMaterial;
  castleMaterial: THREE.MeshStandardMaterial;
  geometries: THREE.BufferGeometry[];
  meshes: THREE.InstancedMesh[];
  dispose: () => void;
};

function buildWorld(quality: Quality): AlpineWorld {
  const root = new THREE.Group();
  const mountainMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.97,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0,
  });
  const snowMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.86,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0,
  });
  const castleMaterial = new THREE.MeshStandardMaterial({
    color: "#4b3f6b",
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    emissive: new THREE.Color("#000000"),
    emissiveIntensity: 0,
  });

  const capGeometry = snowCapGeometry(quality === "low" ? 5 : 6);
  const geometries: THREE.BufferGeometry[] = [capGeometry];
  const meshes: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();

  type Summit = { x: number; y: number; z: number };
  let castleSummit: Summit | null = null;

  // A plain loop (not forEach) so TypeScript's control-flow analysis sees the
  // `castleSummit` assignment below and does not narrow it to `null` at use.
  for (let bandIndex = 0; bandIndex < BANDS.length; bandIndex += 1) {
    const config = BANDS[bandIndex];
    const random = seeded(config.seed);
    const count = config.count[quality];
    const geometry = peakGeometry(config.seed + 101, config.segments[quality]);
    geometries.push(geometry);

    const mountains = new THREE.InstancedMesh(
      geometry,
      mountainMaterial,
      count,
    );
    mountains.frustumCulled = false;

    const caps = new THREE.InstancedMesh(capGeometry, snowMaterial, count);
    caps.frustumCulled = false;

    for (let i = 0; i < count; i += 1) {
      const isCastlePeak = bandIndex === 1 && i === 0;
      const angle = isCastlePeak
        ? CASTLE_ANGLE
        : (i / count) * Math.PI * 2 + (random() - 0.5) * 0.24;
      const radius = isCastlePeak
        ? CASTLE_RADIUS
        : config.radius[0] + random() * (config.radius[1] - config.radius[0]);
      const height = isCastlePeak
        ? CASTLE_HEIGHT
        : config.height[0] +
          random() * (config.height[1] - config.height[0]);
      const width = isCastlePeak
        ? 17
        : config.width[0] + random() * (config.width[1] - config.width[0]);
      const depth = width * (0.66 + random() * 0.24);
      const x = CENTRE_X + Math.cos(angle) * radius;
      const z = CENTRE_Z + Math.sin(angle) * radius;
      const baseY = config.baseY + (random() - 0.5) * 0.9;
      const rotationY = random() * Math.PI * 2;

      dummy.position.set(x, baseY, z);
      dummy.rotation.set(0, rotationY, 0);
      dummy.scale.set(width, height, depth);
      dummy.updateMatrix();
      mountains.setMatrixAt(i, dummy.matrix);
      mountains.setColorAt(
        i,
        colour
          .set(config.color)
          .offsetHSL(0, (random() - 0.5) * 0.03, (random() - 0.5) * 0.08),
      );

      // Snow sits on the upper 40%: cap base at 60% of the peak, cap top at the
      // summit, with a small radial overlap so no blue seam shows.
      dummy.position.set(x, baseY + height * 0.6, z);
      dummy.rotation.set(0, rotationY, 0);
      dummy.scale.set(width * 0.39, height * 0.4, depth * 0.39);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      caps.setColorAt(
        i,
        colour
          .set("#f2ecff")
          .offsetHSL(0, 0, (random() - 0.5) * 0.055),
      );

      if (isCastlePeak) {
        castleSummit = { x, y: baseY + height - 0.16, z };
      }
    }

    mountains.instanceMatrix.needsUpdate = true;
    if (mountains.instanceColor) mountains.instanceColor.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    if (caps.instanceColor) caps.instanceColor.needsUpdate = true;

    meshes.push(mountains, caps);
    root.add(mountains, caps);
  }

  const castleGeo = castleGeometry();
  geometries.push(castleGeo);
  const castle = new THREE.Mesh(castleGeo, castleMaterial);
  if (castleSummit) {
    castle.position.set(castleSummit.x, castleSummit.y, castleSummit.z);
    castle.rotation.y = 0.42;
  } else {
    // Defensive: the middle band always exists, but keep the mesh valid.
    castle.position.set(CENTRE_X - 45, 15, -55);
  }
  root.add(castle);

  const dispose = () => {
    mountainMaterial.dispose();
    snowMaterial.dispose();
    castleMaterial.dispose();
    geometries.forEach((geometry) => geometry.dispose());
    meshes.forEach((mesh) => mesh.dispose());
  };

  return {
    root,
    mountainMaterial,
    snowMaterial,
    castleMaterial,
    geometries,
    meshes,
    dispose,
  };
}

type Props = {
  progressRef: ProgressRef;
  quality: Quality;
};

export default function AlpineRange({ progressRef, quality }: Props) {
  const world = useMemo(() => buildWorld(quality), [quality]);

  useEffect(() => () => world.dispose(), [world]);

  useFrame(() => {
    const p = progressRef.current;
    const presence = smoothstep(0.17, 0.26, p);
    world.root.visible = presence > 0.003;
    if (!world.root.visible) return;

    const night = smoothstep(0.9, 0.99, p);
    const depth = presence > 0.995;

    world.mountainMaterial.opacity = presence;
    world.mountainMaterial.depthWrite = depth;
    // Night does not blacken the range; it shifts the blue-violet cooler and
    // lifts a faint emissive so the moonlit silhouette survives the fog.
    world.mountainMaterial.color
      .copy(DAY_WHITE)
      .lerp(NIGHT_TINT, night * 0.9);
    world.mountainMaterial.emissive
      .copy(BLACK)
      .lerp(NIGHT_EMISSIVE, night);
    world.mountainMaterial.emissiveIntensity = 0.3 * night;

    world.snowMaterial.opacity = presence;
    world.snowMaterial.depthWrite = depth;
    world.snowMaterial.color
      .copy(SNOW_DAY)
      .lerp(SNOW_NIGHT, night * 0.9);
    world.snowMaterial.emissive.copy(BLACK).lerp(NIGHT_EMISSIVE, night);
    world.snowMaterial.emissiveIntensity = 0.22 * night;

    world.castleMaterial.opacity = presence;
    world.castleMaterial.depthWrite = depth;
    world.castleMaterial.color.copy(CASTLE_DAY).lerp(CASTLE_NIGHT, night);
    world.castleMaterial.emissive.copy(BLACK).lerp(NIGHT_EMISSIVE, night);
    world.castleMaterial.emissiveIntensity = 0.18 * night;
  });

  return <primitive object={world.root} />;
}
