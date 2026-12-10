"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { LANDMARKS } from "@/data/landmarks";
import { mergeParts, seeded } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";
import { PATH_POINTS } from "@/world/character/characterPath";
import { villageRiseAt } from "@/world/timeline";
import type { ProgressRef } from "@/types/journey";

/**
 * Props sit on the inset meadow. The lane is drawn at ROAD_Y above this, so
 * keep everything grounded just above the meadow plane to avoid z-fighting.
 */
const GROUND = 0.02;
const WATER_Y = 0.018;

/** A small stream enters from the left margin, crosses the lane and pools. */
const STREAM: Array<[number, number]> = [
  [-29.2, -0.9],
  [-27.8, 0.9],
  [-26.2, 3.0],
  [-24.62, 4.98],
  [-23.1, 6.3],
  [-22.15, 8.2],
];
const STREAM_WIDTH = 1.15;
const POND = { x: -22.15, z: 8.2, radius: 1.32 };
const BRIDGE = { x: -24.62, z: 4.98, rot: -0.499 };
const WELL = { x: 0.8, z: 6.8 };
const CART = { x: 4.2, z: 6.4, rot: -0.4 };

type TreeSpec = [x: number, z: number, scale: number, blossom?: boolean];

/** Hand-placed trees, kept clear of the lane, stream and landmark footprints. */
const TREES: TreeSpec[] = [
  [-15.6, 10.9, 1.0, true],
  [-17.8, 6.2, 1.15, false],
  [-29.0, 7.2, 0.95, false],
  [-28.6, -9.4, 0.9, false],
  [-21.8, -12.6, 1.05, false],
  [-15.2, -12.6, 0.85, false],
  [-10.8, -13.6, 0.8, false],
  [1.4, -13.6, 0.9, false],
  [8.2, -12.4, 1.1, false],
  [8.8, -5.6, 0.95, true],
  [7.4, 6.8, 1.05, true],
  [1.6, 12.6, 1.15, false],
  [-4.6, 11.4, 0.8, false],
  [-13.0, 12.4, 0.9, true],
  [9.4, 10.4, 0.9, false],
  [-13.2, -3.2, 0.85, true],
  [-14.2, 4.4, 0.95, true],
  [4.4, 9.2, 1.0, false],
  [6.2, 3.4, 0.85, true],
  [-20.0, 11.6, 0.95, false],
  [-19.6, 2.2, 0.75, true],
  [-7.8, 11.6, 0.75, false],
  [5.6, -1.8, 0.8, true],
  [-30.2, -3.4, 0.9, false],
];

/** Rough footprint radius used to keep flowers out of buildings. */
const BUILDING_CLEARANCE: Record<string, number> = {
  mementos: 3.9,
  unana: 2.7,
  louve: 2.5,
  forma: 2.7,
  monad: 4.0,
  solaris: 2.6,
  talyn: 3.3,
};

function distanceToPath(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < PATH_POINTS.length; i += 1) {
    const dx = PATH_POINTS[i][0] - x;
    const dz = PATH_POINTS[i][1] - z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function segmentDistance(
  x: number,
  z: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lengthSq = abx * abx + abz * abz || 1;
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * abx + (z - az) * abz) / lengthSq),
  );
  return Math.hypot(x - (ax + abx * t), z - (az + abz * t));
}

function distanceToStream(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < STREAM.length - 1; i += 1) {
    best = Math.min(
      best,
      segmentDistance(
        x,
        z,
        STREAM[i][0],
        STREAM[i][1],
        STREAM[i + 1][0],
        STREAM[i + 1][1],
      ),
    );
  }
  const pond = Math.hypot(x - POND.x, z - POND.z) - POND.radius;
  return Math.min(best, Math.max(0, pond));
}

