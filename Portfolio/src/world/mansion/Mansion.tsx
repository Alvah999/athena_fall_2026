"use client";

/**
 * THE MANSION — the hobby room and study chapter of KHUSLEN'S KINGDOM.
 *
 * Mount inside the existing village group at `[0, BOOK.villageY, 0]`; every
 * coordinate here is village-local with ground at y = 0. One persistent canvas:
 * React never re-renders on scroll. Presence, window light and interior
 * practicals are driven from `progressRef.current` inside a single `useFrame`.
 *
 * Layout interpretation (the brief's façade wording is internally ambiguous):
 * the camera flies in from the east (+x), crossing the east wall around z≈15,
 * while Mini KHUSLEN approaches the front door from the south and enters at
 * [-27.4, 10.4]. The architecture therefore has:
 *   - a grand south façade at z≈9 with an open arch centred on x≈-28 (the
 *     character's front door),
 *   - a large open east cutaway (x≈-20.5, z≈11..20) so the flying camera never
 *     clips a wall or roof; the "right wing" is deliberately sectioned open,
 *   - a full steep purple-slate roof over the north wing only (z≥15.6). The
 *     south half is open to the sky, both as the cutaway and to keep the
 *     p .71-.785 sightlines clear. No ceiling and no truss below y≈3.35.
 *
 * Static geometry is batched by material into 18 merged meshes, plus four
 * instanced meshes and the two-screen monitor. Estimated total: 25 draw calls.
 */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PALETTE, type QualityTier } from "@/world/config";
import { smoothstep } from "@/lib/motion";
import {
  gableInfillGeometry,
  mergeParts,
  seeded,
  type GeometryPart,
} from "@/world/lib/geometry";
import {
  clothTexture,
  cobbleTexture,
  leatherTexture,
  plasterTexture,
  roofTexture,
  signTexture,
  woodTexture,
} from "@/world/assets/proceduralTextures";
import {
  BOOK_COLORS,
  instanceMesh,
  type InstanceSpec,
} from "@/world/hobbies/shared";
import type { ProgressRef } from "@/types/journey";
import ComputerDesktop from "./ComputerDesktop";

type Rot = [number, number, number];

type BatchKey =
  | "plaster"
  | "timber"
  | "floor"
  | "stone"
  | "roof"
  | "woodWarm"
  | "woodDark"
  | "fabricRose"
  | "fabricCream"
  | "leather"
  | "brass"
  | "iron"
  | "piano"
  | "mirror"
  | "paper"
  | "fur"
  | "glassWarm"
  | "sconceGlow";

type Part = { geometry: THREE.BufferGeometry; matrix?: THREE.Matrix4 };

/** Material batcher-local to this file so we own the animated materials. */
function createBatcher() {
  const buckets = new Map<BatchKey, Part[]>();
  const euler = new THREE.Euler();

  const add = (
    key: BatchKey,
    geometry: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rot?: Rot,
  ) => {
    const matrix = rot
      ? new THREE.Matrix4().makeRotationFromEuler(
          euler.set(rot[0], rot[1], rot[2], "YXZ"),
        )
      : new THREE.Matrix4();
    matrix.setPosition(x, y, z);
    const list = buckets.get(key);
    if (list) list.push({ geometry, matrix });
    else buckets.set(key, [{ geometry, matrix }]);
  };

  const box = (
    key: BatchKey,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
  ) => add(key, new THREE.BoxGeometry(w, h, d), x, y, z, rot);

  const cylinder = (
    key: BatchKey,
    radiusTop: number,
    radiusBottom: number,
    height: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
  ) =>
    add(
      key,
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 14),
      x,
      y,
      z,
      rot,
    );

  const sphere = (
    key: BatchKey,
    radius: number,
    x: number,
    y: number,
    z: number,
    widthSegments = 12,
    heightSegments = 8,
  ) =>
    add(
      key,
      new THREE.SphereGeometry(radius, widthSegments, heightSegments),
      x,
      y,
      z,
    );

  const torus = (
    key: BatchKey,
    radius: number,
    tube: number,
    x: number,
    y: number,
    z: number,
    rot?: Rot,
    arc = Math.PI * 2,
  ) =>
    add(
      key,
      new THREE.TorusGeometry(radius, tube, 6, 18, arc),
      x,
      y,
      z,
      rot,
    );

  const finish = (): Map<BatchKey, THREE.BufferGeometry> => {
    const built = new Map<BatchKey, THREE.BufferGeometry>();
    buckets.forEach((parts, key) => {
      if (parts.length > 0) built.set(key, mergeParts(parts));
    });
    return built;
  };

  return { add, box, cylinder, sphere, torus, finish };
}

/**
 * A rectangular wall with a round-headed opening, extruded through `depth`.
 * Used for the front arch (south) and the rear terrace arch (north).
 */
