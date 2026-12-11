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
 * Ambient wildlife for the kingdom meadow.
 *
 * Everything is procedural and deterministic. Positions are derived from a
 * fixed time when `animateAmbient` is false, so screenshot tools and the
 * reduced-motion path see a stable, composed shot instead of a random frame.
 *
 * Draw budget:
 *   birds body + wings ......... 2
 *   butterflies body + wings ... 2
 *   fireflies (points) ......... 1
 *   dog ........................ 1
 *   cat + its wall ............. 2
 *   horse body + tack .......... 2
 *   total ...................... 10
 */

const BIRD_CENTRE = { x: -9.5, z: 0.5 };
const BIRD_COUNTS: Record<Quality, number> = { high: 10, medium: 8, low: 6 };
const BUTTERFLY_COUNTS: Record<Quality, number> = {
  high: 12,
  medium: 10,
  low: 8,
};
const FIREFLY_COUNTS: Record<Quality, number> = {
  high: 30,
  medium: 26,
  low: 20,
};

/** Flower beds the butterflies drift around. Mirrors FlowerFields clusters. */
const BEDS: ReadonlyArray<readonly [number, number]> = [
  [-20.2, -1.4],
  [-2.2, 5.4],
  [-12.8, 9.6],
  [-7.0, -4.6],
  [-22.8, 1.0],
  [2.6, 9.0],
];

const HORSE = { x: -8.9, z: -6.6, rot: -2.59, scale: 0.94 };
const CAT_WALL = { x: 6.0, z: 2.0 };
const DOG_CENTRE = [-5.9, 7.3] as const;
const DOG_RX = 1.85;
const DOG_RZ = 1.55;
const GROUND = 0.02;
const FREEZE_TIME = 1.6;

/** Deterministic per-animal animation parameters. */
type BirdSpec = {
  phase: number;
  radius: number;
  height: number;
  speed: number;
  bobRate: number;
  flapRate: number;
  size: number;
};

type ButterflySpec = {
  bed: number;
  phase: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  height: number;
  flapRate: number;
  size: number;
  tint: number;
};

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

function addPart(
  parts: GeometryPart[],
  geometry: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = 1,
  sz = 1,
  rx = 0,
  ry = 0,
  rz = 0,
): void {
  parts.push({
    geometry,
    matrix: new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    ),
  });
}

/** A tiny songbird: body, head, beak and tail, all one flat-shaded draw. */
function birdGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.IcosahedronGeometry(1, 0), 0, 0, 0, 0.03, 0.028, 0.06);
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 0),
    0,
    0.012,
    0.068,
    0.022,
    0.021,
    0.022,
  );
  addPart(
    parts,
    new THREE.ConeGeometry(0.012, 0.034, 5),
    0,
    0.008,
    0.098,
    1,
    1,
    1,
    Math.PI / 2,
    0,
    0,
  );
  addPart(
    parts,
    new THREE.ConeGeometry(0.022, 0.06, 4),
    0,
    0.004,
    -0.098,
    1,
    1,
    1,
    -Math.PI / 2,
    0,
    0,
  );
  return mergeParts(parts);
}

/** A flat wing extending along +x from the body origin. */
function birdWingGeometry(): THREE.BufferGeometry {
  const wing = new THREE.CircleGeometry(0.055, 5);
  wing.rotateX(-Math.PI / 2);
  wing.scale(1.5, 1, 0.72);
  wing.translate(0.075, 0, 0);
  wing.computeVertexNormals();
  return wing;
}

/** Butterfly body: a slim abdomen with a small head. */
function butterflyBodyGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(
    parts,
    new THREE.CylinderGeometry(0.008, 0.012, 0.062, 5),
    0,
    0,
    0,
    1,
    1,
    1,
    Math.PI / 2,
    0,
    0,
  );
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 0),
    0,
    0,
    0.042,
    0.017,
    0.016,
    0.017,
  );
  return mergeParts(parts);
}

