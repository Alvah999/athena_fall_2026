"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { ProgressRef } from "@/types/journey";
import { BOOK, PALETTE } from "@/world/config";
import {
  coverTexture,
  leatherTexture,
  mapTexture,
  paperTexture,
  woodTexture,
} from "@/world/assets/proceduralTextures";
import { mergeParts } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";
import { coverAngleAt, groundRevealAt } from "@/world/timeline";

const SPINE = BOOK.spineX;
const HALF = BOOK.halfWidth;
const DEPTH = BOOK.depth;
const DESK_Y = BOOK.deskY;
const PAGE_TOP = BOOK.pageTop;
const BLOCK = BOOK.pageBlock;

/**
 * Local transform for a baked prop. JSX rotation props use the default XYZ
 * Euler order, so the baker matches it exactly.
 */
function transform(
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  const matrix = new THREE.Matrix4();
  matrix.compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "XYZ")),
    new THREE.Vector3(sx, sy, sz),
  );
  return matrix;
}

/** A child transform under an already-computed parent matrix. */
function under(
  parent: THREE.Matrix4,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Matrix4 {
  return parent.clone().multiply(transform(x, y, z, rx, ry, rz, sx, sy, sz));
}

type Batch = Record<string, GeometryPart[]>;

function createBatcher() {
  const parts: Batch = {};
  const add = (
    key: string,
    geometry: THREE.BufferGeometry,
    matrix?: THREE.Matrix4,
  ) => {
    if (parts[key]) parts[key].push({ geometry, matrix });
    else parts[key] = [{ geometry, matrix }];
  };
  return { parts, add };
}

function finish(parts: Batch): Record<string, THREE.BufferGeometry> {
  const built: Record<string, THREE.BufferGeometry> = {};
  for (const [key, list] of Object.entries(parts)) {
    if (list.length > 0) built[key] = mergeParts(list);
  }
  return built;
}

/**
 * Every static desk prop and book fitting is baked into one geometry per
 * material. The book used to cost close to a hundred small meshes (fore-edge
 * stripes, grooves, an armillary sphere, a vase of five stems, a stack of
 * books, a doily and its petals); merged they cost roughly twenty draws and
 * also collapse their shadow-map submissions. Only the hinged cover, the
 * fading left page and their animated materials remain separate objects.
 */
function buildStaticGeometries(): Record<string, THREE.BufferGeometry> {
  const { parts, add } = createBatcher();
  const box = (w: number, h: number, d: number) =>
    new THREE.BoxGeometry(w, h, d);
  const cylinder = (rt: number, rb: number, h: number, s: number) =>
    new THREE.CylinderGeometry(rt, rb, h, s);
  const sphere = (r: number, ws = 12, hs = 8) =>
    new THREE.SphereGeometry(r, ws, hs);
  const torus = (r: number, t: number, rs = 8, ts = 20) =>
    new THREE.TorusGeometry(r, t, rs, ts);
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const circle = (r: number, s: number) => new THREE.CircleGeometry(r, s);
  const ring = (ri: number, ro: number, s: number) =>
    new THREE.RingGeometry(ri, ro, s);
  const octahedron = (r: number) => new THREE.OctahedronGeometry(r, 0);

  // Desk, leather case and cream page block.
  add("desk", box(220, 0.26, 170), transform(0, DESK_Y - 0.13, 0));
  add("page", box(HALF * 2, BLOCK, DEPTH), transform(0, DESK_Y + BLOCK / 2, 0));
  add(
    "leather",
    box(HALF * 2 + 0.5, 0.12, DEPTH + 0.5),
    transform(0, DESK_Y + 0.06, 0),
  );
  add(
    "leather",
    box(0.5, BLOCK - 0.12, DEPTH + 0.4),
    transform(SPINE - 0.15, DESK_Y + 0.12 + (BLOCK - 0.12) / 2, 0),
  );

  // Fore-edge stripes, head and tail page edges, and the two paper stacks.
  add(
    "paperProp",
    box(0.014, BLOCK - 0.16, DEPTH - 0.25),
    transform(HALF + 0.002, DESK_Y + BLOCK / 2, 0),
  );
  add(
    "paperProp",
    box(HALF * 2 - 0.3, BLOCK - 0.2, 0.014),
    transform(0, DESK_Y + BLOCK / 2, DEPTH / 2 + 0.002),
  );
  add(
    "paperProp",
    box(HALF * 2 - 0.3, BLOCK - 0.2, 0.014),
    transform(0, DESK_Y + BLOCK / 2, -DEPTH / 2 - 0.002),
  );
  const paperStack = transform(-34, DESK_Y, -14);
  add(
    "paperProp",
    box(6.2, 0.12, 8.4),
    under(paperStack, 0, 0.06, 0, 0, 0.4, 0),
  );
  add(
    "paperProp",
    box(5.4, 0.1, 7.2),
    under(paperStack, 0.4, 0.14, 0.4, 0, 0.15, 0),
  );

  // Page grooves and the worn-book page blocks share the shade material.
  for (const offset of [-0.6, -0.2, 0.2, 0.6]) {
    add(
      "pageShade",
      box(0.01, 0.014, DEPTH - 0.3),
      transform(
        HALF + 0.008,
        DESK_Y + BLOCK / 2 + offset * (BLOCK - 0.6),
        0,
      ),
    );
  }

  // Brass armillary sphere, upper-left behind the book.
  const armillary = transform(-14.5, DESK_Y, -20.5);
  add(
    "goldDark",
    cylinder(1.45, 1.7, 0.28, 20),
    under(armillary, 0, 0.14, 0),
  );
  add(
    "goldDark",
    cylinder(0.09, 0.14, 2.1, 10),
    under(armillary, 0, 1.2, 0),
  );
  for (const ringIndex of [0, 1, 2]) {
    add(
      ringIndex === 1 ? "goldDark" : "gold",
      torus(1.4 - ringIndex * 0.17, 0.05, 8, 40),
      under(
        armillary,
        0,
        2.2,
        0,
        Math.PI / 2 + ringIndex * 0.55,
        ringIndex * 0.7,
        ringIndex * 0.35,
      ),
    );
  }
  add("gold", sphere(0.23, 16, 12), under(armillary, 0, 2.2, 0));
  add(
    "gold",
    torus(0.26, 0.045, 6, 18),
    under(armillary, 0, 3.7, 0, Math.PI / 2, 0, 0),
  );

  // Quill and inkwell.
  const quill = transform(14.8, DESK_Y, -9.5);
  add("ink", cylinder(0.62, 0.74, 0.32, 16), under(quill, 0, 0.16, 0));
  add("gold", cylinder(0.72, 0.72, 0.05, 16), under(quill, 0, 0.34, 0));
  add(
    "ink",
    cylinder(0.035, 0.085, 2.7, 6),
    under(quill, 0.1, 0.95, -0.1, 0.2, 0.6, -0.3),
  );
  add(
    "doily",
    sphere(0.55, 10, 8),
    under(quill, 0.42, 1.95, -0.6, 0.3, 0.7, 0.95, 0.5, 1.7, 0.16),
  );

  // Summer blossoms in a celadon vase.
  const vase = transform(14.6, DESK_Y, 11.4);
  add("vase", cylinder(0.38, 0.52, 1.2, 18), under(vase, 0, 0.6, 0));
  add("vase", cylinder(0.48, 0.38, 0.24, 18), under(vase, 0, 1.24, 0));
  for (const stemIndex of [0, 1, 2, 3, 4]) {
    const angle = stemIndex * 1.256;
    const radius = 0.34 + (stemIndex % 2) * 0.22;
    const height = 1.7 + (stemIndex % 3) * 0.28;
    add(
      "stem",
      cylinder(0.025, 0.035, height - 1.2, 5),
      under(
        vase,
        Math.cos(angle) * radius * 0.5,
        1.25 + (height - 1.7) / 2,
        Math.sin(angle) * radius * 0.5,
        Math.sin(angle) * 0.22,
        0,
        -Math.cos(angle) * 0.22,
      ),
    );
    add(
      stemIndex % 2 ? "blossomPale" : "blossom",
      sphere(0.24, 10, 8),
      under(
        vase,
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius,
      ),
    );
    add(
      "blossomPale",
      sphere(0.13, 8, 6),
      under(
        vase,
        Math.cos(angle) * radius + 0.14,
        height + 0.1,
        Math.sin(angle) * radius - 0.08,
      ),
    );
  }

  // Small stack of worn books. Each cover colour is one merged draw.
  const stack = transform(15.4, DESK_Y, 4.4);
  const books = [
    { y: 0.16, w: 3.4, h: 0.32, d: 4.8, r: 0.06, key: "coverViolet" },
    { y: 0.49, w: 3.1, h: 0.3, d: 4.4, r: -0.12, key: "coverRose" },
    { y: 0.8, w: 2.7, h: 0.28, d: 4.0, r: 0.18, key: "coverSage" },
  ];
  for (const book of books) {
    const seat = stack.clone().multiply(transform(0, book.y, 0, 0, book.r, 0));
    add(
      "pageShade",
      box(book.w - 0.12, book.h - 0.07, book.d - 0.12),
      seat,
    );
    add(book.key, box(book.w, book.h, book.d * 0.08), seat);
    add(
      book.key,
      box(book.w, book.h, book.d * 0.08),
      under(seat, 0, 0, book.d * 0.46),
    );
  }

  // Brass candle.
  const candle = transform(-15.2, DESK_Y, 18.2);
  add("candle", cylinder(0.55, 0.6, 1.7, 14), under(candle, 0, 0.85, 0));
  add("flame", sphere(0.18, 8, 8), under(candle, 0, 1.82, 0));
  add("gold", cylinder(1.2, 1.35, 0.16, 16), under(candle, 0, 0.08, 0));

  // Crocheted doily and fallen petals.
  const doily = transform(-22.5, DESK_Y + 0.012, 18.2);
  add("doily", circle(2.5, 32), under(doily, 0, 0, 0, -Math.PI / 2, 0, 0));
  add(
    "pageShade",
    ring(2.0, 2.32, 32),
    under(doily, 0, 0.004, 0, -Math.PI / 2, 0, 0),
  );
  for (const petal of [0, 1, 2, 3, 4, 5]) {
    const angle = petal * 1.047;
    add(
      petal % 2 ? "blossom" : "blossomPale",
      sphere(0.24, 8, 6),
      under(
        doily,
        Math.cos(angle) * (3.0 + (petal % 3) * 0.4),
        0.03,
        Math.sin(angle) * (2.4 + (petal % 2) * 0.5),
        -Math.PI / 2,
        0,
        angle,
        1,
        0.45,
        1,
      ),
    );
  }

  // Brush pot and its five brushes.
  const brushPot = transform(34, DESK_Y, -16);
  add("ink", cylinder(1.5, 1.1, 0.7, 12), under(brushPot, 0, 0.35, 0));
  for (let index = 0; index < 5; index += 1) {
    add(
      "gold",
      cylinder(0.07, 0.1, 1.6, 5),
      under(
        brushPot,
        Math.cos(index * 1.9) * 1.1,
        0.95 + index * 0.16,
        Math.sin(index * 1.9) * 1.1,
        0.4,
        index,
        0.2,
      ),
    );
  }

  // Bookmark ribbon leaving the tail edge, with its brass charm.
  const bookmark = transform(-6.4, DESK_Y + 0.012, 15.05);
  add(
    "ribbon",
    plane(0.62, 6.2),
    under(bookmark, 0, 0, 2.9, -Math.PI / 2, 0, 0),
  );
  add(
    "ribbonDeep",
    plane(0.9, 1.5),
    under(bookmark, 0.14, 0.004, 6.15, -Math.PI / 2, 0, 0.22),
  );
  const deskCharm = bookmark.clone().multiply(transform(0.2, 0.028, 6.85));
  add(
    "gold",
    octahedron(0.42),
    under(deskCharm, 0, 0, 0, -Math.PI / 2, 0, 0.35, 1, 1, 0.3),
  );
  add(
    "goldDark",
    torus(0.11, 0.035, 6, 16),
    under(deskCharm, 0, 0.002, -0.62, -Math.PI / 2, 0, 0),
  );

  // Left page block headings, toggled together with the left page.
  add(
    "leftEdges",
    box(0.014, BLOCK - 0.16, DEPTH - 0.25),
    transform(SPINE - HALF * 2 + 0.002, DESK_Y + BLOCK / 2, 0),
  );
  add(
    "leftEdges",
    box(HALF * 2 - 0.3, BLOCK - 0.2, 0.014),
    transform(SPINE - HALF, DESK_Y + BLOCK / 2, DEPTH / 2 + 0.002),
  );
  add(
    "leftEdges",
    box(HALF * 2 - 0.3, BLOCK - 0.2, 0.014),
    transform(SPINE - HALF, DESK_Y + BLOCK / 2, -DEPTH / 2 - 0.002),
  );

  return finish(parts);
}

/** Gold and dark-brass fittings on the rotating front cover. */
function buildCoverTrim(): {
  gold: THREE.BufferGeometry;
  goldDark: THREE.BufferGeometry;
} {
  const { parts, add } = createBatcher();
  const box = (w: number, h: number, d: number) =>
    new THREE.BoxGeometry(w, h, d);
  const cylinder = (rt: number, rb: number, h: number, s: number) =>
    new THREE.CylinderGeometry(rt, rb, h, s);
  const torus = (r: number, t: number, rs = 8, ts = 20) =>
    new THREE.TorusGeometry(r, t, rs, ts);
  const octahedron = (r: number) => new THREE.OctahedronGeometry(r, 0);

  for (const z of [-11, -4, 4, 11]) {
    add("gold", box(0.34, 0.05, 0.55), transform(0.06, 0.175, z));
  }
  for (const x of [1.8, 21.4]) {
    add("gold", box(1.6, 0.06, 0.3), transform(x, 0.175, DEPTH / 2 - 0.8));
  }

  const medallion = transform(HALF * 2 - 2.4, 0.205, 4);
  add("gold", cylinder(0.62, 0.62, 0.06, 24), medallion.clone());
  add(
    "goldDark",
    torus(0.4, 0.07, 8, 24),
    under(medallion, 0, 0.045, 0, -Math.PI / 2, 0, 0),
  );
  add("gold", octahedron(0.2), under(medallion, 0, 0.05, 0));

  const charm = transform(2.6, 0.2, 12.55);
  add(
    "gold",
    octahedron(0.42),
    under(charm, 0, 0, 0, Math.PI / 2, 0, 0.35, 1, 1, 0.28),
  );
  add(
    "gold",
    torus(0.11, 0.035, 6, 14),
    under(charm, 0, 0.001, -0.55, Math.PI / 2, 0, 0),
  );

  const corners: Array<[number, number]> = [
    [0.7, 0.7],
    [HALF * 2 - 0.7, 0.7],
    [0.7, DEPTH - 0.7],
    [HALF * 2 - 0.7, DEPTH - 0.7],
  ];
  for (const [x, z] of corners) {
    add("gold", box(1.5, 0.035, 1.5), transform(x, 0.172, z - DEPTH / 2));
  }

  return finish(parts) as {
    gold: THREE.BufferGeometry;
    goldDark: THREE.BufferGeometry;
  };
}

/**
 * The physical book and desk.
 *
 * The spread is two fixed page blocks (the left one fades in as the cover
 * turns). Only the front cover rotates around the spine; the village is a
 * separate world object that rises from the page surface.
 */
export default function Book({ progressRef }: { progressRef: ProgressRef }) {
  const cover = useRef<THREE.Group>(null);
  const leftPage = useRef<THREE.Mesh>(null);
  const leftExtras = useRef<THREE.Group>(null);
  const leftPageEdge = useRef<THREE.Mesh>(null);
  const leftPageMaterial = useRef<THREE.MeshStandardMaterial>(null);

  const textures = useMemo(() => {
    const cover = coverTexture();
    const paperSource = paperTexture();
    const leather = leatherTexture();
    const wood = woodTexture();
    const map = mapTexture();
    // The cover's 180° turn leaves the endpaper plane's +U axis pointing along
    // world -X and its +V axis along +Z. The endpaper mesh compensates with a
    // 180° in-plane rotation (see below), so the shared map texture needs no
    // mirroring or UV flipping.
    const endpaperMap = map;
    let page: THREE.Texture | null = paperSource;
    if (paperSource) {
      page = paperSource.clone();
      page.wrapS = THREE.RepeatWrapping;
      page.wrapT = THREE.RepeatWrapping;
      page.repeat.set(3, 2);
      page.needsUpdate = true;
    }
    let deskWood: THREE.Texture | null = wood;
    if (wood) {
      deskWood = wood.clone();
      deskWood.wrapS = THREE.RepeatWrapping;
      deskWood.wrapT = THREE.RepeatWrapping;
      // Fewer, larger repeats: 22×15 on a 220-unit desk turned the painted
      // grain into a visible wallpaper pattern.
      deskWood.repeat.set(12, 9);
      deskWood.needsUpdate = true;
    }
    return { cover, paper: page, paperSource, leather, deskWood, map, endpaperMap };
  }, []);

  const materials = useMemo(
    () => ({
      page: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.paper ?? undefined,
        roughness: 0.92,
      }),
      leftPage: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.paper ?? undefined,
        roughness: 0.92,
        transparent: true,
      }),
      leather: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.leather ?? undefined,
        roughness: 0.58,
      }),
      endpaper: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.endpaperMap ?? undefined,
        roughness: 0.86,
        side: THREE.DoubleSide,
      }),
      desk: new THREE.MeshStandardMaterial({
        color: "#d8b994",
        map: textures.deskWood ?? undefined,
        roughness: 0.82,
      }),
      coverFace: new THREE.MeshStandardMaterial({
        map: textures.cover ?? undefined,
        color: "#ffffff",
        roughness: 0.46,
        metalness: 0.06,
      }),
      // There is no environment map in the first paint, so full metalness
      // rendered every gold fitting near-black. Read as warm brass instead:
      // moderate metalness, softer roughness, a faint self-lit tint.
      gold: new THREE.MeshStandardMaterial({
        color: PALETTE.gold,
        roughness: 0.42,
        metalness: 0.3,
        emissive: new THREE.Color("#4a3517"),
        emissiveIntensity: 0.45,
      }),
      ink: new THREE.MeshStandardMaterial({
        color: PALETTE.graphite,
        roughness: 0.25,
      }),
      candle: new THREE.MeshStandardMaterial({
        color: "#f1e4c6",
        roughness: 0.9,
      }),
      flame: new THREE.MeshBasicMaterial({ color: "#ffd79a" }),
      paperProp: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        map: textures.paperSource ?? undefined,
        roughness: 0.95,
      }),
      pageShade: new THREE.MeshStandardMaterial({
        color: PALETTE.pageShade,
        roughness: 0.95,
      }),
      strap: new THREE.MeshStandardMaterial({
        color: PALETTE.leatherDeep,
        roughness: 0.52,
        metalness: 0.05,
      }),
      goldDark: new THREE.MeshStandardMaterial({
        color: "#8a6a33",
        roughness: 0.48,
        metalness: 0.35,
        emissive: new THREE.Color("#2e210c"),
        emissiveIntensity: 0.5,
      }),
      blossom: new THREE.MeshStandardMaterial({
        color: "#e79ab4",
        roughness: 0.85,
      }),
      blossomPale: new THREE.MeshStandardMaterial({
        color: "#f3cfd9",
        roughness: 0.88,
      }),
      stem: new THREE.MeshStandardMaterial({
        color: "#6f8258",
        roughness: 0.9,
      }),
      vase: new THREE.MeshStandardMaterial({
        color: "#cdd9d3",
        roughness: 0.34,
        metalness: 0.08,
      }),
      doily: new THREE.MeshStandardMaterial({
        color: "#f6efdf",
        roughness: 0.95,
      }),
      ribbon: new THREE.MeshStandardMaterial({
        color: "#b8566f",
        roughness: 0.74,
        side: THREE.DoubleSide,
      }),
      ribbonDeep: new THREE.MeshStandardMaterial({
        color: "#9c4460",
        roughness: 0.74,
        side: THREE.DoubleSide,
      }),
      coverViolet: new THREE.MeshStandardMaterial({
        color: "#7a5f8f",
        roughness: 0.7,
      }),
      coverRose: new THREE.MeshStandardMaterial({
        color: "#a86070",
        roughness: 0.7,
      }),
      coverSage: new THREE.MeshStandardMaterial({
        color: "#6f8a6a",
        roughness: 0.7,
      }),
    }),
    [textures],
  );

  const geometries = useMemo(() => buildStaticGeometries(), []);
  const coverTrim = useMemo(() => buildCoverTrim(), []);

  useEffect(
    () => () => {
      Object.values(geometries).forEach((geometry) => geometry.dispose());
      coverTrim.gold.dispose();
      coverTrim.goldDark.dispose();
      Object.values(materials).forEach((material) => material.dispose());
    },
    [geometries, coverTrim, materials],
  );

  useFrame(() => {
    const p = progressRef.current;
    if (cover.current) {
      const angle = coverAngleAt(p);
      cover.current.rotation.z = angle;
      // A rigid hinge at the page top leaves the almost-flat cover a fraction
      // of a unit above the page near the end of the turn. Its inside map then
      // covered the whole left half of the spread. Bed the cover down as it
      // opens so it rests beneath the left page block instead; closed poses
      // (p = 0 and p = 1) are unchanged.
      const openAmount = Math.min(1, angle / Math.PI);
      cover.current.position.y = PAGE_TOP - 0.46 * openAmount * openAmount;
    }
    const reveal = groundRevealAt(p);
    if (leftPageMaterial.current) {
      leftPageMaterial.current.opacity = reveal;
      leftPageMaterial.current.depthWrite = reveal > 0.5;
    }
    if (leftPage.current) leftPage.current.visible = reveal > 0.001;
    if (leftExtras.current) leftExtras.current.visible = reveal > 0.001;
    if (leftPageEdge.current) leftPageEdge.current.visible = reveal > 0.001;
  });

  return (
    <group>
      {/* Desk: large enough that its edges sit outside every shot */}
      <mesh
        geometry={geometries.desk}
        material={materials.desk}
        receiveShadow
      />

      {/* Leather case: bottom board and rounded spine of the tome */}
      <mesh
        geometry={geometries.leather}
        material={materials.leather}
        castShadow
        receiveShadow
      />

      {/* Closed book page block: a substantial cream stack */}
      <mesh
        geometry={geometries.page}
        material={materials.page}
        castShadow
        receiveShadow
      />

      {/* Fore-edge page stripes, head/tail edges and desk paper stacks */}
      <mesh
        geometry={geometries.paperProp}
        material={materials.paperProp}
        receiveShadow
      />

      {/* Grooves catching light, worn-book page blocks and the doily ring */}
      <mesh
        geometry={geometries.pageShade}
        material={materials.pageShade}
        castShadow
        receiveShadow
      />

      {/* Left page block, revealed with the cover. It spans from the
          open cover's far edge back to the spine. */}
      <mesh
        ref={leftPage}
        position={[SPINE - HALF, PAGE_TOP - BLOCK / 2, 0]}
        material={materials.leftPage}
        receiveShadow
        visible={false}
      >
        <boxGeometry args={[HALF * 2, BLOCK, DEPTH]} />
      </mesh>
      {/* Left page fore-edge and head */}
      <group ref={leftExtras} visible={false}>
        <mesh
          ref={leftPageEdge}
          geometry={geometries.leftEdges}
          material={materials.paperProp}
        />
      </group>

      {/* Front cover, hinged at the spine. Extends +x while closed. */}
      <group ref={cover} position={[SPINE, PAGE_TOP, 0]}>
        <mesh position={[HALF, 0.08, 0]} material={materials.leather} castShadow>
          <boxGeometry args={[HALF * 2 + 0.5, 0.16, DEPTH + 0.5]} />
        </mesh>
        {/* Printed cover face, lifted clear of the board to avoid z-fighting */}
        <mesh position={[HALF, 0.166, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[HALF * 2 - 0.5, DEPTH - 0.5]} />
          <primitive object={materials.coverFace} attach="material" />
        </mesh>
        {/* Inside cover: the gold map endpaper. Faces down while closed and
            becomes the left endpaper once the cover has turned over. It sits
            below the open page stack; the old polygon offset pulled it in
            front of the raised village page and painted the whole left half
            of the spread with the map while the book was open. */}
        <mesh
          position={[HALF, -0.012, 0]}
          rotation={[Math.PI / 2, 0, Math.PI]}
          material={materials.endpaper}
        >
          <planeGeometry args={[HALF * 2 - 0.6, DEPTH - 0.6]} />
        </mesh>
        {/* Raised gold spine bands, clasps, medallion, charm and corner caps */}
        <mesh
          geometry={coverTrim.gold}
          material={materials.gold}
          castShadow
        />
        <mesh geometry={coverTrim.goldDark} material={materials.goldDark} />
        {/* Leather strap closing the tome, held by a brass medallion */}
        <mesh position={[HALF + 0.2, 0.182, 4]} material={materials.strap} castShadow>
          <boxGeometry args={[HALF * 2 - 0.4, 0.045, 1.1]} />
        </mesh>
        {/* Bookmark ribbon running over the fore-edge, with a star charm */}
        <mesh
          position={[2.6, 0.178, 7.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.ribbon}
        >
          <planeGeometry args={[0.7, 8.6]} />
        </mesh>
        <mesh
          position={[2.6, 0.188, 11.6]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.ribbonDeep}
        >
          <planeGeometry args={[0.7, 1.6]} />
        </mesh>
      </group>

      {/* Desk props, baked into one geometry per material. */}
      <mesh geometry={geometries.gold} material={materials.gold} />
      <mesh
        geometry={geometries.goldDark}
        material={materials.goldDark}
        castShadow
      />
      <mesh geometry={geometries.ink} material={materials.ink} castShadow />
      <mesh geometry={geometries.doily} material={materials.doily} />
      <mesh geometry={geometries.vase} material={materials.vase} castShadow />
      <mesh geometry={geometries.stem} material={materials.stem} />
      <mesh geometry={geometries.blossom} material={materials.blossom} />
      <mesh
        geometry={geometries.blossomPale}
        material={materials.blossomPale}
      />
      <mesh
        geometry={geometries.candle}
        material={materials.candle}
        castShadow
      />
      <mesh geometry={geometries.flame} material={materials.flame} />
      <mesh geometry={geometries.ribbon} material={materials.ribbon} />
      <mesh geometry={geometries.ribbonDeep} material={materials.ribbonDeep} />
      <mesh geometry={geometries.coverViolet} material={materials.coverViolet} />
      <mesh geometry={geometries.coverRose} material={materials.coverRose} />
      <mesh geometry={geometries.coverSage} material={materials.coverSage} />
    </group>
  );
}