function archedWallGeometry(
  width: number,
  height: number,
  depth: number,
  openingWidth: number,
  springHeight: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const radius = openingWidth / 2;
  const hole = new THREE.Path();
  hole.moveTo(-radius, 0);
  hole.lineTo(-radius, springHeight);
  hole.absarc(0, springHeight, radius, Math.PI, 0, true);
  hole.lineTo(radius, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function buildMaterials(): Record<BatchKey, THREE.MeshStandardMaterial> {
  const standard = (
    color: string,
    options: THREE.MeshStandardMaterialParameters = {},
  ) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.86, ...options });

  return {
    plaster: standard(PALETTE.plaster, {
      map: plasterTexture(),
      roughness: 0.95,
      side: THREE.DoubleSide,
    }),
    timber: standard("#5c3f2c", { roughness: 0.88 }),
    floor: standard(PALETTE.wood, {
      map: woodTexture(),
      roughness: 0.76,
    }),
    stone: standard(PALETTE.cobbleShade, {
      map: cobbleTexture(),
      roughness: 0.96,
    }),
    roof: standard("#7a6494", {
      map: roofTexture(),
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
    woodWarm: standard("#9a6b4a", { roughness: 0.8 }),
    woodDark: standard("#4f3527", { roughness: 0.85 }),
    fabricRose: standard(PALETTE.rose, {
      map: clothTexture(),
      roughness: 0.93,
    }),
    fabricCream: standard("#efe2cc", {
      map: clothTexture(),
      roughness: 0.92,
    }),
    leather: standard(PALETTE.leatherDeep, {
      map: leatherTexture(),
      roughness: 0.72,
    }),
    brass: standard("#c9a45e", { roughness: 0.32, metalness: 0.65 }),
    iron: standard("#3c3340", { roughness: 0.6, metalness: 0.4 }),
    piano: standard("#2b2330", { roughness: 0.3, metalness: 0.2 }),
    mirror: standard("#b9c8d8", {
      roughness: 0.14,
      metalness: 0.8,
      emissive: "#5e5478",
      emissiveIntensity: 0.25,
    }),
    paper: standard(PALETTE.page, { roughness: 0.86 }),
    fur: standard("#e0c5a4", { roughness: 0.95 }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: "#ffd9a0",
      emissive: "#ffb867",
      emissiveIntensity: 1,
      roughness: 0.35,
    }),
    sconceGlow: new THREE.MeshStandardMaterial({
      color: "#ffe0ae",
      emissive: "#ffbf70",
      emissiveIntensity: 1.2,
      roughness: 0.4,
      toneMapped: false,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Architecture                                                        */
/* ------------------------------------------------------------------ */

const X_MIN = -33.5;
const X_MAX = -20.5;
const Z_FRONT = 9;
const Z_BACK = 21.5;
const WALL_HEIGHT = 3.6;
const ROOF_RISE = 2.3;
const FLOOR_TOP = 0.06;
const CENTER_X = (X_MIN + X_MAX) / 2;
const CENTER_Z = (Z_FRONT + Z_BACK) / 2;

function buildArchitecture(): Map<BatchKey, THREE.BufferGeometry> {
  const b = createBatcher();
  const { add, box, cylinder, sphere, torus } = b;

  /* Shell ------------------------------------------------------------ */

  // Floor slab and plank seams. Boards run along z.
  box("floor", 13, 0.12, 12.5, CENTER_X, 0, CENTER_Z);
  for (let i = 0; i < 23; i += 1) {
    const x = X_MIN + 0.45 + i * 0.55;
    box("woodDark", 0.012, 0.006, 12.1, x, 0.062, CENTER_Z);
  }
  for (let i = 0; i < 5; i += 1) {
    const z = Z_FRONT + 1.7 + i * 2.25;
    box("woodDark", 12.6, 0.005, 0.014, CENTER_X, 0.063, z);
  }

  // Stone plinth course outside the walls (kept outside so the interior floor
  // stays at character height).
  box("stone", 13.7, 0.44, 0.26, CENTER_X, 0.22, Z_FRONT - 0.22);
  box("stone", 13.7, 0.44, 0.26, CENTER_X, 0.22, Z_BACK + 0.22);
  box("stone", 0.26, 0.44, 12.9, X_MIN - 0.22, 0.22, CENTER_Z);
  box("stone", 0.26, 0.44, 1.95, X_MAX + 0.22, 0.22, 9.98);
  box("stone", 0.26, 0.44, 1.75, X_MAX + 0.22, 0.22, 20.62);
  // Entrance threshold.
  box("stone", 3.4, 0.14, 0.9, -28, 0.07, Z_FRONT - 0.8);

  // South façade: arched front door centred x≈-28.
  add(
    "plaster",
    archedWallGeometry(13, WALL_HEIGHT, 0.34, 2.7, 1.8),
    CENTER_X,
    0,
    Z_FRONT,
  );
  // North wall: wider rear arch so the camera and character can leave for the
  // campfire without the mansion ever occluding them.
  add(
    "plaster",
    archedWallGeometry(13, WALL_HEIGHT, 0.34, 3.4, 1.5),
    CENTER_X,
    0,
    Z_BACK,
  );

  // West wall and the sectioned east wall (open z 11..20).
  box("plaster", 0.34, WALL_HEIGHT, 12.5, X_MIN, WALL_HEIGHT / 2, CENTER_Z);
  box("plaster", 0.34, WALL_HEIGHT, 2.0, X_MAX, WALL_HEIGHT / 2, 10);
  box("plaster", 0.34, WALL_HEIGHT, 1.7, X_MAX, WALL_HEIGHT / 2, 20.65);
  // Header over the open east side: architecture without occlusion.
  box("timber", 0.3, 0.42, 8.75, X_MAX, 3.38, 15.6);
  // Heavy corner posts.
  for (const z of [9.12, 21.38]) {
    box("timber", 0.36, WALL_HEIGHT, 0.36, X_MIN, WALL_HEIGHT / 2, z);
    box("timber", 0.36, WALL_HEIGHT, 0.36, X_MAX, WALL_HEIGHT / 2, z);
  }

  // Pediment over the front arch, carrying the hanging sign.
  add(
    "plaster",
    gableInfillGeometry(5.2, 1.25),
    -28,
    WALL_HEIGHT,
    Z_FRONT - 0.2,
    [0, Math.PI, 0],
  );
  box("timber", 5.7, 0.16, 0.34, -28, WALL_HEIGHT + 0.02, Z_FRONT - 0.2);
  box("timber", 0.16, 1.2, 0.2, -28, WALL_HEIGHT + 0.55, Z_FRONT - 0.33);

  // Timber framing, outside and inside.
  const outerPosts = [-32.6, -30.9, -29.35, -26.65, -24.6, -22.6, -20.9];
  for (const x of outerPosts) {
    box("timber", 0.16, 3.05, 0.08, x, 1.95, Z_FRONT - 0.19);
  }
  box("timber", 13, 0.14, 0.08, CENTER_X, 2.9, Z_FRONT - 0.19);
  box("timber", 13, 0.14, 0.08, CENTER_X, 3.48, Z_FRONT - 0.19);
  box("timber", 0.12, 1.7, 0.08, -31.8, 2.2, Z_FRONT - 0.19, [0, 0, 0.55]);
  box("timber", 0.12, 1.7, 0.08, -25.3, 2.2, Z_FRONT - 0.19, [0, 0, -0.55]);

  const innerPosts = [-33.1, -31.4, -29.3, -26.7, -24.2, -22.2, -20.9];
  for (const x of innerPosts) {
    box("timber", 0.13, 2.45, 0.07, x, 2.25, Z_FRONT + 0.19);
  }
  box("timber", 12.8, 0.12, 0.07, CENTER_X, 2.92, Z_FRONT + 0.19);
  box("timber", 12.8, 0.14, 0.07, CENTER_X, 3.5, Z_FRONT + 0.19);

  // West-wall battens.
  for (let i = 0; i < 7; i += 1) {
    const z = 10.3 + i * 1.72;
    box("timber", 0.08, 2.45, 0.13, X_MIN + 0.19, 2.25, z);
  }
  box("timber", 0.08, 0.12, 12.2, X_MIN + 0.19, 2.92, CENTER_Z);
  // North-wall inner framing, split around the rear arch.
  box("timber", 0.8, 2.45, 0.1, -29.2, 2.25, Z_BACK - 0.19);
  for (const x of [-32.6, -30.4, -23.9, -21.6]) {
    box("timber", 0.13, 2.45, 0.07, x, 2.25, Z_BACK - 0.19);
  }

  // Wainscot. Segments avoid the arches.
  box("woodDark", 3.85, 1.05, 0.09, -31.4, 0.55, Z_FRONT + 0.2);
  box("woodDark", 5.85, 1.05, 0.09, -23.6, 0.55, Z_FRONT + 0.2);
  box("woodDark", 0.09, 1.05, 12.3, X_MIN + 0.2, 0.55, CENTER_Z);
  box("woodDark", 4.5, 1.05, 0.09, -31.2, 0.55, Z_BACK - 0.19);
  box("woodDark", 4.4, 1.05, 0.09, -23.4, 0.55, Z_BACK - 0.19);
  // Chair rails.
  box("woodWarm", 3.9, 0.08, 0.12, -31.4, 1.11, Z_FRONT + 0.21);
  box("woodWarm", 5.9, 0.08, 0.12, -23.6, 1.11, Z_FRONT + 0.21);
  box("woodWarm", 0.12, 0.08, 12.3, X_MIN + 0.21, 1.11, CENTER_Z);

  /* Windows --------------------------------------------------------- */

  const windowOnZ = (cx: number, cy: number, wallZ: number): void => {
    const w = 0.9;
    const h = 1.65;
    box("glassWarm", w, h, 0.42, cx, cy, wallZ);
    box("timber", w + 0.26, 0.13, 0.46, cx, cy + h / 2 + 0.065, wallZ);
    box("timber", w + 0.26, 0.13, 0.46, cx, cy - h / 2 - 0.065, wallZ);
    box("timber", 0.13, h + 0.26, 0.46, cx - w / 2 - 0.065, cy, wallZ);
    box("timber", 0.13, h + 0.26, 0.46, cx + w / 2 + 0.065, cy, wallZ);
    box("timber", 0.06, h, 0.5, cx, cy, wallZ);
    box("timber", w, 0.06, 0.5, cx, cy, wallZ);
    box("stone", w + 0.4, 0.12, 0.55, cx, cy - h / 2 - 0.17, wallZ);
  };

  const windowOnX = (wallX: number, cy: number, cz: number): void => {
    const w = 0.9;
    const h = 1.65;
    box("glassWarm", 0.42, h, w, wallX, cy, cz);
    box("timber", 0.46, 0.13, w + 0.26, wallX, cy + h / 2 + 0.065, cz);
    box("timber", 0.46, 0.13, w + 0.26, wallX, cy - h / 2 - 0.065, cz);
    box("timber", 0.46, h + 0.26, 0.13, wallX, cy, cz - w / 2 - 0.065);
    box("timber", 0.46, h + 0.26, 0.13, wallX, cy, cz + w / 2 + 0.065);
    box("timber", 0.5, h, 0.06, wallX, cy, cz);
    box("timber", 0.5, 0.06, w, wallX, cy, cz);
    box("stone", 0.55, 0.12, w + 0.4, wallX, cy - h / 2 - 0.17, cz);
  };

  for (const x of [-32.2, -30.3, -25.2, -23.2, -21.2]) {
    windowOnZ(x, 1.86, Z_FRONT);
  }
  for (const x of [-32.2, -30.4, -23.4, -21.6]) {
    windowOnZ(x, 1.86, Z_BACK);
  }
  for (const z of [11.4, 13.6, 19.6]) {
    windowOnX(X_MIN, 1.9, z);
  }
  windowOnX(X_MAX, 1.9, 9.95);

  /* Roof (north wing only; the south half is the camera cutaway) ----- */

  const zRidge = 18.7;
  const zEaveSouth = 15.55;
  const zEaveNorth = 21.85;
  const slopeSouth = Math.hypot(zRidge - zEaveSouth, ROOF_RISE);
  const slopeNorth = Math.hypot(zEaveNorth - zRidge, ROOF_RISE);
  const tiltSouth = -Math.atan2(ROOF_RISE, zRidge - zEaveSouth);
  const tiltNorth = Math.atan2(ROOF_RISE, zEaveNorth - zRidge);
  box(
    "roof",
    14.2,
    0.16,
    slopeSouth,
    CENTER_X,
    WALL_HEIGHT + ROOF_RISE / 2,
    (zEaveSouth + zRidge) / 2,
    [tiltSouth, 0, 0],
  );
  box(
    "roof",
    14.2,
    0.16,
    slopeNorth,
    CENTER_X,
    WALL_HEIGHT + ROOF_RISE / 2,
    (zEaveNorth + zRidge) / 2,
    [tiltNorth, 0, 0],
  );
  cylinder(
    "roof",
    0.11,
    0.11,
    14.2,
    CENTER_X,
    WALL_HEIGHT + ROOF_RISE + 0.02,
    zRidge,
    [0, 0, Math.PI / 2],
  );
  box("timber", 14.2, 0.17, 0.16, CENTER_X, WALL_HEIGHT + 0.02, zEaveSouth);
  box("timber", 14.2, 0.17, 0.16, CENTER_X, WALL_HEIGHT + 0.02, zEaveNorth);

  // Gable ends of the north wing.
  add(
    "plaster",
    gableInfillGeometry(zEaveNorth - zEaveSouth, ROOF_RISE),
    X_MIN,
    WALL_HEIGHT,
    (zEaveSouth + zEaveNorth) / 2,
    [0, -Math.PI / 2, 0],
  );
  add(
    "plaster",
    gableInfillGeometry(zEaveNorth - zEaveSouth, ROOF_RISE),
    X_MAX,
    WALL_HEIGHT,
    (zEaveSouth + zEaveNorth) / 2,
    [0, Math.PI / 2, 0],
  );

  // Dormers on the south slope.
  for (const x of [-30.7, -23.2]) {
    box("plaster", 1.15, 1.05, 1.0, x, 4.55, 16.55);
    box("glassWarm", 0.7, 0.6, 0.1, x, 4.65, 16.02);
    box("timber", 0.86, 0.1, 0.14, x, 4.98, 16.0);
    box("timber", 0.86, 0.1, 0.14, x, 4.32, 16.0);
    box("timber", 0.1, 0.75, 0.14, x - 0.4, 4.65, 16.0);
    box("timber", 0.1, 0.75, 0.14, x + 0.4, 4.65, 16.0);
    box("roof", 1.45, 0.09, 0.8, x, 5.16, 16.28, [-0.62, 0, 0]);
    box("roof", 1.45, 0.09, 0.8, x, 5.16, 16.85, [0.62, 0, 0]);
  }

  // Two chimneys.
  for (const [x, z] of [
    [-31.9, 19.45],
    [-22.9, 19.25],
  ] as Array<[number, number]>) {
    box("stone", 0.7, 1.9, 0.7, x, 5.85, z);
    box("stone", 0.86, 0.14, 0.86, x, 6.84, z);
    box("iron", 0.18, 0.28, 0.18, x, 7.02, z);
  }

  // High collar beams over the north wing (above the camera path at y≈2.54).
  for (const z of [16.7, 18.7, 20.7]) {
    box("timber", 12.9, 0.2, 0.24, CENTER_X, 3.36, z);
    box("timber", 0.2, 0.28, 0.7, X_MIN + 0.4, 3.3, z);
    box("timber", 0.2, 0.28, 0.7, X_MAX - 0.4, 3.3, z);
  }

  /* Entrance and back-hall dressing -------------------------------- */

  // Runner rug.
  box("leather", 1.9, 0.025, 2.3, -28, 0.085, 10.5);
  box("fabricCream", 1.5, 0.026, 1.9, -28, 0.101, 10.5);
  // Coat stand by the door.
  cylinder("woodDark", 0.04, 0.05, 1.7, -25.6, 0.9, 9.95);
  cylinder("woodDark", 0.24, 0.28, 0.06, -25.6, 0.08, 9.95);
  for (const a of [0, 2.1, 4.2]) {
    box(
      "brass",
      0.035,
      0.035,
      0.22,
      -25.6 + Math.sin(a) * 0.11,
      1.62,
      9.95 + Math.cos(a) * 0.11,
      [0.5, a, 0],
    );
  }
  // Reading stair suggestion at the north-west back.
  for (let i = 0; i < 6; i += 1) {
    box("woodWarm", 1.15, 0.17, 0.34, -32.55, 0.085 + i * 0.17, 19.1 + i * 0.3);
  }
  cylinder("woodDark", 0.035, 0.04, 1.15, -31.92, 0.66, 19.15);
  cylinder("woodDark", 0.035, 0.04, 1.55, -31.92, 0.86, 20.72);
  cylinder(
    "woodWarm",
    0.04,
    0.04,
    1.62,
    -31.92,
    1.55,
    19.94,
    [Math.PI / 2, 0, 0],
  );

  /* Sconces --------------------------------------------------------- */

  const sconce = (
    x: number,
    y: number,
    z: number,
    facing: "north" | "east",
  ): void => {
    if (facing === "north") {
      box("brass", 0.13, 0.26, 0.05, x, y, z);
      box("brass", 0.05, 0.05, 0.26, x, y + 0.08, z + 0.13);
      sphere("sconceGlow", 0.095, x, y + 0.1, z + 0.3);
    } else {
      box("brass", 0.05, 0.26, 0.13, x, y, z);
      box("brass", 0.26, 0.05, 0.05, x + 0.13, y + 0.08, z);
      sphere("sconceGlow", 0.095, x + 0.3, y + 0.1, z);
    }
  };

  for (const x of [-31.6, -25.4, -22.6]) sconce(x, 2.3, Z_FRONT + 0.22, "north");
  for (const z of [12.4, 15.6, 18.8]) sconce(X_MIN + 0.22, 2.3, z, "east");
  for (const x of [-31.0, -23.0]) sconce(x, 2.3, Z_BACK - 0.22, "north");

  /* Hobby room furniture ------------------------------------------- */

  // Chess table.
  cylinder("woodWarm", 0.62, 0.62, 0.06, -28.5, 0.76, 12);
  cylinder("woodDark", 0.1, 0.12, 0.62, -28.5, 0.42, 12);
  cylinder("woodDark", 0.3, 0.34, 0.07, -28.5, 0.09, 12);
  box("woodDark", 1.04, 0.035, 1.04, -28.5, 0.805, 12);
  // Two chairs on the east and west sides, clear of the walking route.
  for (const side of [-1, 1] as const) {
    const cx = -28.5 + side * 1.05;
    box("woodWarm", 0.48, 0.07, 0.48, cx, 0.46, 12);
    box("fabricCream", 0.43, 0.06, 0.43, cx, 0.52, 12);
    box("woodWarm", 0.08, 0.62, 0.5, cx + side * 0.22, 0.79, 12);
    box("woodWarm", 0.05, 0.42, 0.05, cx - 0.18, 0.27, 11.82);
    box("woodWarm", 0.05, 0.42, 0.05, cx + 0.18, 0.27, 11.82);
    box("woodWarm", 0.05, 0.42, 0.05, cx - 0.18, 0.27, 12.18);
    box("woodWarm", 0.05, 0.42, 0.05, cx + 0.18, 0.27, 12.18);
  }

  // Boxing corner: three ropes on the south side, walking side left open.
  for (const x of [-25.9, -22.9]) {
    cylinder("woodDark", 0.055, 0.065, 1.55, x, 0.78, 12.15);
    cylinder("woodDark", 0.2, 0.23, 0.06, x, 0.08, 12.15);
    sphere("leather", 0.09, x, 1.57, 12.15);
  }
  for (const y of [0.68, 0.98, 1.28]) {
    const sag = y === 0.68 ? 0.04 : 0;
    cylinder(
      "fabricCream",
      0.022,
      0.022,
      3.0,
      -24.4,
      y - sag,
      12.15,
      [0, 0, Math.PI / 2],
    );
  }
  // Beam and hanging heavy bag.
  box("timber", 2.0, 0.2, 0.22, -24.9, 3.18, 13.6);
  cylinder("iron", 0.018, 0.018, 0.72, -24.9, 2.72, 13.6);
  cylinder("leather", 0.26, 0.29, 0.88, -24.9, 2.0, 13.6);
  sphere("leather", 0.26, -24.9, 2.44, 13.6, 12, 6);
  cylinder("iron", 0.29, 0.29, 0.05, -24.9, 1.55, 13.6);
  // Ring post padding.
  for (const x of [-25.9, -22.9]) {
    box("fabricRose", 0.16, 0.4, 0.16, x, 1.2, 12.15);
  }

  // Cheval mirror and dance mat.
  box("woodDark", 0.1, 2.0, 0.12, -27.85, 1.12, 14.32);
  box("woodDark", 0.1, 2.0, 0.12, -27.85, 1.12, 15.28);
  box("woodDark", 0.1, 0.12, 1.08, -27.85, 2.08, 14.8);
  box("woodDark", 0.1, 0.12, 1.08, -27.85, 0.16, 14.8);
  box("mirror", 0.045, 1.84, 0.88, -27.87, 1.12, 14.8);
  box("woodDark", 0.7, 0.07, 0.12, -27.85, 0.08, 14.15);
  box("woodDark", 0.7, 0.07, 0.12, -27.85, 0.08, 15.45);
  box("fabricCream", 2.05, 0.02, 1.35, -26.9, 0.091, 14.25);
  box("fabricRose", 1.85, 0.022, 1.15, -26.9, 0.105, 14.25);

  // Badminton net across x -26.2..-22.8 at z≈15.5.
  for (const x of [-26.2, -22.8]) {
    cylinder("woodDark", 0.055, 0.07, 1.7, x, 0.85, 15.5);
    cylinder("woodDark", 0.22, 0.25, 0.06, x, 0.09, 15.5);
    sphere("brass", 0.065, x, 1.73, 15.5);
  }
  box("fabricCream", 3.25, 0.055, 0.035, -24.5, 1.52, 15.5);
  box("fabricCream", 3.25, 0.055, 0.035, -24.5, 1.02, 15.5);
  for (let i = 0; i < 17; i += 1) {
    box("fabricCream", 0.018, 0.5, 0.018, -26.0 + i * 0.19, 1.27, 15.5);
  }
  for (const y of [1.12, 1.24, 1.37]) {
    box("fabricCream", 3.2, 0.016, 0.016, -24.5, y, 15.5);
  }

  // Low bookshelf on the west wall.
  box("woodDark", 0.6, 1.5, 0.08, -33.0, 0.76, 15.28);
  box("woodDark", 0.6, 1.5, 0.08, -33.0, 0.76, 17.52);
  box("woodDark", 0.6, 0.08, 2.32, -33.0, 1.47, 16.4);
  box("woodDark", 0.12, 1.5, 2.32, -33.25, 0.76, 16.4);
  for (const y of [0.34, 0.74, 1.14]) {
    box("woodWarm", 0.58, 0.05, 2.24, -33.0, y, 16.4);
  }

  // Reading daybed, clear of the character path and the mirror.
  box("woodWarm", 2.45, 0.26, 1.02, -30.15, 0.32, 16.85);
  for (const [x, z] of [
    [-31.25, 16.42],
    [-31.25, 17.28],
    [-29.05, 16.42],
    [-29.05, 17.28],
  ] as Array<[number, number]>) {
    box("woodWarm", 0.09, 0.3, 0.09, x, 0.15, z);
  }
  box("fabricCream", 2.35, 0.2, 0.92, -30.15, 0.55, 16.85);
  box("fabricRose", 2.0, 0.07, 0.78, -30.15, 0.67, 16.85);
  box("woodWarm", 2.35, 0.85, 0.12, -30.15, 0.95, 16.32);
  box("fabricCream", 2.1, 0.55, 0.13, -30.15, 0.9, 16.4);
  box("fabricCream", 0.16, 0.9, 0.98, -31.25, 0.65, 16.85);
  box("fabricCream", 0.16, 0.9, 0.98, -29.05, 0.65, 16.85);
  box("fabricRose", 0.42, 0.16, 0.42, -30.6, 0.75, 16.75, [0, 0.4, 0]);
  box("fabricCream", 0.38, 0.14, 0.38, -29.8, 0.74, 16.7, [0, -0.3, 0]);

  // Grand piano.
  box("piano", 2.3, 0.3, 1.15, -23.9, 1.05, 17.5);
  box("piano", 2.2, 0.05, 1.08, -23.9, 1.44, 17.5, [-0.42, 0, 0]);
  box("woodDark", 2.0, 0.09, 0.34, -23.9, 0.94, 16.82);
  for (let i = 0; i < 14; i += 1) {
    box("paper", 0.125, 0.025, 0.24, -24.78 + i * 0.135, 0.99, 16.82);
  }
  for (let i = 0; i < 10; i += 1) {
    box("piano", 0.05, 0.03, 0.13, -24.7 + i * 0.15, 1.01, 16.74);
  }
  for (const [x, z] of [
    [-24.95, 16.98],
    [-22.85, 16.98],
    [-24.6, 18.0],
  ] as Array<[number, number]>) {
    cylinder("woodDark", 0.05, 0.07, 0.94, x, 0.5, z);
  }
  box("woodDark", 1.35, 0.09, 0.4, -23.9, 0.5, 16.35);
  for (const x of [-24.45, -23.35]) {
    box("woodDark", 0.06, 0.45, 0.06, x, 0.25, 16.22);
    box("woodDark", 0.06, 0.45, 0.06, x, 0.25, 16.48);
  }
  // Sheet music on the stand.
  box("paper", 0.5, 0.32, 0.02, -23.9, 1.27, 16.58, [0.35, 0, 0]);

  // Very good dog bed and bowls, tucked by the east opening.
  cylinder("fabricRose", 0.58, 0.62, 0.2, -21.9, 0.16, 16.9);
  torus("fabricCream", 0.5, 0.1, -21.9, 0.28, 16.9, [Math.PI / 2, 0, 0]);
  sphere("fur", 0.25, -21.95, 0.37, 16.95, 12, 8);
  sphere("fur", 0.15, -21.6, 0.43, 16.68, 12, 8);
  sphere("fur", 0.1, -21.48, 0.39, 16.56, 10, 6);
  sphere("fur", 0.1, -21.94, 0.54, 17.16, 10, 6);
  box("fur", 0.12, 0.07, 0.06, -21.5, 0.5, 16.64, [0, 0, -0.3]);
  torus(
    "fur",
    0.12,
    0.035,
    -21.72,
    0.3,
    16.72,
    [0, 0, Math.PI / 2],
    Math.PI * 1.3,
  );
  cylinder("stone", 0.2, 0.22, 0.11, -21.1, 0.11, 17.65);
  cylinder("mirror", 0.155, 0.155, 0.02, -21.1, 0.155, 17.65);

  // Sleeping cat on the daybed.
  sphere("fur", 0.24, -30.25, 0.8, 16.98, 12, 8);
  sphere("fur", 0.13, -30.02, 0.86, 16.82, 10, 6);
  box("fur", 0.06, 0.09, 0.04, -29.98, 0.98, 16.78, [0, 0, 0.25]);
  box("fur", 0.06, 0.09, 0.04, -30.09, 0.97, 16.78, [0, 0, -0.25]);
  torus(
    "fur",
    0.12,
    0.03,
    -30.44,
    0.8,
    17.05,
    [Math.PI / 2, 0, 0],
    Math.PI * 1.4,
  );

  // Hobby-room rugs.
  box("fabricCream", 6.9, 0.018, 4.0, -27.1, 0.081, 14.1);
  box("fabricRose", 6.5, 0.02, 3.65, -27.1, 0.094, 14.1);
  box("leather", 2.7, 0.016, 1.4, -26.7, 0.108, 13.85);

  /* Study ----------------------------------------------------------- */

  // Desk sits west of the fixed character waypoint (-27.8, 17.4) so she can
  // stand beside it without intersecting the furniture.
  box("woodDark", 2.5, 0.09, 1.05, -28.9, 0.78, 18.35);
  box("leather", 2.25, 0.025, 0.82, -28.9, 0.84, 18.35);
  for (const [x, z] of [
    [-30.02, 17.94],
    [-30.02, 18.76],
    [-27.78, 17.94],
    [-27.78, 18.76],
  ] as Array<[number, number]>) {
    box("woodDark", 0.1, 0.76, 0.1, x, 0.38, z);
  }
  box("woodDark", 2.2, 0.42, 0.08, -28.9, 0.5, 18.78);
  // Chair, east of the desk and below the camera path.
  box("woodDark", 0.52, 0.08, 0.52, -26.9, 0.48, 18.15);
  box("fabricRose", 0.46, 0.06, 0.46, -26.9, 0.54, 18.15);
  box("woodDark", 0.08, 0.66, 0.52, -26.62, 0.85, 18.15);
  for (const [x, z] of [
    [-27.1, 17.95],
    [-26.7, 17.95],
    [-27.1, 18.35],
    [-26.7, 18.35],
  ] as Array<[number, number]>) {
    box("woodDark", 0.05, 0.42, 0.05, x, 0.25, z);
  }
  // Console/reading books beside the study.
  box("woodWarm", 0.7, 0.05, 0.5, -30.1, 0.08, 20.2);
  box("leather", 0.6, 0.16, 0.4, -30.1, 0.2, 20.2);

  // Desk lamp.
  cylinder("brass", 0.11, 0.13, 0.05, -30.05, 0.88, 18.1);
  cylinder("brass", 0.025, 0.03, 0.5, -30.05, 1.15, 18.1);
  cylinder("sconceGlow", 0.1, 0.18, 0.18, -30.05, 1.46, 18.1);
  // Papers, mug, globe.
  box("paper", 0.34, 0.012, 0.44, -28.4, 0.858, 18.35, [0, 0.18, 0]);
  box("paper", 0.3, 0.012, 0.4, -28.3, 0.872, 18.3, [0, -0.12, 0]);
  box("paper", 0.26, 0.012, 0.34, -28.5, 0.886, 18.42, [0, 0.4, 0]);
  cylinder("paper", 0.07, 0.06, 0.13, -27.75, 0.93, 18.72);
  torus("paper", 0.04, 0.012, -27.66, 0.93, 18.72, [0, 0, Math.PI / 2]);
  cylinder("brass", 0.14, 0.18, 0.04, -30.55, 0.87, 18.85);
  cylinder("brass", 0.02, 0.02, 0.1, -30.55, 0.94, 18.85);
  sphere("mirror", 0.17, -30.55, 1.13, 18.85, 16, 12);
  torus("brass", 0.2, 0.012, -30.55, 1.13, 18.85, [0.4, 0, 0]);
  // Desk rug.
  box("fabricCream", 3.6, 0.016, 1.9, -28.4, 0.078, 18.35);
  box("fabricRose", 3.3, 0.018, 1.65, -28.4, 0.09, 18.35);

  return b.finish();
}

/* ------------------------------------------------------------------ */
/* Instancing                                                          */
/* ------------------------------------------------------------------ */

function pawnGeometry(): THREE.BufferGeometry {
  const parts: GeometryPart[] = [
    {
      geometry: new THREE.CylinderGeometry(0.04, 0.05, 0.03, 10),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.015, 0),
    },
    {
      geometry: new THREE.CylinderGeometry(0.018, 0.032, 0.09, 10),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.075, 0),
    },
    {
      geometry: new THREE.SphereGeometry(0.028, 10, 8),
      matrix: new THREE.Matrix4().makeTranslation(0, 0.142, 0),
    },
  ];
  return mergeParts(parts);
}

function buildInstances(): {
  books: THREE.InstancedMesh;
  squares: THREE.InstancedMesh;
  pieces: THREE.InstancedMesh;
  foliage: THREE.InstancedMesh;
} {
  // One white, instance-coloured material shared by every instanced set.
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.85,
    flatShading: true,
  });
  const unit = new THREE.BoxGeometry(1, 1, 1);

  // Books: 14 per shelf, three shelves on the west bookshelf.
  const bookSpecs: InstanceSpec[] = [];
  const random = seeded(4317);
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const base = [0.365, 0.765, 1.165][shelf];
    for (let i = 0; i < 14; i += 1) {
      const height = 0.2 + random() * 0.11;
      bookSpecs.push({
        position: [-32.99, base + height / 2, 15.38 + i * 0.148],
        rotation: [0, 0, (random() - 0.5) * 0.05],
        scale: [0.17, height, 0.088],
        color: BOOK_COLORS[(shelf * 4 + i) % BOOK_COLORS.length],
      });
    }
  }
  const books = instanceMesh(unit, material, bookSpecs, false, true);

  // Chessboard squares.
  const squareSpecs: InstanceSpec[] = [];
  for (let row = 0; row < 8; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      squareSpecs.push({
        position: [
          -28.5 + (column - 3.5) * 0.124,
          0.826,
          12 + (row - 3.5) * 0.124,
        ],
        scale: [0.118, 0.008, 0.118],
        color:
          (row + column) % 2 === 0 ? PALETTE.page : PALETTE.wood,
      });
    }
  }
  const squares = instanceMesh(unit, material, squareSpecs, false, true);

  // Chess pieces, six a side.
  const pieceSpecs: InstanceSpec[] = [];
  for (let i = 0; i < 6; i += 1) {
    pieceSpecs.push({
      position: [-28.5 + (i - 2.5) * 0.124, 0.832, 12 + (1 - 3.5) * 0.124],
      scale: 0.95,
      color: PALETTE.page,
    });
    pieceSpecs.push({
      position: [-28.5 + (i - 2.5) * 0.124, 0.832, 12 + (6 - 3.5) * 0.124],
      scale: 0.95,
      color: PALETTE.ink,
    });
  }
  const pieces = instanceMesh(pawnGeometry(), material, pieceSpecs, false, true);

  // Climbing roses and ivy on the approach façade.
  const foliageSpecs: InstanceSpec[] = [];
  const vines = seeded(90210);
  const foliageColors = [
    "#7e9a63",
    "#5f7d4d",
    "#a8bd8c",
    "#8fa47a",
    "#e8a0b9",
    "#c76a8d",
  ];
  for (let i = 0; i < 68; i += 1) {
    const pink = i % 5 === 0;
    const alongSouth = i < 44;
    const x = alongSouth
      ? -30.4 + vines() * 5.4
      : -20.15 + vines() * 0.3;
    const y = 0.75 + vines() * 2.35;
    const z = alongSouth
      ? Z_FRONT - 0.3 + vines() * 0.12
      : 9.35 + vines() * 1.3;
    const scale = (pink ? 0.65 : 1) * (0.7 + vines() * 0.8);
    foliageSpecs.push({
      position: [x, y, z],
      rotation: [vines() * 2, vines() * 2, vines() * 2],
      scale: [scale, scale * 0.8, scale * 0.7],
      color: pink
        ? foliageColors[4 + (i % 2)]
        : foliageColors[i % 4],
    });
  }
  for (let i = 0; i < 14; i += 1) {
    const scale = 0.7 + vines() * 0.9;
    foliageSpecs.push({
      position: [
        X_MIN - 0.3 + vines() * 0.14,
        0.8 + vines() * 2.4,
        10.2 + vines() * 2.4,
      ],
      rotation: [vines() * 2, vines() * 2, vines() * 2],
      scale: [scale, scale * 0.8, scale * 0.7],
      color: foliageColors[i % 4],
    });
  }
  const foliage = instanceMesh(
    new THREE.IcosahedronGeometry(0.09, 0),
    material,
    foliageSpecs,
    false,
    true,
  );

  return { books, squares, pieces, foliage };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type MansionProps = {
  progressRef: ProgressRef;
  quality?: QualityTier;
};