function nearBuilding(x: number, z: number): boolean {
  for (const landmark of LANDMARKS) {
    const radius = BUILDING_CLEARANCE[landmark.id] ?? 3;
    if (
      Math.hypot(x - landmark.position[0], z - landmark.position[1]) < radius
    ) {
      return true;
    }
  }
  return false;
}

/** Layered-canopy trees: one instanced trunk draw and one canopy draw. */
function buildTrees() {
  const trunkGeometry = new THREE.CylinderGeometry(0.1, 0.18, 1.5, 7);
  trunkGeometry.translate(0, 0.75, 0);
  const canopyGeometry = new THREE.IcosahedronGeometry(1, 2);

  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: "#6d4a34",
    roughness: 0.94,
  });
  const canopyMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.9,
  });

  const blobs = [
    [0, 1.56, 0, 0.88],
    [0.56, 1.3, 0.2, 0.62],
    [-0.52, 1.36, -0.22, 0.64],
    [0.16, 2.02, 0.08, 0.58],
    [-0.18, 1.18, 0.62, 0.54],
    [0.2, 1.24, -0.6, 0.55],
  ] as const;

  const trunks = new THREE.InstancedMesh(
    trunkGeometry,
    trunkMaterial,
    TREES.length,
  );
  const canopies = new THREE.InstancedMesh(
    canopyGeometry,
    canopyMaterial,
    TREES.length * blobs.length,
  );
  trunks.castShadow = true;
  canopies.castShadow = true;

  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const greens = ["#93ab79", "#a8b99b", "#7f9a68", "#b6c39a", "#8da77a"];
  // Blossom canopies keep a green under-layer so they read as trees rather
  // than floating pink clouds.
  const blossoms = [
    "#eeb7c8",
    "#f4cdd9",
    "#e2a2b6",
    "#f7dbe4",
    "#a9bd92",
  ];
  let canopyIndex = 0;

  TREES.forEach(([x, z, scale, blossom], i) => {
    const random = seeded(i * 73 + 17);
    const rotation = random() * Math.PI * 2;
    dummy.position.set(x, GROUND, z);
    dummy.rotation.set(0, rotation, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const shades = blossom ? blossoms : greens;
    blobs.forEach(([ox, oy, oz, radius], blob) => {
      const jitter = (random() - 0.5) * 0.09;
      const wx = (ox * cos - oz * sin + jitter) * scale;
      const wz = (ox * sin + oz * cos + jitter) * scale;
      dummy.position.set(x + wx, GROUND + oy * scale, z + wz);
      dummy.rotation.set(0, random() * Math.PI * 2, 0);
      dummy.scale.set(
        radius * scale * (1 + (random() - 0.5) * 0.08),
        radius * scale * 0.94,
        radius * scale * (1 + (random() - 0.5) * 0.08),
      );
      dummy.updateMatrix();
      canopies.setMatrixAt(canopyIndex, dummy.matrix);
      canopies.setColorAt(
        canopyIndex,
        colour.set(shades[(i + blob * 2) % shades.length]),
      );
      canopyIndex += 1;
    });
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  return { trunks, canopies };
}

/** Warm lamp posts with a short arm holding the lantern over the lane. */
function buildLanterns() {
  const postGeometry = new THREE.CylinderGeometry(0.05, 0.07, 2.1, 6);
  postGeometry.translate(0, 1.05, 0);
  const armGeometry = new THREE.BoxGeometry(0.5, 0.05, 0.05);
  armGeometry.translate(0.25, 2.0, 0);
  const post = mergeParts([
    { geometry: postGeometry },
    { geometry: armGeometry },
  ]);
  const glassGeometry = new THREE.BoxGeometry(0.24, 0.3, 0.24);
  const capGeometry = new THREE.ConeGeometry(0.2, 0.16, 4);

  const darkMaterial = new THREE.MeshStandardMaterial({
    color: "#43301f",
    roughness: 0.8,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: "#ffd9a0",
    emissive: "#ffb867",
    emissiveIntensity: 1.5,
    roughness: 0.35,
  });

  const placements: Array<[number, number, number, number, number]> = [];
  const count = 10;
  const points = PATH_POINTS;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i += 1) {
    const fraction = (i + 0.5) / count;
    const index = Math.min(
      points.length - 2,
      Math.max(1, Math.round(fraction * (points.length - 1))),
    );
    const [x, z] = points[index];
    const tx = points[index + 1][0] - points[index - 1][0];
    const tz = points[index + 1][1] - points[index - 1][1];
    const length = Math.hypot(tx, tz) || 1;
    const side = i % 2 === 0 ? 1 : -1;
    const offset = 1.95;
    const px = x + (tz / length) * offset * side;
    const pz = z + (-tx / length) * offset * side;
    if (distanceToStream(px, pz) < 0.8) continue;
    if (
      Math.hypot(px - BRIDGE.x, pz - BRIDGE.z) < 1.9 ||
      Math.hypot(px - WELL.x, pz - WELL.z) < 1.4 ||
      Math.hypot(px - CART.x, pz - CART.z) < 1.7
    ) {
      continue;
    }
    // The arm points back towards the lane.
    const inx = (-tz / length) * side;
    const inz = (tx / length) * side;
    placements.push([px, pz, inx, inz, Math.atan2(-inz, inx)]);
  }

  const posts = new THREE.InstancedMesh(post, darkMaterial, placements.length);
  const glass = new THREE.InstancedMesh(
    glassGeometry,
    glassMaterial,
    placements.length,
  );
  const caps = new THREE.InstancedMesh(
    capGeometry,
    darkMaterial,
    placements.length,
  );
  posts.castShadow = true;

  placements.forEach(([px, pz, inx, inz, angle], i) => {
    dummy.position.set(px, GROUND, pz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px + inx * 0.44, GROUND + 1.94, pz + inz * 0.44);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    glass.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px + inx * 0.44, GROUND + 2.13, pz + inz * 0.44);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  glass.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  return { posts, glass, caps };
}

/** Instanced grass tufts: one draw for hundreds of soft clumps. */
function buildGrass(low: boolean) {
  const random = seeded(4711);
  // A clump is seven tapered, softly leaning blades merged into one geometry,
  // so an instance reads as a low tuft. The old single cone per instance stood
  // 0.32 tall and looked like a triangular spike at street level.
  const bladeParts: GeometryPart[] = [];
  const blades = 7;
  for (let i = 0; i < blades; i += 1) {
    const angle = (i / blades) * Math.PI * 2 + random() * 0.6;
    const height = 0.09 + random() * 0.055;
    const width = 0.02 + random() * 0.012;
    const lean = 0.045 + random() * 0.04;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          -width, 0, 0,
          width, 0, 0,
          -width * 0.7, height * 0.55, lean * 0.42,
          width * 0.7, height * 0.55, lean * 0.42,
          0, height, lean,
        ],
        3,
      ),
    );
    geometry.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
    geometry.computeVertexNormals();
    const matrix = new THREE.Matrix4().makeRotationY(angle);
    matrix.setPosition(Math.cos(angle) * 0.016, 0, Math.sin(angle) * 0.016);
    bladeParts.push({ geometry, matrix });
  }
  const clumpGeometry = mergeParts(bladeParts);
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 1,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const target = low ? 260 : 900;
  const placements: Array<[number, number, number]> = [];
  let attempts = 0;
  while (placements.length < target && attempts < target * 12) {
    attempts += 1;
    const x = -29.6 + random() * 37.2;
    const z = -12.4 + random() * 24.8;
    if (distanceToPath(x, z) < 1.75) continue;
    if (distanceToStream(x, z) < 0.9) continue;
    if (Math.hypot(x - WELL.x, z - WELL.z) < 1.1) continue;
    if (Math.hypot(x - CART.x, z - CART.z) < 1.6) continue;
    placements.push([x, z, 0.55 + random() * 0.55]);
  }

  const mesh = new THREE.InstancedMesh(
    clumpGeometry,
    material,
    placements.length,
  );
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const shades = ["#93aa78", "#a7b78f", "#829c6d", "#b3c39a", "#9caf80"];
  placements.forEach(([x, z, scale], i) => {
    dummy.position.set(x, GROUND, z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, colour.set(shades[i % shades.length]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/** Wildflowers off the lane: low blossom clumps, still only two instanced draws. */
function buildFlowers() {
  const random = seeded(90210);
  const placements: Array<[number, number, number, number]> = [];
  const target = 400;
  let attempts = 0;
  while (placements.length < target && attempts < target * 16) {
    attempts += 1;
    const x = -29.6 + random() * 37.2;
    const z = -12.4 + random() * 24.8;
    if (distanceToPath(x, z) < 1.8) continue;
    if (distanceToStream(x, z) < 0.95) continue;
    if (nearBuilding(x, z)) continue;
    if (Math.hypot(x + 26.6, z - 12.2) < 3.2) continue;
    if (Math.hypot(x - WELL.x, z - WELL.z) < 1.3) continue;
    if (Math.hypot(x - CART.x, z - CART.z) < 1.7) continue;
    placements.push([x, z, 0.75 + random() * 0.75, random()]);
  }

  // Bake five squat blossoms into one cluster geometry. A single instance is
  // then a whole flower head, so a flower reads as a dense low clump at street
  // level instead of a ball balanced on a cone stem, and the draw count stays
  // at two. Heights stay under ~0.1 of a unit, well below the benches.
  const blossomParts: GeometryPart[] = [];
  const blossoms: Array<[number, number, number, number]> = [
    [0, 0.045, 0, 0.052],
    [0.07, 0.032, 0.02, 0.043],
    [-0.06, 0.03, 0.035, 0.041],
    [0.025, 0.028, -0.065, 0.045],
    [-0.032, 0.058, -0.03, 0.038],
  ];
  for (const [x, y, z, radius] of blossoms) {
    const geometry = new THREE.IcosahedronGeometry(radius, 0);
    geometry.scale(1, 0.62, 1);
    geometry.translate(x, y, z);
    blossomParts.push({ geometry });
  }
  const headGeometry = mergeParts(blossomParts);

  // A rosette of small leaves grounds the blossom cluster in the meadow.
  const leafParts: GeometryPart[] = [];
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const geometry = new THREE.IcosahedronGeometry(0.05, 0);
    geometry.scale(1.7, 0.28, 0.8);
    const matrix = new THREE.Matrix4().makeRotationY(angle);
    matrix.setPosition(
      Math.cos(angle) * 0.055,
      0.012,
      Math.sin(angle) * 0.055,
    );
    leafParts.push({ geometry, matrix });
  }
  const stemGeometry = mergeParts(leafParts);
  const stemMaterial = new THREE.MeshStandardMaterial({
    color: "#7e9a63",
    roughness: 0.9,
  });
  const headMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.72,
  });

  const stems = new THREE.InstancedMesh(
    stemGeometry,
    stemMaterial,
    placements.length,
  );
  const heads = new THREE.InstancedMesh(
    headGeometry,
    headMaterial,
    placements.length,
  );

  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const shades = ["#e8a0b9", "#f3e6c8", "#cbb6dd", "#eebfc8", "#f0d4b8"];
  placements.forEach(([x, z, scale, tint], i) => {
    const yaw = i * 0.7 + tint * 0.4;
    dummy.position.set(x, GROUND, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, GROUND, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(scale, scale * (0.85 + tint * 0.3), scale);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    heads.setColorAt(
      i,
      colour.set(shades[Math.floor(tint * shades.length)]),
    );
  });
  stems.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  return { stems, heads };
}

/* -------------------------------------------------------------------------
 * Static built props. Everything is baked into one geometry per material so
 * fences, benches, the well, cart and bridge together cost four draws.
 * ---------------------------------------------------------------------- */

type Vec = [number, number, number];

function transform(
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Matrix4 {
  const matrix = new THREE.Matrix4().makeRotationFromEuler(
    new THREE.Euler(rx, ry, rz, "YXZ"),
  );
  matrix.setPosition(x, y, z);
  return matrix;
}

function pushBox(
  list: GeometryPart[],
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  list.push({
    geometry: new THREE.BoxGeometry(width, height, depth),
    matrix: transform(x, y, z, rx, ry, rz),
  });
}

function pushCylinder(
  list: GeometryPart[],
  topRadius: number,
  bottomRadius: number,
  height: number,
  segments: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  list.push({
    geometry: new THREE.CylinderGeometry(
      topRadius,
      bottomRadius,
      height,
      segments,
    ),
    matrix: transform(x, y, z, rx, ry, rz),
  });
}

function pushSphere(
  list: GeometryPart[],
  radius: number,
  x: number,
  y: number,
  z: number,
) {
  list.push({
    geometry: new THREE.SphereGeometry(radius, 6, 4),
    matrix: transform(x, y, z),
  });
}

function pushTorus(
  list: GeometryPart[],
  radius: number,
  tube: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
) {
  list.push({
    geometry: new THREE.TorusGeometry(radius, tube, 6, 18),
    matrix: transform(x, y, z, rx),
  });
}

/** Bake a local group of parts into a list with an extra parent transform. */
function bake(
  list: GeometryPart[],
  parts: GeometryPart[],
  parent: THREE.Matrix4,
) {
  for (const part of parts) {
    const matrix = parent.clone();
    if (part.matrix) matrix.multiply(part.matrix);
    list.push({ geometry: part.geometry, matrix });
  }
}

const FENCES: Array<[number, number, number, number]> = [
  [-28.4, -5.8, -25.4, -5.8],
  [1.0, 11.8, 4.8, 11.8],
  [7.0, -1.4, 7.0, 2.6],
  [-29.4, 9.9, -27.2, 9.9],
];

const BENCHES: Array<{ x: number; z: number; rot: number }> = [
  { x: -15.4, z: 8.2, rot: 0.5 },
  { x: -16.4, z: -3.0, rot: -1.0 },
  { x: -1.0, z: 10.2, rot: 2.6 },
];

function buildBankStones(low: boolean) {
  const random = seeded(5150);
  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.95,
    flatShading: true,
  });
  const count = low ? 20 : 36;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const shades = ["#cfc3ac", "#baaf9c", "#d9cfba", "#a99f8c"];
  for (let i = 0; i < count; i += 1) {
    const segment = Math.min(
      STREAM.length - 2,
      Math.floor(random() * (STREAM.length - 1)),
    );
    const [ax, az] = STREAM[segment];
    const [bx, bz] = STREAM[segment + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const length = Math.hypot(dx, dz) || 1;
    const t = random();
    const side = random() > 0.5 ? 1 : -1;
    const offset = 0.62 + random() * 0.38;
    dummy.position.set(
      ax + dx * t + (-dz / length) * offset * side,
      GROUND - 0.02,
      az + dz * t + (dx / length) * offset * side,
    );
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    const scale = 0.15 + random() * 0.18;
    dummy.scale.set(scale * 1.3, scale * 0.8, scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, colour.set(shades[i % shades.length]));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

function buildReeds(low: boolean) {
  const random = seeded(881);
  const geometry = new THREE.ConeGeometry(0.045, 0.55, 3);
  geometry.translate(0, 0.275, 0);
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.92,
    flatShading: true,
  });
  const target = low ? 12 : 30;
  const placements: Array<[number, number, number]> = [];
  let attempts = 0;
  while (placements.length < target && attempts < target * 20) {
    attempts += 1;
    const segment = Math.min(
      STREAM.length - 2,
      Math.floor(random() * (STREAM.length - 1)),
    );
    const [ax, az] = STREAM[segment];
    const [bx, bz] = STREAM[segment + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const length = Math.hypot(dx, dz) || 1;
    const t = random();
    const side = random() > 0.5 ? 1 : -1;
    const offset = 0.52 + random() * 0.26;
    const x = ax + dx * t + (-dz / length) * offset * side;
    const z = az + dz * t + (dx / length) * offset * side;
    if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 2.0) continue;
    placements.push([x, z, 0.65 + random() * 0.8]);
  }
  const mesh = new THREE.InstancedMesh(
    geometry,
    material,
    Math.max(1, placements.length),
  );
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const shades = ["#7d9668", "#91a879", "#a3b58a", "#6f8a5e"];
  const count = Math.max(1, placements.length);
  for (let i = 0; i < count; i += 1) {
    const [x, z, scale] = placements[i] ?? [-20, 12, 1];
    dummy.position.set(x, WATER_Y - 0.01, z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, colour.set(shades[i % shades.length]));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

function buildFixtures(low: boolean) {
  const stone: GeometryPart[] = [];
  const wood: GeometryPart[] = [];
  const cloth: GeometryPart[] = [];
  const trim: GeometryPart[] = [];

  // Fences: posts with finials and two rails per run.
  for (const [x1, z1, x2, z2] of FENCES) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz) || 1;
    const posts = Math.max(2, Math.round(length / 0.9) + 1);
    for (let i = 0; i < posts; i += 1) {
      const t = posts === 1 ? 0 : i / (posts - 1);
      const x = x1 + dx * t;
      const z = z1 + dz * t;
      pushBox(wood, 0.08, 0.62, 0.08, x, GROUND + 0.31, z);
      pushSphere(wood, 0.06, x, GROUND + 0.66, z);
    }
    const angle = Math.atan2(-dz, dx);
    for (const height of [0.27, 0.48]) {
      pushBox(
        wood,
        length - 0.1,
        0.055,
        0.05,
        x1 + dx / 2,
        GROUND + height,
        z1 + dz / 2,
        0,
        angle,
      );
    }
  }

  // Benches.
  for (const bench of BENCHES) {
    const local: GeometryPart[] = [];
    pushBox(local, 1.6, 0.08, 0.44, 0, 0.43, 0);
    pushBox(local, 1.6, 0.42, 0.07, 0, 0.68, -0.21, -0.16);
    pushBox(local, 0.08, 0.46, 0.42, -0.7, 0.23, 0);
    pushBox(local, 0.08, 0.46, 0.42, 0.7, 0.23, 0);
    pushBox(local, 0.07, 0.06, 0.5, -0.78, 0.52, 0);
    pushBox(local, 0.07, 0.06, 0.5, 0.78, 0.52, 0);
    const parent = transform(bench.x, GROUND, bench.z, 0, bench.rot);
    bake(wood, local, parent);
  }

  // Stone well with a timber frame, roof and bucket.
  pushCylinder(stone, 0.82, 0.86, 0.55, 12, WELL.x, GROUND + 0.275, WELL.z);
  pushTorus(stone, 0.8, 0.07, WELL.x, GROUND + 0.6, WELL.z, Math.PI / 2);
  const wellLocal: GeometryPart[] = [];
  pushBox(wellLocal, 0.08, 1.4, 0.08, -0.55, 0.7, 0);
  pushBox(wellLocal, 0.08, 1.4, 0.08, 0.55, 0.7, 0);
  pushBox(wellLocal, 1.22, 0.08, 0.08, 0, 1.42, 0);
  pushBox(wellLocal, 1.5, 0.05, 0.62, 0, 1.64, -0.26, -0.6);
  pushBox(wellLocal, 1.5, 0.05, 0.62, 0, 1.64, 0.26, 0.6);
  pushCylinder(wellLocal, 0.13, 0.11, 0.2, 8, 0.12, 0.95, 0);
  pushBox(wellLocal, 0.015, 0.5, 0.015, 0.12, 1.28, 0);
  bake(wood, wellLocal, transform(WELL.x, GROUND, WELL.z));

  // Stone footbridge where the lane crosses the stream.
  const bridgeLocal: GeometryPart[] = [];
  pushBox(bridgeLocal, 3.2, 0.12, 3.7, 0, 0.1, 0);
  pushBox(bridgeLocal, 3.2, 0.18, 0.22, 0, 0.02, 1.72);
  pushBox(bridgeLocal, 3.2, 0.18, 0.22, 0, 0.02, -1.72);
  pushBox(bridgeLocal, 0.16, 0.42, 3.7, -1.52, 0.32, 0);
  pushBox(bridgeLocal, 0.16, 0.42, 3.7, 1.52, 0.32, 0);
  for (const x of [-1.52, 1.52]) {
    for (const z of [-1.75, 1.75]) {
      pushBox(bridgeLocal, 0.24, 0.62, 0.24, x, 0.34, z);
    }
  }
  bake(
    stone,
    bridgeLocal,
    transform(BRIDGE.x, GROUND, BRIDGE.z, 0, BRIDGE.rot),
  );

  // Market cart with wheels, shafts, crates and a striped awning.
  const cartWood: GeometryPart[] = [];
  pushBox(cartWood, 1.75, 0.5, 1.15, 0, 0.8, 0);
  pushBox(cartWood, 1.85, 0.08, 1.25, 0, 1.02, 0);
  for (const x of [-0.9, 0.9]) {
    pushCylinder(cartWood, 0.44, 0.44, 0.1, 10, x, 0.46, 0.08, 0, 0, Math.PI / 2);
    pushBox(cartWood, 0.06, 0.82, 0.06, x, 0.46, 0.08);
    pushBox(cartWood, 0.06, 0.06, 0.82, x, 0.46, 0.08);
  }
  pushBox(cartWood, 0.06, 0.06, 1.4, -0.45, 0.62, 1.15);
  pushBox(cartWood, 0.06, 0.06, 1.4, 0.45, 0.62, 1.15);
  for (const x of [-0.74, 0.74]) {
    for (const z of [-0.44, 0.44]) {
      pushBox(cartWood, 0.06, 1.5, 0.06, x, 1.7, z);
    }
  }
  pushBox(cartWood, 0.36, 0.3, 0.36, -0.4, 1.21, -0.15);
  pushBox(cartWood, 0.3, 0.26, 0.3, 0.05, 1.19, -0.08);
  const cartParent = transform(CART.x, GROUND, CART.z, 0, CART.rot);
  bake(wood, cartWood, cartParent);

  const cartCloth: GeometryPart[] = [];
  pushBox(cartCloth, 1.9, 0.05, 0.82, 0, 2.36, -0.28, -0.55);
  pushBox(cartCloth, 1.9, 0.05, 0.82, 0, 2.36, 0.28, 0.55);
  bake(cloth, cartCloth, cartParent);

  const cartTrim: GeometryPart[] = [];
  pushBox(cartTrim, 1.9, 0.16, 0.06, 0, 2.16, 0.73);
  pushBox(cartTrim, 0.16, 0.16, 0.06, -0.87, 2.16, 0.73);
  pushBox(cartTrim, 0.16, 0.16, 0.06, 0.87, 2.16, 0.73);
  bake(trim, cartTrim, cartParent);

  const materials = {
    stone: new THREE.MeshStandardMaterial({
      color: "#a89a86",
      roughness: 0.95,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: "#5d4130",
      roughness: 0.92,
    }),
    cloth: new THREE.MeshStandardMaterial({
      color: "#efe0c4",
      roughness: 0.86,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: "#d59aa9",
      roughness: 0.84,
    }),
  };

  return {
    stone: mergeParts(stone),
    wood: mergeParts(wood),
    cloth: mergeParts(cloth),
    trim: mergeParts(trim),
    materials,
    bank: buildBankStones(low),
    reeds: buildReeds(low),
  };
}

/** The stream ribbon and pond in one geometry, plus the well surface. */
function buildWaterGeometry(): THREE.BufferGeometry {
  const ribbon = new THREE.BufferGeometry();
  const points = STREAM;
  const half = STREAM_WIDTH / 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let travelled = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x, z] = points[i];
    if (i > 0) {
      travelled += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    }
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length;
    const nz = dx / length;
    positions.push(x + nx * half, 0, z + nz * half);
    positions.push(x - nx * half, 0, z - nz * half);
    uvs.push(0, travelled / STREAM_WIDTH);
    uvs.push(1, travelled / STREAM_WIDTH);
    if (i < points.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  ribbon.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  ribbon.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  ribbon.setIndex(indices);
  ribbon.computeVertexNormals();

  const pond = new THREE.CircleGeometry(POND.radius, 22);
  const pondMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  pondMatrix.setPosition(POND.x, 0, POND.z);
  const well = new THREE.CircleGeometry(0.68, 18);
  const wellMatrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  wellMatrix.setPosition(WELL.x, GROUND + 0.58 - WATER_Y, WELL.z);

  return mergeParts([
    { geometry: ribbon },
    { geometry: pond, matrix: pondMatrix },
    { geometry: well, matrix: wellMatrix },
  ]);
}

type Props = {
  progressRef: ProgressRef;
  lowQuality?: boolean;
};

export default function Props({ progressRef, lowQuality = false }: Props) {
  const group = useRef<THREE.Group>(null);
  const trees = useMemo(() => buildTrees(), []);
  const lanterns = useMemo(() => buildLanterns(), []);
  const grass = useMemo(() => buildGrass(lowQuality), [lowQuality]);
  const flowers = useMemo(
    () => (lowQuality ? null : buildFlowers()),
    [lowQuality],
  );
  const fixtures = useMemo(() => buildFixtures(lowQuality), [lowQuality]);
  const waterGeometry = useMemo(() => buildWaterGeometry(), []);
  const waterMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#9fc4bd",
        roughness: 0.18,
        metalness: 0.12,
        emissive: new THREE.Color("#3b5b56"),
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 0.9,
      }),
    [],
  );

  useFrame(() => {
    const p = progressRef.current;
    const rise = Math.max(0.0001, villageRiseAt(p));
    if (group.current) {
      group.current.scale.y = rise;
      group.current.visible = rise > 0.002;
    }
  });

  return (
    <group ref={group} visible={false}>
      <primitive object={trees.trunks} />
      <primitive object={trees.canopies} />
      <primitive object={lanterns.posts} />
      <primitive object={lanterns.glass} />
      <primitive object={lanterns.caps} />
      <primitive object={grass} />
      {flowers && (
        <>
          <primitive object={flowers.stems} />
          <primitive object={flowers.heads} />
        </>
      )}

      {/* Stream, pond and the well surface share one blue-green material. */}
      <mesh
        geometry={waterGeometry}
        material={waterMaterial}
        position={[0, WATER_Y, 0]}
        renderOrder={2}
      />
      <primitive object={fixtures.bank} />
      <primitive object={fixtures.reeds} />

      {/* Fences, benches, well frame, cart and bridge. */}
      <mesh
        geometry={fixtures.stone}
        material={fixtures.materials.stone}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={fixtures.wood}
        material={fixtures.materials.wood}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={fixtures.cloth}
        material={fixtures.materials.cloth}
        castShadow
      />
      <mesh
        geometry={fixtures.trim}
        material={fixtures.materials.trim}
        castShadow
      />
    </group>
  );
}