function butterflyWingGeometry(): THREE.BufferGeometry {
  const wing = new THREE.CircleGeometry(0.052, 6);
  wing.rotateX(-Math.PI / 2);
  wing.scale(1.35, 1, 0.82);
  wing.translate(0.048, 0, 0);
  wing.computeVertexNormals();
  return wing;
}

/** Trotter: a lean little dog, all in one draw. */
function dogGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.IcosahedronGeometry(1, 1), 0, 0.24, 0, 0.105, 0.1, 0.23);
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 1),
    0,
    0.305,
    0.27,
    0.078,
    0.075,
    0.085,
  );
  addPart(parts, new THREE.BoxGeometry(0.07, 0.05, 0.11), 0, 0.275, 0.37);
  addPart(
    parts,
    new THREE.ConeGeometry(0.027, 0.075, 4),
    0.05,
    0.37,
    0.25,
    1,
    1,
    1,
    0.16,
    0,
    -0.16,
  );
  addPart(
    parts,
    new THREE.ConeGeometry(0.027, 0.075, 4),
    -0.05,
    0.37,
    0.25,
    1,
    1,
    1,
    0.16,
    0,
    0.16,
  );
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        parts,
        new THREE.BoxGeometry(0.042, 0.19, 0.048),
        sx * 0.062,
        0.095,
        sz * 0.13,
      );
    }
  }
  addPart(
    parts,
    new THREE.CylinderGeometry(0.014, 0.024, 0.17, 4),
    0,
    0.315,
    -0.25,
    1,
    1,
    1,
    -0.55,
    0,
    0,
  );
  return mergeParts(parts);
}

/** Curled cat: a loaf with a tucked tail, ears and one visible paw. */
function catGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.IcosahedronGeometry(1, 1), 0, 0.115, 0, 0.17, 0.105, 0.2);
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 1),
    0.085,
    0.165,
    0.11,
    0.088,
    0.082,
    0.085,
  );
  addPart(
    parts,
    new THREE.ConeGeometry(0.03, 0.065, 4),
    0.115,
    0.255,
    0.09,
    1,
    1,
    1,
    0,
    0,
    -0.18,
  );
  addPart(
    parts,
    new THREE.ConeGeometry(0.03, 0.065, 4),
    0.05,
    0.26,
    0.1,
    1,
    1,
    1,
    0,
    0,
    0.12,
  );
  addPart(
    parts,
    new THREE.TorusGeometry(0.105, 0.024, 4, 8, Math.PI * 1.4),
    -0.02,
    0.105,
    0.02,
    1,
    1,
    1,
    Math.PI / 2,
    0,
    0.5,
  );
  addPart(parts, new THREE.BoxGeometry(0.06, 0.05, 0.09), 0.1, 0.045, 0.2, 1, 1, 1, 0, 0.2, 0);
  return mergeParts(parts);
}

/** Low stone wall the cat is curled on. */
function wallGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.BoxGeometry(0.32, 0.36, 1.4), 0, 0.18, 0);
  addPart(parts, new THREE.BoxGeometry(0.4, 0.06, 1.48), 0, 0.39, 0);
  addPart(parts, new THREE.BoxGeometry(0.4, 0.46, 0.2), 0, 0.23, -0.7);
  addPart(parts, new THREE.BoxGeometry(0.4, 0.46, 0.2), 0, 0.23, 0.7);
  return mergeParts(parts);
}