export default function Mansion({
  progressRef,
  quality = "high",
}: MansionProps) {
  const root = useRef<THREE.Group>(null);
  const entranceLight = useRef<THREE.PointLight>(null);
  const hobbyLight = useRef<THREE.PointLight>(null);
  const studyLight = useRef<THREE.PointLight>(null);

  const materials = useMemo(() => buildMaterials(), []);
  const geometries = useMemo(() => buildArchitecture(), []);
  const instanced = useMemo(() => buildInstances(), []);

  const sign = useMemo(
    () =>
      signTexture("THE MANSION", {
        background: "#f3e6cc",
        ink: PALETTE.ink,
        accent: "#a57f3f",
      }),
    [],
  );
  const signMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: sign ?? undefined,
        color: sign ? "#ffffff" : PALETTE.page,
        roughness: 0.7,
        emissive: "#3a2b18",
        emissiveIntensity: 0.18,
        side: THREE.DoubleSide,
      }),
    [sign],
  );

  const batchEntries = useMemo(
    () => Array.from(geometries.entries()),
    [geometries],
  );

  useFrame((state) => {
    const p = progressRef.current;
    const node = root.current;
    if (node) node.visible = p > 0.63;

    const lit = smoothstep(0.63, 0.7, p);
    const night = smoothstep(0.9, 0.97, p);
    const t = state.clock.elapsedTime;
    const flicker =
      1 + Math.sin(t * 2.3) * 0.028 + Math.sin(t * 5.1 + 1.7) * 0.016;

    materials.glassWarm.emissiveIntensity =
      lit * (1.0 + night * 1.3) * flicker;
    materials.sconceGlow.emissiveIntensity =
      lit * (1.15 + night * 0.55) * flicker;
    signMaterial.emissiveIntensity = lit * (0.13 + night * 0.17);

    if (entranceLight.current) entranceLight.current.intensity = lit * 2.1;
    if (hobbyLight.current) hobbyLight.current.intensity = lit * 2.6;
    if (studyLight.current) studyLight.current.intensity = lit * 2.3;
  });

  return (
    <group ref={root} name="mansion" visible={false}>
      {batchEntries.map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials[key]}
          castShadow={
            key === "plaster" ||
            key === "timber" ||
            key === "roof" ||
            key === "stone" ||
            key === "woodDark" ||
            key === "woodWarm"
          }
          receiveShadow
        />
      ))}

      <primitive object={instanced.books} />
      <primitive object={instanced.squares} />
      <primitive object={instanced.pieces} />
      <primitive object={instanced.foliage} />

      {/* The study monitor. It faces east-north-east so the p .86 camera
          (north-east of the desk) reads the desktop squarely. */}
      <group position={[-28.15, 0.86, 18.3]} rotation={[0, 1.5, 0]}>
        <ComputerDesktop progressRef={progressRef} />
      </group>

      {sign ? (
        <mesh
          position={[-26.4, 3.22, 8.06]}
          rotation={[0, 1.13, 0]}
          material={signMaterial}
          castShadow={false}
        >
          <planeGeometry args={[1.7, 0.54]} />
        </mesh>
      ) : null}
      {/* Sign bracket and chains. */}
      <mesh position={[-26.4, 3.52, 8.42]} material={materials.iron}>
        <boxGeometry args={[0.05, 0.05, 0.78]} />
      </mesh>
      <mesh
        position={[-26.83, 3.4, 8.25]}
        rotation={[0, 0, 0.18]}
        material={materials.iron}
      >
        <cylinderGeometry args={[0.012, 0.012, 0.32, 6]} />
      </mesh>
      <mesh
        position={[-25.97, 3.4, 8.25]}
        rotation={[0, 0, -0.18]}
        material={materials.iron}
      >
        <cylinderGeometry args={[0.012, 0.012, 0.32, 6]} />
      </mesh>

      {quality !== "low" ? (
        <>
          <pointLight
            ref={entranceLight}
            position={[-28, 2.3, 10.5]}
            color="#ffcf92"
            intensity={0}
            distance={7}
            decay={1.6}
          />
          <pointLight
            ref={hobbyLight}
            position={[-26.6, 2.6, 14.2]}
            color="#ffc98a"
            intensity={0}
            distance={8}
            decay={1.6}
          />
        </>
      ) : null}
      {quality === "high" ? (
        <pointLight
          ref={studyLight}
          position={[-28.4, 1.75, 18.1]}
          color="#ffd7a0"
          intensity={0}
          distance={5}
          decay={1.6}
        />
      ) : null}
    </group>
  );
}
