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
 * Meadow flower drifts at the page margins.
 *
 * Clusters are hand-seated on clear, flat ground between the lane, buildings
 * and props, then each flower is placed with seeded rejection so nothing
 * spills onto the path. Heads and stems are two instanced draws total, with
 * per-instance pastel colours on the blossoms.
 *
 * The cluster centres intentionally match the butterfly beds in Wildlife.
 */

const FLOWER_COUNTS: Record<Quality, number> = {
  high: 360,
  medium: 280,
  low: 200,
};

type Cluster = {
  x: number;
  z: number;
  radius: number;
};

const CLUSTERS: readonly Cluster[] = [
  { x: -20.2, z: -1.4, radius: 1.9 },
  { x: -2.2, z: 5.4, radius: 1.8 },
  { x: -12.8, z: 9.6, radius: 1.6 },
  { x: -8.0, z: -5.0, radius: 1.35 },
  { x: -22.8, z: 1.0, radius: 1.8 },
  { x: 2.6, z: 9.0, radius: 1.5 },
  { x: -26.4, z: -8.6, radius: 1.3 },
];

/** The walking lane, used only to keep blossoms off the flagstones. */
const LANE: ReadonlyArray<readonly [number, number]> = [
  [-11.0, 12.6],
  [-10.6, 10.2],
  [-9.8, 8.0],
  [-8.8, 6.4],
  [-7.4, 5.8],
  [-8.0, 3.2],
  [-10.4, 0.4],
  [-12.8, -2.6],
  [-14.8, -4.6],
  [-16.2, -6.2],
  [-14.4, -8.6],
  [-12.2, -10.4],
  [-9.8, -10.2],
  [-7.8, -9.0],
  [-6.0, -6.8],
  [-4.4, -5.6],
  [-2.8, -4.0],
  [-1.2, -2.0],
  [0.2, 0.2],
  [1.0, 2.0],
  [-0.2, 0.4],
  [-1.8, -5.2],
  [-2.4, -7.6],
  [-2.8, -9.4],
  [-0.6, -10.2],
  [0.8, -9.2],
  [-1.6, -8.4],
  [-4.0, -8.2],
  [-6.6, -8.8],
  [-8.4, -9.6],
  [-10.6, -11.6],
  [-13.8, -13.0],
  [-17.4, -13.2],
  [-20.8, -11.8],
  [-23.6, -9.8],
  [-26.0, -7.2],
  [-28.0, -4.4],
  [-29.8, -1.2],
  [-31.0, 2.2],
  [-31.4, 5.6],
  [-30.6, 8.2],
  [-28.8, 9.6],
  [-27.4, 10.4],
];

/** Distance from the lane, sampled as a polyline. */
function laneDistance(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i += 1) {
    const ax = LANE[i][0];
    const az = LANE[i][1];
    const bx = LANE[i + 1][0];
    const bz = LANE[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const lengthSq = dx * dx + dz * dz;
    const t =
      lengthSq > 0
        ? Math.max(
            0,
            Math.min(1, ((x - ax) * dx + (z - az) * dz) / lengthSq),
          )
        : 0;
    const px = ax + dx * t;
    const pz = az + dz * t;
    const distance = Math.hypot(x - px, z - pz);
    if (distance < best) best = distance;
  }
  return best;
}

/** Five petals around a small centre; one merged flat-shaded blossom. */
function blossomGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const petals = 5;
  for (let i = 0; i < petals; i += 1) {
    const angle = (i / petals) * Math.PI * 2;
    parts.push({
      geometry: new THREE.IcosahedronGeometry(1, 0),
      matrix: new THREE.Matrix4().compose(
        new THREE.Vector3(Math.cos(angle) * 0.036, 0, Math.sin(angle) * 0.036),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -angle, 0)),
        new THREE.Vector3(0.042, 0.013, 0.028),
      ),
    });
  }
  parts.push({
    geometry: new THREE.IcosahedronGeometry(1, 0),
    matrix: new THREE.Matrix4().compose(
      new THREE.Vector3(0, 0.014, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0.024, 0.016, 0.024),
    ),
  });
  return mergeParts(parts);
}

/** Unit-height stem, base at y=0, so instance scale.y is the stem length. */
function stemGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.006, 0.011, 1, 4, 1);
  geometry.translate(0, 0.5, 0);
  return geometry;
}

type FlowerWorld = {
  root: THREE.Group;
  blossomMaterial: THREE.MeshStandardMaterial;
  stemMaterial: THREE.MeshStandardMaterial;
  blossoms: THREE.InstancedMesh;
  stems: THREE.InstancedMesh;
  dispose: () => void;
};

