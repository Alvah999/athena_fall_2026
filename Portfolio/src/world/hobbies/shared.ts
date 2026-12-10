/**
 * Shared, memoized materials, geometry and small builders for the hobby
 * garden. Everything is procedural; textures come from the existing shared
 * cache so repeated mounts never repaint a bitmap.
 *
 * Coordinates are village-local (ground at y≈0). The garden sits between the
 * west page edge, the studio cottage to the north and the stream to the south.
 */

import * as THREE from "three";
import { PALETTE } from "@/world/config";
import {
  clothTexture,
  cobbleTexture,
  knitTexture,
  leatherTexture,
  plasterTexture,
  roofTexture,
  woodTexture,
} from "@/world/assets/proceduralTextures";
import { seeded } from "@/world/lib/geometry";

/** Raised terrace the whole garden stands on, clear of the meadow. */
export const GARDEN_Y = 0.028;
/** Interior/interaction height helpers. */
export const GROUND = GARDEN_Y;

function standard(
  color: string,
  options: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.86, ...options });
}

function buildMaterials() {
  return {
    wood: standard(PALETTE.wood, { map: woodTexture(), roughness: 0.78 }),
    woodWarm: standard("#9a6b4a", { roughness: 0.8 }),
    woodPale: standard("#b98a5e", { roughness: 0.82 }),
    woodDark: standard("#4f3527", { roughness: 0.85 }),
    timber: standard("#5c3f2c", { roughness: 0.88 }),
    plaster: standard(PALETTE.plaster, {
      map: plasterTexture(),
      roughness: 0.95,
    }),
    stone: standard(PALETTE.cobble, { roughness: 0.96 }),
    stoneShade: standard(PALETTE.cobbleShade, { roughness: 0.97 }),
    stoneLight: standard("#e0d2b4", { roughness: 0.94 }),
    terrace: standard("#d7c39d", { map: cobbleTexture(), roughness: 0.94 }),
    soil: standard("#5d4635", { roughness: 0.99 }),
    grass: standard("#9fb488", { roughness: 0.97 }),
    grassDeep: standard("#7e9566", { roughness: 0.97 }),
    hedge: standard("#8fa47a", { roughness: 0.95, flatShading: true }),
    leaf: standard("#7e9a63", { roughness: 0.9, flatShading: true }),
    leafDeep: standard("#5f7d4d", { roughness: 0.92, flatShading: true }),
    leafPale: standard("#a8bd8c", { roughness: 0.9, flatShading: true }),
    rose: standard(PALETTE.rose, { roughness: 0.72 }),
    roseDeep: standard("#c76a8d", { roughness: 0.74 }),
    creamBloom: standard("#f3e6c8", { roughness: 0.72 }),
    lavenderBloom: standard("#b9a3d4", { roughness: 0.8 }),
    goldBloom: standard("#e4c273", { roughness: 0.7 }),
    foxglove: standard("#cba7d8", { roughness: 0.78 }),
    gold: standard(PALETTE.gold, { roughness: 0.4, metalness: 0.5 }),
    brass: standard("#c9a45e", { roughness: 0.32, metalness: 0.65 }),
    brassDeep: standard(PALETTE.goldDeep, { roughness: 0.45, metalness: 0.55 }),
    iron: standard("#3c3340", { roughness: 0.6, metalness: 0.4 }),
    water: new THREE.MeshStandardMaterial({
      color: "#9fc0c8",
      roughness: 0.22,
      metalness: 0.15,
      transparent: true,
      opacity: 0.82,
    }),
    waterDeep: standard("#6f8f99", { roughness: 0.5 }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: "#ffd9a0",
      emissive: "#ffb867",
      emissiveIntensity: 1.7,
      roughness: 0.35,
    }),
    glassCool: new THREE.MeshStandardMaterial({
      color: "#dfe9f2",
      emissive: "#bdd5e6",
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.55,
    }),
    page: standard(PALETTE.page, { roughness: 0.88 }),
    pageShade: standard(PALETTE.pageShade, { roughness: 0.9 }),
    ink: standard(PALETTE.ink, { roughness: 0.68 }),
    leather: standard(PALETTE.leather, {
      map: leatherTexture(),
      roughness: 0.7,
    }),
    leatherDeep: standard(PALETTE.leatherDeep, {
      map: leatherTexture(),
      roughness: 0.72,
    }),
    clothPink: standard(PALETTE.rose, {
      map: clothTexture(),
      roughness: 0.92,
    }),
    quilt: standard("#efd9c4", { map: knitTexture(), roughness: 0.95 }),
    ribbon: standard("#d77a9c", { roughness: 0.55 }),
    terracotta: standard("#c98063", { roughness: 0.9 }),
    pianoBlack: standard("#2b2330", { roughness: 0.32, metalness: 0.2 }),
    ivory: standard("#f2e8d5", { roughness: 0.42 }),
    ebony: standard("#4a3550", { roughness: 0.46 }),
    roof: standard("#c98f7c", { map: roofTexture(), roughness: 0.9 }),
    paperBlue: standard("#a9c3cf", { roughness: 0.85 }),
  };
}

export type GardenMaterials = ReturnType<typeof buildMaterials>;