/** Bay horse, roughly 1.65 m at the ears. */
function horseBodyGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.IcosahedronGeometry(1, 1), 0, 1.02, 0, 0.32, 0.36, 0.6);
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 1),
    0,
    1.06,
    0.42,
    0.3,
    0.33,
    0.3,
  );
  addPart(
    parts,
    new THREE.IcosahedronGeometry(1, 1),
    0,
    1.03,
    -0.43,
    0.3,
    0.32,
    0.31,
  );
  addPart(
    parts,
    new THREE.BoxGeometry(0.26, 0.58, 0.28),
    0,
    1.34,
    0.5,
    1,
    1,
    1,
    0.5,
    0,
    0,
  );
  addPart(
    parts,
    new THREE.BoxGeometry(0.2, 0.24, 0.44),
    0,
    1.53,
    0.82,
    1,
    1,
    1,
    0.22,
    0,
    0,
  );
  addPart(
    parts,
    new THREE.BoxGeometry(0.15, 0.14, 0.2),
    0,
    1.44,
    1.02,
  );
  for (const sx of [-1, 1]) {
    addPart(
      parts,
      new THREE.ConeGeometry(0.04, 0.12, 4),
      sx * 0.07,
      1.7,
      0.68,
      1,
      1,
      1,
      0.08,
      0,
      sx * 0.08,
    );
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(
        parts,
        new THREE.BoxGeometry(0.11, 0.86, 0.13),
        sx * 0.2,
        0.43,
        sz * 0.38,
      );
    }
  }
  addPart(
    parts,
    new THREE.ConeGeometry(0.06, 0.52, 5),
    0,
    1.08,
    -0.72,
    1,
    1,
    1,
    -0.34,
    0,
    0,
  );
  return mergeParts(parts);
}

/** Saddle, blanket, bridle and mane in a single plum draw. */
function horseTackGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  addPart(parts, new THREE.BoxGeometry(0.68, 0.06, 0.5), 0, 1.3, 0);
  addPart(parts, new THREE.BoxGeometry(0.4, 0.14, 0.34), 0, 1.37, -0.02);
  addPart(parts, new THREE.BoxGeometry(0.1, 0.08, 0.12), 0, 1.44, 0.12);
  for (const sx of [-1, 1]) {
    addPart(
      parts,
      new THREE.BoxGeometry(0.03, 0.3, 0.03),
      sx * 0.34,
      1.17,
      0,
    );
    addPart(
      parts,
      new THREE.BoxGeometry(0.09, 0.06, 0.1),
      sx * 0.35,
      1.0,
      0,
    );
    // Rein from the bit back toward the saddle.
    addPart(
      parts,
      new THREE.BoxGeometry(0.018, 0.018, 0.52),
      sx * 0.12,
      1.45,
      0.72,
      1,
      1,
      1,
      0.16,
      0,
      0,
    );
  }
  addPart(parts, new THREE.BoxGeometry(0.24, 0.05, 0.07), 0, 1.58, 0.98);
  addPart(parts, new THREE.BoxGeometry(0.07, 0.22, 0.06), 0, 1.61, 0.56, 1, 1, 1, 0.5, 0, 0);
  addPart(parts, new THREE.BoxGeometry(0.07, 0.2, 0.06), 0, 1.54, 0.44, 1, 1, 1, 0.5, 0, 0);
  return mergeParts(parts);
}

/* ------------------------------------------------------------------ */
/* Firefly glow texture                                                */
/* ------------------------------------------------------------------ */