const GROUND = 0.012;

function buildWorld(quality: Quality): FlowerWorld {
  const count = FLOWER_COUNTS[quality];
  const blossomMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.82,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: "#6f8a5c",
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });

  const blossomGeo = blossomGeometry();
  const stemGeo = stemGeometry();
  const blossoms = new THREE.InstancedMesh(
    blossomGeo,
    blossomMaterial,
    count,
  );
  const stems = new THREE.InstancedMesh(stemGeo, stemMaterial, count);
  blossoms.frustumCulled = false;
  stems.frustumCulled = false;

  const random = seeded(7319);
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const palette = [
    "#f2aec7",
    "#f8ecd2",
    "#d5b9ee",
    "#f4cfae",
    "#f7f1f8",
    "#e8a9b8",
    "#cfc2ef",
  ];

  const perCluster = Math.ceil(count / CLUSTERS.length);
  let placed = 0;

  for (
    let clusterIndex = 0;
    clusterIndex < CLUSTERS.length && placed < count;
    clusterIndex += 1
  ) {
    const cluster = CLUSTERS[clusterIndex];
    let attempts = 0;
    let inCluster = 0;
    while (inCluster < perCluster && placed < count && attempts < 900) {
      attempts += 1;
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * cluster.radius;
      const x = cluster.x + Math.cos(angle) * distance;
      const z = cluster.z + Math.sin(angle) * distance;
      // A little elbow room from the flagstones keeps boots off the blooms.
      if (laneDistance(x, z) < 0.95) continue;

      const stemHeight = 0.18 + random() * 0.2;
      const size = 0.72 + random() * 0.55;
      const lean = 0.05 + random() * 0.12;
      const leanDirection = random() * Math.PI * 2;

      dummy.position.set(x, GROUND, z);
      dummy.rotation.set(0, random() * Math.PI * 2, 0);
      dummy.scale.set(0.8 + random() * 0.45, stemHeight, 0.8 + random() * 0.45);
      dummy.updateMatrix();
      stems.setMatrixAt(placed, dummy.matrix);

      // Blossom sits at the stem tip with a small, consistent lean.
      const topX = x + Math.cos(leanDirection) * lean * 0.4;
      const topZ = z + Math.sin(leanDirection) * lean * 0.4;
      dummy.position.set(topX, GROUND + stemHeight, topZ);
      dummy.rotation.set(
        Math.cos(leanDirection) * lean,
        random() * Math.PI * 2,
        Math.sin(leanDirection) * lean,
      );
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      blossoms.setMatrixAt(placed, dummy.matrix);
      blossoms.setColorAt(
        placed,
        colour
          .set(palette[Math.floor(random() * palette.length)])
          .offsetHSL(0, 0, (random() - 0.5) * 0.05),
      );

      placed += 1;
      inCluster += 1;
    }
  }

  // Any residual capacity (only possible after a rejected cluster) collapses
  // to zero scale rather than leaving identity matrices at the origin.
  for (let i = placed; i < count; i += 1) {
    dummy.position.set(0, -10, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);
    blossoms.setMatrixAt(i, dummy.matrix);
    blossoms.setColorAt(i, colour.set("#f2aec7"));
  }

  blossoms.instanceMatrix.needsUpdate = true;
  stems.instanceMatrix.needsUpdate = true;
  if (blossoms.instanceColor) blossoms.instanceColor.needsUpdate = true;

  const root = new THREE.Group();
  root.add(blossoms, stems);

  const dispose = () => {
    blossomMaterial.dispose();
    stemMaterial.dispose();
    blossomGeo.dispose();
    stemGeo.dispose();
    blossoms.dispose();
    stems.dispose();
  };

  return {
    root,
    blossomMaterial,
    stemMaterial,
    blossoms,
    stems,
    dispose,
  };
}

type Props = {
  progressRef: ProgressRef;
  quality: Quality;
};

export default function FlowerFields({ progressRef, quality }: Props) {
  const world = useMemo(() => buildWorld(quality), [quality]);

  useEffect(() => () => world.dispose(), [world]);

  useFrame(() => {
    const p = progressRef.current;
    const presence = smoothstep(0.22, 0.3, p);
    world.root.visible = presence > 0.003;
    if (!world.root.visible) return;

    const depth = presence > 0.995;
    world.blossomMaterial.opacity = presence;
    world.blossomMaterial.depthWrite = depth;
    world.stemMaterial.opacity = presence;
    world.stemMaterial.depthWrite = depth;
  });

  return <primitive object={world.root} />;
}