let MATERIAL_CACHE: GardenMaterials | null = null;

/** One material set for the whole garden (shared by every sub-component). */
export function gardenMaterials(): GardenMaterials {
  if (!MATERIAL_CACHE) MATERIAL_CACHE = buildMaterials();
  return MATERIAL_CACHE;
}

function buildGeometry() {
  const flowerStem = new THREE.CylinderGeometry(0.008, 0.012, 0.17, 4);
  flowerStem.translate(0, 0.085, 0);
  const lavenderStem = new THREE.CylinderGeometry(0.006, 0.01, 0.3, 4);
  lavenderStem.translate(0, 0.15, 0);
  const lavenderSpike = new THREE.CapsuleGeometry(0.022, 0.09, 3, 5);
  const roseBloom = new THREE.IcosahedronGeometry(0.065, 0);
  const flowerHead = new THREE.IcosahedronGeometry(0.055, 0);
  const leafBlob = new THREE.IcosahedronGeometry(0.11, 0);
  const bulb = new THREE.SphereGeometry(0.024, 8, 6);
  const pebble = new THREE.DodecahedronGeometry(0.11, 0);
  return {
    flowerStem,
    lavenderStem,
    lavenderSpike,
    roseBloom,
    flowerHead,
    leafBlob,
    bulb,
    pebble,
  };
}

export type GardenGeometry = ReturnType<typeof buildGeometry>;

let GEOMETRY_CACHE: GardenGeometry | null = null;

export function gardenGeometry(): GardenGeometry {
  if (!GEOMETRY_CACHE) GEOMETRY_CACHE = buildGeometry();
  return GEOMETRY_CACHE;
}

export type InstanceSpec = {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  color?: string | THREE.Color;
};

/**
 * Builds a pre-populated InstancedMesh. Shadows are opt-in because a thousand
 * flower heads should never cast.
 */
export function instanceMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  specs: InstanceSpec[],
  castShadow = false,
  receiveShadow = true,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, specs.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  specs.forEach((spec, index) => {
    dummy.position.set(...spec.position);
    const rotation = spec.rotation ?? [0, 0, 0];
    dummy.rotation.set(rotation[0], rotation[1], rotation[2]);
    if (typeof spec.scale === "number") dummy.scale.setScalar(spec.scale);
    else if (spec.scale) dummy.scale.set(...spec.scale);
    else dummy.scale.setScalar(1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (spec.color !== undefined) {
      mesh.setColorAt(index, color.set(spec.color));
    }
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/** A deterministic scatter inside a rectangle, avoiding a list of discs. */
export function scatter(
  seed: number,
  count: number,
  bounds: [number, number, number, number],
  avoid: Array<[number, number, number]> = [],
): Array<[number, number]> {
  const random = seeded(seed);
  const points: Array<[number, number]> = [];
  let attempts = 0;
  while (points.length < count && attempts < count * 30) {
    attempts += 1;
    const x = bounds[0] + random() * (bounds[1] - bounds[0]);
    const z = bounds[2] + random() * (bounds[3] - bounds[2]);
    if (
      avoid.some(([ax, az, radius]) => Math.hypot(x - ax, z - az) < radius)
    ) {
      continue;
    }
    points.push([x, z]);
  }
  return points;
}

type StringLight = {
  line: THREE.Line;
  bulbs: THREE.InstancedMesh;
};

/**
 * A slack cable with evenly spaced glowing bulbs. Static geometry: the light
 * is decoration, not clock-driven motion, so it is capture-safe.
 */
export function buildStringLight(
  from: [number, number, number],
  to: [number, number, number],
  sag = 0.35,
  bulbCount = 9,
): StringLight {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...from),
    new THREE.Vector3(
      (from[0] + to[0]) / 2,
      Math.min(from[1], to[1]) - sag,
      (from[2] + to[2]) / 2,
    ),
    new THREE.Vector3(...to),
  );
  const points = curve.getPoints(28);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: "#4a3a30", transparent: true, opacity: 0.7 }),
  );
  const bulbs = instanceMesh(
    gardenGeometry().bulb,
    new THREE.MeshStandardMaterial({
      color: "#ffe4b0",
      emissive: "#ffbf70",
      emissiveIntensity: 1.8,
      roughness: 0.4,
    }),
    Array.from({ length: bulbCount }, (_, index) => {
      const t = (index + 0.5) / bulbCount;
      const point = curve.getPoint(t);
      return {
        position: [point.x, point.y - 0.035, point.z] as [number, number, number],
        scale: index % 2 === 0 ? 1 : 0.82,
      };
    }),
  );
  return { line, bulbs };
}

/** Book-spine palette shared by the garden nook and the studio shelves. */
export const BOOK_COLORS = [
  "#7b4a58",
  "#5c6b84",
  "#8a6a3c",
  "#6d4a8c",
  "#4f6b58",
  "#a35d5d",
  "#d8c3a0",
  "#8d8b9c",
  "#b98a5e",
  "#3f5b66",
] as const;

export const FLOWER_COLORS = [
  "#e8a0b9",
  "#f3e6c8",
  "#d7b7e6",
  "#e4c273",
  "#c76a8d",
] as const;