function fireflyTexture(): THREE.DataTexture {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const distance = Math.min(1, Math.sqrt(nx * nx + ny * ny));
      const alpha = Math.pow(1 - distance, 2.1);
      const index = (y * size + x) * 4;
      data[index] = 255;
      data[index + 1] = 238;
      data[index + 2] = 186;
      data[index + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------------ */
/* Build                                                               */
/* ------------------------------------------------------------------ */

type WildlifeWorld = {
  root: THREE.Group;
  birdBodies: THREE.InstancedMesh;
  birdWings: THREE.InstancedMesh;
  butterflyBodies: THREE.InstancedMesh;
  butterflyWings: THREE.InstancedMesh;
  fireflies: THREE.Points;
  fireflyMaterial: THREE.PointsMaterial;
  dog: THREE.Mesh;
  cat: THREE.Mesh;
  wall: THREE.Mesh;
  horse: THREE.Group;
  birds: BirdSpec[];
  butterflies: ButterflySpec[];
  bodyMaterials: THREE.MeshStandardMaterial[];
  wingMaterials: THREE.MeshStandardMaterial[];
  instanced: THREE.InstancedMesh[];
  geometries: THREE.BufferGeometry[];
  textures: THREE.Texture[];
  dummy: THREE.Object3D;
  wingRight: THREE.Matrix4;
  wingLeft: THREE.Matrix4;
  wingMatrix: THREE.Matrix4;
  flip: THREE.Matrix4;
  dispose: () => void;
};

function buildWorld(quality: Quality): WildlifeWorld {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const textures: THREE.Texture[] = [];
  const bodyMaterials: THREE.MeshStandardMaterial[] = [];
  const wingMaterials: THREE.MeshStandardMaterial[] = [];
  const instanced: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();

  const birdCount = BIRD_COUNTS[quality];
  const butterflyCount = BUTTERFLY_COUNTS[quality];
  const fireflyCount = FIREFLY_COUNTS[quality];

  /* Birds ------------------------------------------------------------ */

  const birdBodyMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const birdWingMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  bodyMaterials.push(birdBodyMaterial);
  wingMaterials.push(birdWingMaterial);

  const birdBodyGeo = birdGeometry();
  const birdWingGeo = birdWingGeometry();
  geometries.push(birdBodyGeo, birdWingGeo);

  const birdBodies = new THREE.InstancedMesh(
    birdBodyGeo,
    birdBodyMaterial,
    birdCount,
  );
  const birdWings = new THREE.InstancedMesh(
    birdWingGeo,
    birdWingMaterial,
    birdCount * 2,
  );
  birdBodies.frustumCulled = false;
  birdWings.frustumCulled = false;
  birdBodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  birdWings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const birdRandom = seeded(6043);
  const birdTints = ["#575268", "#635d7a", "#4c4760", "#6d6685"];
  const birds: BirdSpec[] = [];
  for (let i = 0; i < birdCount; i += 1) {
    birds.push({
      phase: birdRandom() * Math.PI * 2,
      radius: 5 + birdRandom() * 6.5,
      height: 4.4 + birdRandom() * 3.2,
      speed: (0.12 + birdRandom() * 0.16) * (birdRandom() > 0.5 ? 1 : -1),
      bobRate: 1.1 + birdRandom() * 0.9,
      flapRate: 7 + birdRandom() * 4,
      size: 0.52 + birdRandom() * 0.2,
    });
    birdBodies.setColorAt(i, colour.set(birdTints[i % birdTints.length]));
    birdWings.setColorAt(i * 2, colour.set(birdTints[i % birdTints.length]));
    birdWings.setColorAt(
      i * 2 + 1,
      colour.set(birdTints[i % birdTints.length]),
    );
  }
  birdBodies.instanceMatrix.needsUpdate = true;
  birdWings.instanceMatrix.needsUpdate = true;
  if (birdBodies.instanceColor) birdBodies.instanceColor.needsUpdate = true;
  if (birdWings.instanceColor) birdWings.instanceColor.needsUpdate = true;

  root.add(birdBodies, birdWings);
  instanced.push(birdBodies, birdWings);

  /* Butterflies ------------------------------------------------------ */

  const butterflyBodyMaterial = new THREE.MeshStandardMaterial({
    color: "#4f3f52",
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const butterflyWingMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.86,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  bodyMaterials.push(butterflyBodyMaterial);
  wingMaterials.push(butterflyWingMaterial);

  const butterflyBodyGeo = butterflyBodyGeometry();
  const butterflyWingGeo = butterflyWingGeometry();
  geometries.push(butterflyBodyGeo, butterflyWingGeo);

  const butterflyBodies = new THREE.InstancedMesh(
    butterflyBodyGeo,
    butterflyBodyMaterial,
    butterflyCount,
  );
  const butterflyWings = new THREE.InstancedMesh(
    butterflyWingGeo,
    butterflyWingMaterial,
    butterflyCount * 2,
  );
  butterflyBodies.frustumCulled = false;
  butterflyWings.frustumCulled = false;
  butterflyBodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  butterflyWings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const butterflyRandom = seeded(8123);
  const butterflyTints = [
    "#f3b8cf",
    "#f7ead1",
    "#d9c0ee",
    "#f6d9a8",
    "#e7b1e0",
    "#f2c6b4",
  ];
  const butterflies: ButterflySpec[] = [];
  for (let i = 0; i < butterflyCount; i += 1) {
    const tint = i % butterflyTints.length;
    butterflies.push({
      bed: i % BEDS.length,
      phase: butterflyRandom() * Math.PI * 2,
      speed: 0.24 + butterflyRandom() * 0.4,
      radiusX: 0.55 + butterflyRandom() * 1.0,
      radiusZ: 0.45 + butterflyRandom() * 0.9,
      height: 0.42 + butterflyRandom() * 0.62,
      flapRate: 9 + butterflyRandom() * 5,
      size: 0.85 + butterflyRandom() * 0.35,
      tint,
    });
    butterflyWings.setColorAt(i * 2, colour.set(butterflyTints[tint]));
    butterflyWings.setColorAt(i * 2 + 1, colour.set(butterflyTints[tint]));
  }
  butterflyBodies.instanceMatrix.needsUpdate = true;
  butterflyWings.instanceMatrix.needsUpdate = true;
  if (butterflyBodies.instanceColor)
    butterflyBodies.instanceColor.needsUpdate = true;
  if (butterflyWings.instanceColor)
    butterflyWings.instanceColor.needsUpdate = true;

  root.add(butterflyBodies, butterflyWings);
  instanced.push(butterflyBodies, butterflyWings);

  /* Fireflies -------------------------------------------------------- */

  const fireflyMap = fireflyTexture();
  textures.push(fireflyMap);
  const fireflyMaterial = new THREE.PointsMaterial({
    color: "#ffeab2",
    map: fireflyMap,
    size: 0.2,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const fireflyRandom = seeded(3907);
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i += 1) {
    fireflyPositions[i * 3] = -26 + fireflyRandom() * 32;
    fireflyPositions[i * 3 + 1] = 0.5 + fireflyRandom() * 1.25;
    fireflyPositions[i * 3 + 2] = -11 + fireflyRandom() * 23;
  }
  const fireflyGeometry = new THREE.BufferGeometry();
  fireflyGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(fireflyPositions, 3),
  );
  fireflyGeometry.computeBoundingSphere();
  geometries.push(fireflyGeometry);
  const fireflies = new THREE.Points(fireflyGeometry, fireflyMaterial);
  fireflies.frustumCulled = false;
  fireflies.visible = false;
  root.add(fireflies);

  /* Dog -------------------------------------------------------------- */

  const dogMaterial = new THREE.MeshStandardMaterial({
    color: "#b98a63",
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  bodyMaterials.push(dogMaterial);
  const dogGeo = dogGeometry();
  geometries.push(dogGeo);
  const dog = new THREE.Mesh(dogGeo, dogMaterial);
  dog.scale.setScalar(0.8);
  dog.position.set(DOG_CENTRE[0] + DOG_RX, GROUND, DOG_CENTRE[1]);
  root.add(dog);

  /* Cat and its wall ------------------------------------------------- */

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: "#c9bca9",
    roughness: 0.96,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const catMaterial = new THREE.MeshStandardMaterial({
    color: "#c4885e",
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  bodyMaterials.push(wallMaterial, catMaterial);

  const wallGeo = wallGeometry();
  const catGeo = catGeometry();
  geometries.push(wallGeo, catGeo);
  const wall = new THREE.Mesh(wallGeo, wallMaterial);
  const cat = new THREE.Mesh(catGeo, catMaterial);
  cat.position.set(0.03, 0.43, 0.05);
  cat.rotation.y = -0.35;
  const catGroup = new THREE.Group();
  catGroup.position.set(CAT_WALL.x, GROUND, CAT_WALL.z);
  catGroup.rotation.y = 0.04;
  catGroup.add(wall, cat);
  root.add(catGroup);

  /* Horse ------------------------------------------------------------ */

  const horseMaterial = new THREE.MeshStandardMaterial({
    color: "#a88963",
    roughness: 0.93,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  const tackMaterial = new THREE.MeshStandardMaterial({
    color: "#5b4a78",
    roughness: 0.88,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
  });
  bodyMaterials.push(horseMaterial, tackMaterial);

  const horseGeo = horseBodyGeometry();
  const tackGeo = horseTackGeometry();
  geometries.push(horseGeo, tackGeo);
  const horse = new THREE.Group();
  horse.position.set(HORSE.x, GROUND, HORSE.z);
  horse.rotation.y = HORSE.rot;
  horse.scale.setScalar(HORSE.scale);
  horse.add(
    new THREE.Mesh(horseGeo, horseMaterial),
    new THREE.Mesh(tackGeo, tackMaterial),
  );
  root.add(horse);

  const dispose = () => {
    bodyMaterials.forEach((material) => material.dispose());
    wingMaterials.forEach((material) => material.dispose());
    fireflyMaterial.dispose();
    textures.forEach((texture) => texture.dispose());
    geometries.forEach((geometry) => geometry.dispose());
    instanced.forEach((mesh) => mesh.dispose());
  };

  return {
    root,
    birdBodies,
    birdWings,
    butterflyBodies,
    butterflyWings,
    fireflies,
    fireflyMaterial,
    dog,
    cat,
    wall,
    horse,
    birds,
    butterflies,
    bodyMaterials,
    wingMaterials,
    instanced,
    geometries,
    textures,
    dummy,
    wingRight: new THREE.Matrix4(),
    wingLeft: new THREE.Matrix4(),
    wingMatrix: new THREE.Matrix4(),
    flip: new THREE.Matrix4().makeRotationY(Math.PI),
    dispose,
  };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type Props = {
  progressRef: ProgressRef;
  quality: Quality;
  animateAmbient?: boolean;
};

export default function Wildlife({
  progressRef,
  quality,
  animateAmbient = true,
}: Props) {
  const world = useMemo(() => buildWorld(quality), [quality]);

  useEffect(() => () => world.dispose(), [world]);

  useFrame((state) => {
    const p = progressRef.current;
    const presence = smoothstep(0.2, 0.28, p);
    const fireflyPresence = smoothstep(0.86, 0.93, p);
    const visible = presence > 0.003 || fireflyPresence > 0.003;
    world.root.visible = visible;
    if (!visible) return;

    const time = animateAmbient ? state.clock.elapsedTime : FREEZE_TIME;

    if (presence > 0.003) {
      const depth = presence > 0.995;
      for (let i = 0; i < world.bodyMaterials.length; i += 1) {
        const material = world.bodyMaterials[i];
        material.opacity = presence;
        material.depthWrite = depth;
      }
      for (let i = 0; i < world.wingMaterials.length; i += 1) {
        const material = world.wingMaterials[i];
        material.opacity = presence;
        material.depthWrite = false;
      }

      const dummy = world.dummy;

      // Birds: broad seeded circles with a flapping body and paired wings.
      for (let i = 0; i < world.birds.length; i += 1) {
        const spec = world.birds[i];
        const angle = spec.phase + time * spec.speed;
        const x = BIRD_CENTRE.x + Math.cos(angle) * spec.radius;
        const z = BIRD_CENTRE.z + Math.sin(angle) * spec.radius;
        const y =
          spec.height + Math.sin(time * spec.bobRate + spec.phase) * 0.35;
        dummy.position.set(x, y, z);
        dummy.rotation.set(
          0,
          Math.atan2(-Math.sin(angle), Math.cos(angle)),
          Math.sin(time * 1.7 + spec.phase) * 0.16,
        );
        dummy.scale.setScalar(spec.size);
        dummy.updateMatrix();
        world.birdBodies.setMatrixAt(i, dummy.matrix);

        const flap = Math.sin(time * spec.flapRate + spec.phase) * 0.95;
        world.wingRight.makeRotationZ(flap);
        world.wingLeft.multiplyMatrices(world.flip, world.wingRight);
        world.wingMatrix.multiplyMatrices(dummy.matrix, world.wingRight);
        world.birdWings.setMatrixAt(i * 2, world.wingMatrix);
        world.wingMatrix.multiplyMatrices(dummy.matrix, world.wingLeft);
        world.birdWings.setMatrixAt(i * 2 + 1, world.wingMatrix);
      }
      world.birdBodies.instanceMatrix.needsUpdate = true;
      world.birdWings.instanceMatrix.needsUpdate = true;

      // Butterflies: a lazy orbit over a flower bed, fast wingbeats.
      for (let i = 0; i < world.butterflies.length; i += 1) {
        const spec = world.butterflies[i];
        const bed = BEDS[spec.bed];
        const angle = spec.phase + time * spec.speed;
        const drift = time * 0.6 + spec.phase;
        const x =
          bed[0] +
          Math.cos(angle) * spec.radiusX +
          Math.sin(drift) * 0.25;
        const z =
          bed[1] +
          Math.sin(angle) * spec.radiusZ +
          Math.cos(time * 0.47 + spec.phase) * 0.22;
        const y =
          spec.height + Math.sin(time * 1.25 + spec.phase) * 0.18;
        const vx =
          -Math.sin(angle) * spec.radiusX * spec.speed +
          Math.cos(drift) * 0.25 * 0.6;
        const vz =
          Math.cos(angle) * spec.radiusZ * spec.speed -
          Math.sin(time * 0.47 + spec.phase) * 0.22 * 0.47;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, Math.atan2(vx, vz), 0);
        dummy.scale.setScalar(spec.size);
        dummy.updateMatrix();
        world.butterflyBodies.setMatrixAt(i, dummy.matrix);

        const flap = Math.sin(time * spec.flapRate + spec.phase) * 1.05;
        world.wingRight.makeRotationZ(flap);
        world.wingLeft.multiplyMatrices(world.flip, world.wingRight);
        world.wingMatrix.multiplyMatrices(dummy.matrix, world.wingRight);
        world.butterflyWings.setMatrixAt(i * 2, world.wingMatrix);
        world.wingMatrix.multiplyMatrices(dummy.matrix, world.wingLeft);
        world.butterflyWings.setMatrixAt(i * 2 + 1, world.wingMatrix);
      }
      world.butterflyBodies.instanceMatrix.needsUpdate = true;
      world.butterflyWings.instanceMatrix.needsUpdate = true;

      // Dog: a short, unhurried loop around the plaza.
      const dogAngle = time * 0.75;
      const dogX = DOG_CENTRE[0] + Math.cos(dogAngle) * DOG_RX;
      const dogZ = DOG_CENTRE[1] + Math.sin(dogAngle) * DOG_RZ;
      const bob = Math.abs(Math.sin(time * 5.4)) * 0.035;
      world.dog.position.set(dogX, GROUND + bob, dogZ);
      world.dog.rotation.set(
        0,
        Math.atan2(
          -Math.sin(dogAngle) * DOG_RX,
          Math.cos(dogAngle) * DOG_RZ,
        ),
        Math.sin(time * 5.4) * 0.05,
      );

      // The cat and horse are deliberately still; a sleeping cat and a tied
      // horse read better than a canned idle loop.
    }

    // Fireflies are their own night gate, independent of the daylight fade.
    const fireflyOn = fireflyPresence > 0.003;
    world.fireflies.visible = fireflyOn;
    if (fireflyOn) {
      world.fireflyMaterial.opacity =
        fireflyPresence * (0.62 + Math.sin(time * 2.1) * 0.18);
      // The points are spread in village-local space, so translating the whole
      // cloud is safe; rotating it here would swing it about the origin.
      world.fireflies.position.set(
        Math.sin(time * 0.21) * 0.06,
        Math.sin(time * 0.4) * 0.05,
        Math.cos(time * 0.17) * 0.06,
      );
    }
  });

  return <primitive object={world.root} />;
}
