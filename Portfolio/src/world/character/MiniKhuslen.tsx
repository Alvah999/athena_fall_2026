"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import type { Landmark } from "@/data/landmarks";
import { clamp, damp, smoothstep } from "@/lib/motion";
import type { ActiveDialogue, ProgressRef } from "@/types/journey";
import { BOOK } from "@/world/config";
import {
  PATH_LENGTH,
  characterT,
  sampleCharacter,
} from "@/world/character/characterPath";
import { characterPresenceAt } from "@/world/timeline";
import { knitTexture } from "@/world/assets/proceduralTextures";

export type MiniKhuslenProps = {
  progressRef: ProgressRef;
  focus: Landmark | null;
  /** Capture mode freezes blink, idle sway and gesture oscillation. */
  animateAmbient?: boolean;
  /** Live conversation anchored above her head. */
  dialogue?: ActiveDialogue | null;
  onDialogueReply?: (replyId: string) => void;
  /** Capture / plain: hide reply chips in the world bubble. */
  hideDialogueReplies?: boolean;
};
type Props = MiniKhuslenProps;

/* ------------------------------------------------------------------ palette */

const SKIN = "#f7ddd0";
const SKIN_SHADE = "#ecc7b7";
const HAIR = "#83563a";
const HAIR_DEEP = "#5f3d28";
const HAIR_LIGHT = "#a57750";
const HAIR_SHEEN = "#c79b70";
const CARDIGAN = "#eaa6bd";
const CARDIGAN_DARK = "#cf7fa1";
const SKIRT = "#d46b8d";
const SKIRT_STRIPE = "#f6e7d4";
const BLOUSE = "#fbf2e6";
const RIBBON = "#e792b2";
const RIBBON_DEEP = "#c96b92";
const SOCK = "#f4ead9";
const SOCK_SHADE = "#e4d6c0";
const SHOE = "#5c3928";
const SHOE_DARK = "#42281b";
const GOLD = "#dda94f";
const GOLD_DEEP = "#a97c31";
const EYE_WHITE = "#fdf8f3";
const IRIS = "#8a4631";
const IRIS_DEEP = "#5c2c1e";
const PUPIL = "#241310";
const LASH = "#2b1710";
const BROW = "#4a2b1a";
const MOUTH = "#b25d68";
const BLUSH = "#ee9aac";

const SKIRT_TOP_R = 0.185;
const SKIRT_BOTTOM_R = 0.318;
const SKIRT_HEIGHT = 0.27;
const SKIRT_PLEATS = 14;
const SKIRT_SEGMENTS = 56;
const SKIRT_Y = 0.67;

const GOLD_LIFT = (color: THREE.ColorRepresentation, k: number) =>
  new THREE.Color(color).multiplyScalar(k);

/* ------------------------------------------------------- pure pose helpers */

/**
 * Capture mode must not depend on traversal history. Gait amount and turn lean
 * are derived straight from the path at p, never from damped frame state, so
 * arriving at a checkpoint from either direction yields the identical pose.
 */
const GAIT_EPS = 0.002;

export function captureWalk(progress: number): number {
  const a = clamp(progress - GAIT_EPS);
  const b = clamp(progress + GAIT_EPS);
  const slope =
    ((characterT(b) - characterT(a)) * PATH_LENGTH) / Math.max(b - a, 1e-6);
  return clamp(Math.abs(slope) / 2.2);
}

/**
 * 0..1 goodbye gesture, shared with the GLB avatar so both stand-ins wave at
 * the same story beats. `focused` adds the landmark greeting on top.
 */
export function storyWaveAt(progress: number, focused: boolean): number {
  const exitWave =
    smoothstep(0.868, 0.9, progress) *
    (1 - smoothstep(0.925, 0.955, progress));
  return Math.max(exitWave, focused ? 1 : 0);
}

const HEADING_EPS = 0.0015;

function headingSlope(progress: number): number {
  const a = sampleCharacter(clamp(progress - HEADING_EPS)).heading;
  const b = sampleCharacter(clamp(progress + HEADING_EPS)).heading;
  const d = b - a;
  return Math.atan2(Math.sin(d), Math.cos(d));
}

function createMaterials() {
  const knit = knitTexture();
  return {
    skin: new THREE.MeshStandardMaterial({
      color: SKIN,
      roughness: 0.62,
      emissive: GOLD_LIFT(SKIN, 0.055),
    }),
    skinShade: new THREE.MeshStandardMaterial({
      color: SKIN_SHADE,
      roughness: 0.68,
      emissive: GOLD_LIFT(SKIN_SHADE, 0.035),
    }),
    hair: new THREE.MeshStandardMaterial({
      color: HAIR,
      roughness: 0.46,
      emissive: GOLD_LIFT(HAIR, 0.32),
    }),
    hairDeep: new THREE.MeshStandardMaterial({
      color: HAIR_DEEP,
      roughness: 0.52,
      emissive: GOLD_LIFT(HAIR_DEEP, 0.27),
    }),
    // Base tone for the cap between the clumps: darker than the strands so it
    // reads as roots/shadow, but not deep enough to punch a hole in the mass.
    hairRoot: new THREE.MeshStandardMaterial({
      color: "#74492f",
      roughness: 0.58,
      // The crown sits in the clumps' own shadow at the default camera, so the
      // cap needs a stronger lift than the tubes to avoid a dark hole.
      emissive: GOLD_LIFT("#74492f", 0.5),
    }),
    hairLight: new THREE.MeshStandardMaterial({
      color: HAIR_LIGHT,
      roughness: 0.4,
      emissive: GOLD_LIFT(HAIR_LIGHT, 0.32),
    }),
    hairSheen: new THREE.MeshStandardMaterial({
      color: HAIR_SHEEN,
      roughness: 0.34,
      emissive: GOLD_LIFT(HAIR_SHEEN, 0.32),
    }),
    cardigan: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: knit ?? undefined,
      roughness: 0.94,
      emissive: GOLD_LIFT(CARDIGAN, 0.1),
    }),
    cardiganDark: new THREE.MeshStandardMaterial({
      color: CARDIGAN_DARK,
      roughness: 0.95,
      emissive: GOLD_LIFT(CARDIGAN_DARK, 0.1),
    }),
    skirt: new THREE.MeshStandardMaterial({
      color: SKIRT,
      roughness: 0.88,
      side: THREE.DoubleSide,
      emissive: GOLD_LIFT(SKIRT, 0.12),
    }),
    stripe: new THREE.MeshStandardMaterial({
      color: SKIRT_STRIPE,
      roughness: 0.9,
      side: THREE.DoubleSide,
      emissive: GOLD_LIFT(SKIRT_STRIPE, 0.05),
    }),
    blouse: new THREE.MeshStandardMaterial({
      color: BLOUSE,
      roughness: 0.9,
      emissive: GOLD_LIFT(BLOUSE, 0.06),
    }),
    ribbon: new THREE.MeshStandardMaterial({
      color: RIBBON,
      roughness: 0.66,
      emissive: GOLD_LIFT(RIBBON, 0.12),
    }),
    ribbonDeep: new THREE.MeshStandardMaterial({
      color: RIBBON_DEEP,
      roughness: 0.7,
      emissive: GOLD_LIFT(RIBBON_DEEP, 0.1),
    }),
    sock: new THREE.MeshStandardMaterial({
      color: SOCK,
      roughness: 0.96,
      emissive: GOLD_LIFT(SOCK, 0.05),
    }),
    sockShade: new THREE.MeshStandardMaterial({
      color: SOCK_SHADE,
      roughness: 0.96,
      emissive: GOLD_LIFT(SOCK_SHADE, 0.04),
    }),
    shoe: new THREE.MeshStandardMaterial({
      color: SHOE,
      roughness: 0.4,
      emissive: GOLD_LIFT(SHOE, 0.09),
    }),
    shoeDark: new THREE.MeshStandardMaterial({
      color: SHOE_DARK,
      roughness: 0.5,
      emissive: GOLD_LIFT(SHOE_DARK, 0.06),
    }),
    gold: new THREE.MeshStandardMaterial({
      color: GOLD,
      roughness: 0.32,
      metalness: 0.45,
      emissive: GOLD_LIFT(GOLD_DEEP, 0.28),
    }),
    eyeWhite: new THREE.MeshStandardMaterial({
      color: EYE_WHITE,
      roughness: 0.28,
      emissive: GOLD_LIFT(EYE_WHITE, 0.09),
    }),
    iris: new THREE.MeshStandardMaterial({
      color: IRIS,
      roughness: 0.32,
      emissive: GOLD_LIFT(IRIS, 0.16),
    }),
    irisDeep: new THREE.MeshStandardMaterial({
      color: IRIS_DEEP,
      roughness: 0.36,
      emissive: GOLD_LIFT(IRIS_DEEP, 0.12),
    }),
    pupil: new THREE.MeshStandardMaterial({
      color: PUPIL,
      roughness: 0.24,
      emissive: GOLD_LIFT(PUPIL, 0.05),
    }),
    highlight: new THREE.MeshBasicMaterial({ color: "#fffaf2" }),
    lash: new THREE.MeshStandardMaterial({ color: LASH, roughness: 0.7 }),
    brow: new THREE.MeshStandardMaterial({
      color: BROW,
      roughness: 0.72,
      emissive: GOLD_LIFT(BROW, 0.08),
    }),
    mouth: new THREE.MeshStandardMaterial({ color: MOUTH, roughness: 0.6 }),
    blush: new THREE.MeshBasicMaterial({
      color: BLUSH,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  };
}

type Mats = ReturnType<typeof createMaterials>;

/* --------------------------------------------------------------- geometry */

type P = [number, number, number];

/**
 * Tube that narrows towards the tip. Three's TubeGeometry has a fixed radius;
 * real hair locks end in a wisp, not a rounded rope. Frames are supplied by the
 * curve so the profile stays smooth through the S bends of the cascade.
 */
function taperedTube(
  points: P[],
  radius: number,
  taper: number,
  segments = 26,
  radial = 8,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    // Slight root swell, then a long fine taper to a near-point.
    const profile =
      (1 - taper * Math.pow(t, 1.35)) * (1 + 0.12 * Math.sin(Math.PI * t) * (1 - t));
    const r = Math.max(0.002, radius * profile);
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];
    for (let j = 0; j < radial; j += 1) {
      const angle = (j / radial) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = cos * normal.x + sin * binormal.x;
      const ny = cos * normal.y + sin * binormal.y;
      const nz = cos * normal.z + sin * binormal.z;
      positions.push(point.x + r * nx, point.y + r * ny, point.z + r * nz);
      normals.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j;
      const d = (i + 1) * radial + ((j + 1) % radial);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

/** A wavy hair lock built as a tapering tube along a Catmull-Rom curve. */
function Lock({
  points,
  radius,
  material,
  tip = true,
  tipScale = 1.3,
  taper = 0.78,
}: {
  points: P[];
  radius: number;
  material: THREE.Material;
  tip?: boolean;
  tipScale?: number;
  taper?: number;
}) {
  const key = points.map((point) => point.join(",")).join("|");
  const geometry = useMemo(
    () => taperedTube(points, radius, taper),
    [key, radius, taper], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const tipGeometry = useMemo(
    () => new THREE.SphereGeometry(radius * tipScale, 10, 8),
    [radius, tipScale],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => tipGeometry.dispose(), [tipGeometry]);
  const last = points[points.length - 1];
  return (
    <group>
      <mesh geometry={geometry} material={material} castShadow />
      {tip && taper < 0.35 ? (
        <mesh geometry={tipGeometry} material={material} position={last} />
      ) : null}
    </group>
  );
}

function skirtRadius(t: number, angle: number): number {
  const base = SKIRT_TOP_R + (SKIRT_BOTTOM_R - SKIRT_TOP_R) * Math.pow(t, 0.92);
  return base + Math.cos(angle * SKIRT_PLEATS) * (0.009 + t * 0.03);
}

/**
 * Hair cap with broad radial waves. A plain partial sphere reads as one smooth
 * balloon from behind; displacing the shell with two low-frequency waves gives
 * the volume an irregular, strand-led surface even between the crown locks.
 */
function buildHairCapGeometry() {
  const geometry = new THREE.SphereGeometry(
    0.315,
    44,
    30,
    Math.PI / 2 + 0.72,
    Math.PI * 2 - 1.44,
    0,
    Math.PI * 0.72,
  );
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    const length = vertex.length() || 1;
    const x = vertex.x / length;
    const y = vertex.y / length;
    const z = vertex.z / length;
    const wave =
      1 +
      0.045 * Math.sin(x * 7 + y * 5) +
      0.033 * Math.sin(z * 9 - y * 5.5) +
      0.02 * Math.sin((x + z) * 13);
    vertex.multiplyScalar(wave);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildSkirtGeometry() {
  const rows = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    const t = row / (rows - 1);
    for (let seg = 0; seg < SKIRT_SEGMENTS; seg += 1) {
      const angle = (seg / SKIRT_SEGMENTS) * Math.PI * 2;
      const radius = skirtRadius(t, angle);
      positions.push(
        Math.cos(angle) * radius,
        -SKIRT_HEIGHT * t,
        Math.sin(angle) * radius,
      );
      uvs.push(seg / SKIRT_SEGMENTS, t);
    }
  }
  for (let row = 0; row < rows - 1; row += 1) {
    for (let seg = 0; seg < SKIRT_SEGMENTS; seg += 1) {
      const a = row * SKIRT_SEGMENTS + seg;
      const b = row * SKIRT_SEGMENTS + ((seg + 1) % SKIRT_SEGMENTS);
      const c = (row + 1) * SKIRT_SEGMENTS + seg;
      const d = (row + 1) * SKIRT_SEGMENTS + ((seg + 1) % SKIRT_SEGMENTS);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildStripeGeometry(tCentre: number, half: number) {
  const rows = 2;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rows; row += 1) {
    const t = tCentre + (row === 0 ? -half : half);
    for (let seg = 0; seg < SKIRT_SEGMENTS; seg += 1) {
      const angle = (seg / SKIRT_SEGMENTS) * Math.PI * 2;
      const radius = skirtRadius(t, angle) + 0.0035;
      positions.push(
        Math.cos(angle) * radius,
        -SKIRT_HEIGHT * t,
        Math.sin(angle) * radius,
      );
    }
  }
  for (let seg = 0; seg < SKIRT_SEGMENTS; seg += 1) {
    const a = seg;
    const b = (seg + 1) % SKIRT_SEGMENTS;
    const c = SKIRT_SEGMENTS + seg;
    const d = SKIRT_SEGMENTS + ((seg + 1) % SKIRT_SEGMENTS);
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------- hair */

type LockTone = "hair" | "deep" | "light" | "sheen";
type LockSpec = { points: P[]; radius: number; tone: LockTone };

/**
 * Long cascades authored on the +x side and mirrored. Compact tuples keep the
 * whole wave readable: root X/Z, outward spread, drop, lateral wave, phase,
 * tube radius and tone. Adjacent locks use different phases and lengths so the
 * silhouette scallops instead of hanging as a few smooth ropes.
 */
type FallSpec = [
  rootX: number,
  rootZ: number,
  spread: number,
  drop: number,
  wave: number,
  phase: number,
  radius: number,
  tone: LockTone,
];

const BACK_FALLS: FallSpec[] = [
  // Alternating tones and uneven lengths split the back into readable clumps:
  // a uniformly coloured curtain of equal tubes reads as one brown slab.
  [0.018, -0.252, 0.045, 0.38, 0.018, 0.2, 0.044, "hair"],
  [0.052, -0.272, 0.105, 0.58, 0.032, 1.0, 0.058, "deep"],
  [0.088, -0.284, 0.175, 0.70, 0.046, 1.9, 0.068, "hair"],
  [0.124, -0.278, 0.245, 0.80, 0.058, 2.7, 0.070, "light"],
  [0.158, -0.266, 0.295, 0.88, 0.068, 3.5, 0.068, "hair"],
  [0.190, -0.246, 0.300, 0.86, 0.074, 4.2, 0.062, "deep"],
  [0.218, -0.222, 0.260, 0.76, 0.066, 4.9, 0.056, "hair"],
  [0.240, -0.194, 0.185, 0.64, 0.050, 5.5, 0.048, "light"],
  [0.072, -0.288, 0.145, 0.62, 0.032, 0.6, 0.030, "sheen"],
  [0.112, -0.282, 0.215, 0.72, 0.044, 1.6, 0.028, "light"],
  [0.148, -0.272, 0.270, 0.80, 0.054, 2.4, 0.030, "sheen"],
  [0.184, -0.256, 0.270, 0.80, 0.058, 3.2, 0.026, "light"],
  [0.212, -0.234, 0.230, 0.70, 0.054, 4.0, 0.026, "sheen"],
  [0.060, -0.264, 0.085, 0.50, 0.024, 4.6, 0.046, "deep"],
];

const BACK_LOCKS: LockSpec[] = BACK_FALLS.map(
  ([rootX, rootZ, spread, drop, wave, phase, radius, tone]) => {
    const points: P[] = [];
    for (let i = 0; i < 7; i += 1) {
      const t = i / 6;
      // Two harmonics: a broad S wave plus a tighter curl toward the tip, so
      // the silhouette scallops instead of hanging as a smooth rope.
      const sway =
        Math.sin(phase + t * Math.PI * 1.7) * wave * t +
        Math.sin(phase * 1.7 + t * Math.PI * 3.1) * wave * 0.5 * t * t;
      points.push([
        rootX + spread * Math.pow(t, 0.9) + sway,
        -0.02 - drop * t + Math.sin(phase + t * Math.PI) * 0.014 * t,
        rootZ - 0.05 * t * t + Math.cos(phase * 1.3 + t * Math.PI * 1.4) * 0.03 * t,
      ]);
    }
    return { points, radius, tone };
  },
);

/**
 * Waves lying over the back of the head, generated on the hair-cap ellipsoid
 * so the tubes sit proud of the surface instead of sinking inside it. Without
 * them the cap reads as one smooth chestnut balloon above the cascades in
 * behind-the-character shots.
 */
type CrownSpec = {
  phase: number;
  startAz: number;
  endAz: number;
  startPolar: number;
  endPolar: number;
  wave: number;
  radius: number;
  tone: LockTone;
};

const CROWN_CENTRE: P = [0, 0.03, -0.01];
// Radii sit just proud of the displaced hair-cap shell, so the crown waves
// read as strands on the dome instead of sinking into a smooth balloon.
const CROWN_RADII: P = [0.354, 0.356, 0.36];

function buildCrown(spec: CrownSpec): P[] {
  const points: P[] = [];
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const az =
      spec.startAz +
      (spec.endAz - spec.startAz) * t +
      Math.sin(spec.phase + t * Math.PI * 2.2) * spec.wave * t;
    const polar =
      spec.startPolar +
      (spec.endPolar - spec.startPolar) * t +
      Math.cos(spec.phase * 1.4 + t * Math.PI * 2) * spec.wave * 0.8 * t;
    const sinPolar = Math.sin(polar);
    const cosPolar = Math.cos(polar);
    points.push([
      CROWN_CENTRE[0] + sinPolar * Math.sin(az) * CROWN_RADII[0],
      CROWN_CENTRE[1] + cosPolar * CROWN_RADII[1],
      CROWN_CENTRE[2] - sinPolar * Math.cos(az) * CROWN_RADII[2],
    ]);
  }
  return points;
}

const CROWN_SPECS: CrownSpec[] = [
  // Central-back strands first: the crown seam at azimuth 0 is the spot the
  // capture camera sees most, and open coverage there read as a smooth dome.
  // Fewer, thicker waves carry further than many hairline tubes at game scale.
  { phase: 0.7, startAz: 0.03, endAz: 0.42, startPolar: 0.12, endPolar: 1.45, wave: 0.09, radius: 0.036, tone: "hair" },
  { phase: 3.9, startAz: 0.09, endAz: 0.55, startPolar: 0.35, endPolar: 1.52, wave: 0.08, radius: 0.032, tone: "light" },
  { phase: 1.6, startAz: 0.16, endAz: 0.62, startPolar: 0.55, endPolar: 1.5, wave: 0.07, radius: 0.03, tone: "deep" },
  { phase: 4.7, startAz: 0.24, endAz: 0.95, startPolar: 0.15, endPolar: 1.3, wave: 0.1, radius: 0.04, tone: "hair" },
  { phase: 0.2, startAz: 0.3, endAz: 1.1, startPolar: 0.3, endPolar: 1.2, wave: 0.09, radius: 0.034, tone: "hair" },
  { phase: 2.0, startAz: 0.42, endAz: 1.3, startPolar: 0.5, endPolar: 1.55, wave: 0.1, radius: 0.03, tone: "light" },
  { phase: 2.8, startAz: 0.55, endAz: 1.35, startPolar: 0.12, endPolar: 0.95, wave: 0.08, radius: 0.034, tone: "hair" },
  { phase: 5.0, startAz: 0.65, endAz: 1.4, startPolar: 0.75, endPolar: 1.5, wave: 0.08, radius: 0.028, tone: "sheen" },
];

const BACK_CROWN: LockSpec[] = CROWN_SPECS.map((spec) => ({
  points: buildCrown(spec),
  radius: spec.radius,
  tone: spec.tone,
}));

/**
 * The parametric crown waves all leave the pole steeply, so a round patch of
 * the cap stayed bare at the upper back and read as a smooth disc behind the
 * bows. These shallow cover locks lie over that patch on the exposed shell
 * radius, breaking it into shadowed gaps; authored on +x and mirrored.
 */
const BACK_CROWN_COVER: LockSpec[] = [
  {
    tone: "hair",
    radius: 0.052,
    points: [
      [0.02, 0.33, -0.1],
      [0.06, 0.27, -0.22],
      [0.13, 0.14, -0.3],
      [0.18, 0.0, -0.31],
      [0.2, -0.14, -0.29],
    ],
  },
  {
    tone: "light",
    radius: 0.042,
    points: [
      [0.12, 0.3, -0.16],
      [0.17, 0.22, -0.24],
      [0.21, 0.08, -0.28],
      [0.24, -0.06, -0.27],
    ],
  },
  {
    tone: "deep",
    radius: 0.036,
    points: [
      [0.18, 0.26, -0.17],
      [0.22, 0.16, -0.23],
      [0.25, 0.02, -0.26],
      [0.26, -0.12, -0.25],
    ],
  },
];

/** Face-framing swept locks from the centre part, authored on +x. */
const FRONT_LOCKS: LockSpec[] = [
  {
    tone: "hair",
    radius: 0.06,
    points: [
      [0.02, 0.33, 0.15],
      [0.1, 0.3, 0.22],
      [0.2, 0.18, 0.24],
      [0.26, 0.02, 0.19],
      [0.29, -0.12, 0.12],
      [0.28, -0.24, 0.06],
    ],
  },
  {
    tone: "light",
    radius: 0.028,
    points: [
      [0.03, 0.3, 0.2],
      [0.08, 0.24, 0.26],
      [0.14, 0.1, 0.26],
      [0.18, -0.05, 0.2],
      [0.2, -0.18, 0.13],
    ],
  },
  {
    tone: "hair",
    radius: 0.05,
    points: [
      [0.06, 0.31, 0.08],
      [0.18, 0.28, 0.1],
      [0.27, 0.18, 0.06],
      [0.3, 0.04, 0.0],
      [0.29, -0.09, -0.04],
    ],
  },
  {
    tone: "sheen",
    radius: 0.042,
    points: [
      [0.0, 0.35, 0.08],
      [0.1, 0.36, 0.03],
      [0.2, 0.32, -0.03],
      [0.27, 0.24, -0.08],
    ],
  },
];

/**
 * Broad side curls authored explicitly, because the parametric cascades can
 * only spread outward: they cannot curl back in at the tip. These give the
 * silhouette the reference's wide S-shaped masses beside the skirt instead of
 * a straight curtain of tubes.
 */
const SIDE_CURLS: LockSpec[] = [
  {
    tone: "hair",
    radius: 0.075,
    points: [
      [0.2, 0.1, -0.16],
      [0.31, 0.0, -0.2],
      [0.39, -0.16, -0.21],
      [0.44, -0.34, -0.2],
      [0.42, -0.5, -0.17],
      [0.46, -0.64, -0.12],
      [0.4, -0.76, -0.08],
    ],
  },
  {
    tone: "deep",
    radius: 0.065,
    points: [
      [0.14, 0.08, -0.22],
      [0.24, -0.04, -0.26],
      [0.32, -0.2, -0.25],
      [0.36, -0.36, -0.2],
      [0.31, -0.5, -0.16],
      [0.34, -0.62, -0.1],
      [0.27, -0.7, -0.06],
    ],
  },
  {
    tone: "light",
    radius: 0.026,
    points: [
      [0.24, 0.02, -0.18],
      [0.33, -0.1, -0.2],
      [0.39, -0.26, -0.19],
      [0.41, -0.42, -0.15],
      [0.38, -0.56, -0.1],
    ],
  },
  {
    tone: "deep",
    radius: 0.04,
    points: [
      [0.09, -0.02, -0.24],
      [0.2, -0.16, -0.27],
      [0.26, -0.3, -0.24],
      [0.24, -0.42, -0.2],
    ],
  },
];

const toneMaterial = (mats: Mats, tone: LockTone) => {
  if (tone === "deep") return mats.hairDeep;
  if (tone === "light") return mats.hairLight;
  if (tone === "sheen") return mats.hairSheen;
  return mats.hair;
};

/* -------------------------------------------------------------------- eye */

function Eye({
  side,
  mats,
  groupRef,
}: {
  side: -1 | 1;
  mats: Mats;
  groupRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group ref={groupRef} position={[side * 0.105, 0.035, 0.258]}>
      {/* sclera */}
      <mesh material={mats.eyeWhite} scale={[1, 1.22, 0.34]}>
        <sphereGeometry args={[0.072, 20, 16]} />
      </mesh>
      {/* warm iris + pupil + catchlights */}
      <mesh
        material={mats.iris}
        position={[0, -0.006, 0.02]}
        scale={[1, 1.1, 0.3]}
      >
        <sphereGeometry args={[0.056, 18, 14]} />
      </mesh>
      <mesh
        material={mats.irisDeep}
        position={[0, -0.008, 0.031]}
        scale={[1, 1.06, 0.24]}
      >
        <sphereGeometry args={[0.036, 14, 12]} />
      </mesh>
      <mesh
        material={mats.pupil}
        position={[0, -0.006, 0.038]}
        scale={[1, 1.12, 0.2]}
      >
        <sphereGeometry args={[0.026, 12, 10]} />
      </mesh>
      <mesh material={mats.highlight} position={[-0.019, 0.022, 0.05]}>
        <sphereGeometry args={[0.013, 8, 8]} />
      </mesh>
      <mesh material={mats.highlight} position={[0.016, -0.018, 0.047]}>
        <sphereGeometry args={[0.006, 6, 6]} />
      </mesh>
      {/* heavy upper lid hood + lash line for the half-lidded tsundere look */}
      <mesh
        material={mats.skinShade}
        position={[0, 0.083, 0.004]}
        scale={[1.18, 0.56, 0.5]}
      >
        <sphereGeometry args={[0.075, 16, 12]} />
      </mesh>
      <mesh
        material={mats.lash}
        position={[0, 0.05, 0.043]}
        rotation={[0, 0, side * 0.05]}
      >
        <boxGeometry args={[0.152, 0.014, 0.012]} />
      </mesh>
      <mesh
        material={mats.lash}
        position={[side * 0.075, 0.066, 0.04]}
        rotation={[0, 0, side * 0.42]}
      >
        <boxGeometry args={[0.05, 0.012, 0.01]} />
      </mesh>
      <mesh
        material={mats.brow}
        position={[0, 0.158, 0.006]}
        rotation={[0, 0, side * 0.3]}
      >
        <boxGeometry args={[0.115, 0.018, 0.012]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------- bows */

function HairBow({ side, mats }: { side: -1 | 1; mats: Mats }) {
  return (
    <group
      // Pushed behind the cap's widest slice and out to the temple, so both
      // bows break the hair silhouette from behind as well as from the front.
      position={[side * 0.315, 0.33, -0.1]}
      rotation={[0.16, side * 0.42, side * -0.22]}
    >
      <mesh
        material={mats.ribbon}
        position={[side * 0.085, 0.045, 0]}
        rotation={[0, 0, side * 0.38]}
        scale={[1.42, 0.72, 0.5]}
      >
        <sphereGeometry args={[0.105, 16, 12]} />
      </mesh>
      <mesh
        material={mats.ribbonDeep}
        position={[-side * 0.078, -0.002, 0.012]}
        rotation={[0, 0, -side * 0.38]}
        scale={[1.3, 0.68, 0.46]}
      >
        <sphereGeometry args={[0.088, 14, 10]} />
      </mesh>
      <mesh material={mats.ribbonDeep} position={[0, 0.005, 0.028]}>
        <sphereGeometry args={[0.038, 10, 8]} />
      </mesh>
      <mesh
        material={mats.ribbon}
        position={[side * 0.02, -0.155, -0.005]}
        rotation={[0, 0, side * 0.22]}
      >
        <boxGeometry args={[0.06, 0.19, 0.024]} />
      </mesh>
      <mesh
        material={mats.ribbonDeep}
        position={[-side * 0.028, -0.14, 0.004]}
        rotation={[0, 0, -side * 0.14]}
      >
        <boxGeometry args={[0.048, 0.16, 0.022]} />
      </mesh>
    </group>
  );
}

/* --------------------------------------------------------------- component */

export function MiniKhuslenProcedural({
  progressRef,
  focus,
  animateAmbient = true,
  dialogue = null,
}: Props) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const hairBack = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const skirt = useRef<THREE.Group>(null);
  const eyeL = useRef<THREE.Group>(null);
  const eyeR = useRef<THREE.Group>(null);

  const phase = useRef(0);
  const walk = useRef(0);
  const lastDistance = useRef(0);
  const headYaw = useRef(0);
  const torsoYaw = useRef(0);
  const hairLag = useRef(0);
  const turnLean = useRef(0);
  const lastHeading = useRef<number | null>(null);
  const wave = useRef(0);
  const blinkAt = useRef(2.4);
  const blinkPhase = useRef(0);
  const elapsed = useRef(0);

  const mats = useMemo(createMaterials, []);
  useEffect(
    () => () => {
      Object.values(mats).forEach((material) => material.dispose());
    },
    [mats],
  );

  const skirtGeometry = useMemo(buildSkirtGeometry, []);
  const stripeLow = useMemo(() => buildStripeGeometry(0.8, 0.038), []);
  const stripeHigh = useMemo(() => buildStripeGeometry(0.9, 0.038), []);
  const hairCapGeometry = useMemo(buildHairCapGeometry, []);
  useEffect(
    () => () => {
      skirtGeometry.dispose();
      stripeLow.dispose();
      stripeHigh.dispose();
      hairCapGeometry.dispose();
    },
    [skirtGeometry, stripeLow, stripeHigh, hairCapGeometry],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const p = progressRef.current;
    const presence = characterPresenceAt(p);
    const sample = sampleCharacter(p);
    const distance = characterT(p) * PATH_LENGTH;

    /* --- root: position and heading are a pure function of p --- */
    if (root.current) {
      root.current.visible = presence > 0.012;
      root.current.scale.setScalar(Math.max(presence, 0.0001));
      root.current.position.set(
        sample.x,
        BOOK.villageY - (1 - presence) * 0.9,
        sample.z,
      );
      root.current.rotation.y = sample.heading;
    }

    /* --- gait from travelled distance --- */
    const travelled = distance - lastDistance.current;
    lastDistance.current = distance;
    if (animateAmbient) {
      const speed = Math.abs(travelled) / Math.max(delta, 1 / 120);
      walk.current = damp(walk.current, clamp(speed / 2.2), 7, delta);
    } else {
      // Pure capture pose: no damping history across frames or checkpoints.
      walk.current = captureWalk(p);
    }
    if (walk.current < 0.002) walk.current = 0;
    // Absolute phase keeps the stride pose a function of p alone.
    phase.current = (distance / 0.42) * Math.PI;

    const w = walk.current;
    const idle = 1 - w;
    if (animateAmbient) elapsed.current += delta;
    const time = elapsed.current;
    const ambient = animateAmbient ? 1 : 0;

    /* --- turn lean, measured on the pure heading --- */
    let deltaH = 0;
    if (animateAmbient) {
      if (lastHeading.current !== null) {
        deltaH = sample.heading - lastHeading.current;
        deltaH = Math.atan2(Math.sin(deltaH), Math.cos(deltaH));
      }
      lastHeading.current = sample.heading;
      turnLean.current = damp(
        turnLean.current,
        clamp(deltaH * 2.4, -0.12, 0.12) * w,
        4,
        delta,
      );
    } else {
      lastHeading.current = sample.heading;
      turnLean.current = clamp(headingSlope(p) * 2.4, -0.12, 0.12) * w;
    }

    /* --- story beats: look back on emergence, wave goodbye on exit --- */
    const lookBack =
      smoothstep(0.155, 0.2, p) * (1 - smoothstep(0.3, 0.4, p));
    const exitLook =
      smoothstep(0.862, 0.895, p) * (1 - smoothstep(0.93, 0.958, p));
    const gesture = dialogue?.gesture ?? "none";
    const gestureLook =
      gesture === "lookback" ? 0.85 : gesture === "tap" ? 0.35 : 0;
    const look = clamp(lookBack + exitLook + gestureLook);
    const waveTarget = Math.max(
      storyWaveAt(p, Boolean(focus)),
      gesture === "wave" ? 0.95 : 0,
    );
    wave.current = animateAmbient
      ? damp(wave.current, waveTarget, 6, delta)
      : waveTarget;
    const wr = wave.current;
    const waveOsc = ambient * Math.sin(time * 7) * 0.22;
    const tap =
      gesture === "tap" ? (animateAmbient ? Math.abs(Math.sin(time * 6)) : 0.4) : 0;

    /* --- head / torso: look at the focus landmark, or back at the visitor --- */
    let focusYaw = 0;
    if (focus) {
      const dx = focus.lookAt[0] - sample.x;
      const dz = focus.lookAt[2] - sample.z;
      const relative = Math.atan2(dx, dz) - sample.heading;
      focusYaw = clamp(
        Math.atan2(Math.sin(relative), Math.cos(relative)),
        -0.8,
        0.8,
      );
    }
    const headTarget =
      look * 1.42 +
      (1 - look) * focusYaw +
      ambient * Math.sin(time * 0.5) * 0.06 * idle;
    headYaw.current = animateAmbient
      ? damp(headYaw.current, headTarget, 5, delta)
      : headTarget;
    torsoYaw.current = animateAmbient
      ? damp(torsoYaw.current, look * 0.32, 5, delta)
      : look * 0.32;

    if (torso.current) {
      torso.current.rotation.y = torsoYaw.current;
      torso.current.rotation.x =
        ambient * Math.sin(time * 1.7) * 0.012 * idle;
    }
    if (head.current) {
      head.current.rotation.y = headYaw.current;
      head.current.rotation.x =
        -0.02 + ambient * Math.sin(time * 0.9) * 0.016 * idle;
      head.current.rotation.z = ambient * Math.sin(time * 0.6) * 0.02 * idle;
    }

    /* --- arms: swing with the gait, raise to wave --- */
    const swing = Math.sin(phase.current) * 0.48 * w;
    if (armL.current) {
      armL.current.rotation.x =
        -swing * (1 - wr) + ambient * Math.sin(time * 1.4) * 0.02 * idle;
      armL.current.rotation.z = -0.17 - wr * 0.04;
    }
    if (armR.current) {
      armR.current.rotation.x =
        swing * (1 - wr) - ambient * Math.sin(time * 1.4) * 0.02 * idle;
      armR.current.rotation.z = 0.17 + wr * (2.16 + waveOsc);
    }

    /* --- legs / body bob / skirt sway --- */
    if (legL.current) legL.current.rotation.x = swing + idle * 0.012;
    if (legR.current) {
      legR.current.rotation.x = -swing - idle * 0.012 - tap * 0.35;
    }
    if (body.current) {
      body.current.position.y =
        Math.abs(Math.sin(phase.current)) * 0.028 * w +
        ambient * Math.sin(time * 1.7) * 0.007 * idle;
      body.current.rotation.z =
        ambient * Math.sin(time * 0.62) * 0.012 * idle - turnLean.current;
    }
    if (skirt.current) {
      skirt.current.rotation.z =
        -Math.sin(phase.current) * 0.045 * w -
        ambient * Math.sin(time * 0.8) * 0.008 * idle;
      skirt.current.rotation.x = ambient * Math.sin(time * 0.7) * 0.008 * idle;
    }

    /* --- hair secondary motion trails the head --- */
    if (hairBack.current) {
      hairLag.current = animateAmbient
        ? damp(hairLag.current, -headYaw.current * 0.08, 3, delta)
        : -headYaw.current * 0.08;
      hairBack.current.rotation.y = hairLag.current;
      hairBack.current.rotation.x =
        0.02 +
        Math.abs(Math.sin(phase.current)) * 0.03 * w +
        ambient * Math.sin(time * 1.1) * 0.016 * idle +
        look * 0.05;
      hairBack.current.rotation.z =
        Math.sin(phase.current) * 0.03 * w +
        ambient * Math.sin(time * 0.9) * 0.012 * idle;
    }

    /* --- blink, disabled in capture mode --- */
    if (eyeL.current && eyeR.current) {
      let scaleY = 1;
      if (animateAmbient) {
        blinkAt.current -= delta;
        if (blinkAt.current <= 0) {
          blinkPhase.current = 1;
          blinkAt.current = 3.1 + Math.random() * 2.4;
        }
      }
      if (blinkPhase.current > 0) {
        blinkPhase.current = Math.max(0, blinkPhase.current - delta * 7);
        scaleY = 1 - Math.sin(blinkPhase.current * Math.PI) * 0.92;
      }
      eyeL.current.scale.y = scaleY;
      eyeR.current.scale.y = scaleY;
    }
  });

  const backLocks = useMemo(
    () =>
      [1, -1].flatMap((side) =>
        BACK_LOCKS.map((lock) => ({
          ...lock,
          points: lock.points.map(
            ([x, y, z]) => [x * side, y, z] as P,
          ),
        })),
      ),
    [],
  );
  const crownLocks = useMemo(
    () =>
      [1, -1].flatMap((side) =>
        BACK_CROWN.map((lock) => ({
          ...lock,
          points: lock.points.map(
            ([x, y, z]) => [x * side, y, z] as P,
          ),
        })),
      ),
    [],
  );
  const crownCover = useMemo(
    () =>
      [1, -1].flatMap((side) =>
        BACK_CROWN_COVER.map((lock) => ({
          ...lock,
          points: lock.points.map(
            ([x, y, z]) => [x * side, y, z] as P,
          ),
        })),
      ),
    [],
  );
  const frontLocks = useMemo(
    () =>
      [1, -1].flatMap((side) =>
        FRONT_LOCKS.map((lock) => ({
          ...lock,
          points: lock.points.map(
            ([x, y, z]) => [x * side, y, z] as P,
          ),
        })),
      ),
    [],
  );
  const sideCurls = useMemo(
    () =>
      [1, -1].flatMap((side) =>
        SIDE_CURLS.map((lock) => ({
          ...lock,
          points: lock.points.map(
            ([x, y, z]) => [x * side, y, z] as P,
          ),
        })),
      ),
    [],
  );

  return (
    <group
      ref={root}
      position={[0, BOOK.villageY, 0]}
      scale={0.0001}
      visible={false}
    >
      <group ref={body}>
        {/* ---------------------------------------------------------- legs */}
        {[
          { ref: legL, x: -0.105 },
          { ref: legR, x: 0.105 },
        ].map(({ ref, x }) => (
          <group key={x} ref={ref} position={[x, 0.62, 0]}>
            <mesh material={mats.skin} position={[0, -0.13, 0]} castShadow>
              <cylinderGeometry args={[0.062, 0.058, 0.24, 12]} />
            </mesh>
            {/* scrunched cream sock */}
            <mesh material={mats.sock} position={[0, -0.39, 0]} castShadow>
              <cylinderGeometry args={[0.076, 0.068, 0.22, 14]} />
            </mesh>
            <mesh material={mats.sockShade} position={[0, -0.285, 0]}>
              <cylinderGeometry args={[0.082, 0.078, 0.045, 14]} />
            </mesh>
            {[-0.29, -0.315, -0.34].map((y) => (
              <mesh key={y} material={mats.sockShade} position={[0, y, 0]}>
                <torusGeometry args={[0.076, 0.011, 7, 16]} />
              </mesh>
            ))}
            {/* brown loafer */}
            <group position={[0, -0.55, 0.03]}>
              <RoundedBox
                args={[0.14, 0.04, 0.24]}
                radius={0.014}
                smoothness={2}
                position={[0, -0.018, 0.015]}
                material={mats.shoeDark}
              />
              <RoundedBox
                args={[0.13, 0.075, 0.2]}
                radius={0.03}
                smoothness={3}
                position={[0, 0.03, 0.015]}
                material={mats.shoe}
                castShadow
              />
              <mesh
                material={mats.shoe}
                position={[0, 0.028, 0.11]}
                scale={[0.065, 0.046, 0.07]}
              >
                <sphereGeometry args={[1, 14, 10]} />
              </mesh>
              <mesh material={mats.shoeDark} position={[0, 0.072, 0.055]}>
                <boxGeometry args={[0.132, 0.022, 0.05]} />
              </mesh>
              <mesh material={mats.gold} position={[0, 0.08, 0.075]}>
                <boxGeometry args={[0.03, 0.02, 0.03]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* --------------------------------------------------------- skirt */}
        <group ref={skirt} position={[0, SKIRT_Y, 0]}>
          <mesh geometry={skirtGeometry} material={mats.skirt} castShadow />
          <mesh geometry={stripeLow} material={mats.stripe} />
          <mesh geometry={stripeHigh} material={mats.stripe} />
          <mesh material={mats.skirt} position={[0, -0.012, 0]}>
            <cylinderGeometry args={[0.19, 0.186, 0.03, 28, 1, true]} />
          </mesh>
        </group>

        {/* --------------------------------------- torso, arms and head */}
        <group ref={torso}>
          {/* cream blouse under the open cardigan */}
          <mesh
            material={mats.blouse}
            position={[0, 0.825, 0.02]}
            castShadow
          >
            <cylinderGeometry args={[0.158, 0.182, 0.35, 20]} />
          </mesh>

          {/* cardigan back and two open fronts */}
          <RoundedBox
            args={[0.42, 0.38, 0.13]}
            radius={0.06}
            smoothness={3}
            position={[0, 0.83, -0.052]}
            material={mats.cardigan}
            castShadow
          />
          <RoundedBox
            args={[0.16, 0.38, 0.1]}
            radius={0.04}
            smoothness={3}
            position={[-0.158, 0.83, 0.092]}
            material={mats.cardigan}
            castShadow
          />
          <RoundedBox
            args={[0.16, 0.38, 0.1]}
            radius={0.04}
            smoothness={3}
            position={[0.158, 0.83, 0.092]}
            material={mats.cardigan}
            castShadow
          />

          {/* ribbed hem and pockets */}
          <RoundedBox
            args={[0.44, 0.055, 0.16]}
            radius={0.02}
            smoothness={2}
            position={[0, 0.638, -0.005]}
            material={mats.cardiganDark}
          />
          <RoundedBox
            args={[0.115, 0.095, 0.035]}
            radius={0.016}
            smoothness={2}
            position={[-0.155, 0.72, 0.15]}
            material={mats.cardiganDark}
          />
          <RoundedBox
            args={[0.115, 0.095, 0.035]}
            radius={0.016}
            smoothness={2}
            position={[0.155, 0.72, 0.15]}
            material={mats.cardiganDark}
          />

          {/* gold buttons on the right front */}
          {[0.92, 0.855, 0.79].map((y) => (
            <mesh key={y} material={mats.gold} position={[0.083, y, 0.145]}>
              <sphereGeometry args={[0.014, 10, 8]} />
            </mesh>
          ))}

          {/* collar and neck bow */}
          <mesh material={mats.blouse} position={[0, 0.998, 0.02]}>
            <cylinderGeometry args={[0.098, 0.104, 0.04, 18, 1, true]} />
          </mesh>
          <mesh
            material={mats.blouse}
            position={[-0.055, 0.992, 0.105]}
            rotation={[0.3, 0.12, 0.55]}
          >
            <coneGeometry args={[0.062, 0.085, 4]} />
          </mesh>
          <mesh
            material={mats.blouse}
            position={[0.055, 0.992, 0.105]}
            rotation={[0.3, -0.12, -0.55]}
          >
            <coneGeometry args={[0.062, 0.085, 4]} />
          </mesh>
          <mesh material={mats.ribbon} position={[0, 0.972, 0.152]}>
            <sphereGeometry args={[0.026, 10, 8]} />
          </mesh>
          <mesh
            material={mats.ribbon}
            position={[-0.045, 0.975, 0.145]}
            rotation={[0, 0, 0.55]}
            scale={[1.3, 0.8, 0.4]}
          >
            <sphereGeometry args={[0.048, 12, 8]} />
          </mesh>
          <mesh
            material={mats.ribbon}
            position={[0.045, 0.975, 0.145]}
            rotation={[0, 0, -0.55]}
            scale={[1.3, 0.8, 0.4]}
          >
            <sphereGeometry args={[0.048, 12, 8]} />
          </mesh>
          <mesh
            material={mats.ribbonDeep}
            position={[-0.02, 0.928, 0.145]}
            rotation={[0, 0, 0.32]}
          >
            <boxGeometry args={[0.026, 0.07, 0.012]} />
          </mesh>
          <mesh
            material={mats.ribbonDeep}
            position={[0.02, 0.928, 0.145]}
            rotation={[0, 0, -0.32]}
          >
            <boxGeometry args={[0.026, 0.07, 0.012]} />
          </mesh>

          {/* arms */}
          {[
            { ref: armL, x: -0.238, base: -0.17 },
            { ref: armR, x: 0.238, base: 0.17 },
          ].map(({ ref, x, base }) => (
            <group key={x} ref={ref} position={[x, 0.93, 0]} rotation={[0, 0, base]}>
              <mesh
                material={mats.cardigan}
                position={[0, -0.135, 0]}
                castShadow
              >
                <capsuleGeometry args={[0.074, 0.17, 6, 12]} />
              </mesh>
              <mesh
                material={mats.cardiganDark}
                position={[0, -0.255, 0]}
              >
                <cylinderGeometry args={[0.066, 0.062, 0.055, 14]} />
              </mesh>
              <mesh
                material={mats.skin}
                position={[0, -0.31, 0]}
                castShadow
              >
                <sphereGeometry args={[0.048, 12, 10]} />
              </mesh>
            </group>
          ))}

          {/* neck */}
          <mesh material={mats.skin} position={[0, 0.998, 0]}>
            <cylinderGeometry args={[0.052, 0.058, 0.08, 12]} />
          </mesh>

          {/* ------------------------------------------------------ head */}
          <group ref={head} position={[0, 1.3, 0]}>
            <mesh
              material={mats.skin}
              position={[0, 0.02, 0.01]}
              scale={[1, 0.97, 0.95]}
              castShadow
            >
              <sphereGeometry args={[0.3, 36, 28]} />
            </mesh>
            {/* ears */}
            <mesh
              material={mats.skin}
              position={[-0.292, 0.01, 0.03]}
              scale={[0.45, 0.9, 0.65]}
            >
              <sphereGeometry args={[0.06, 12, 10]} />
            </mesh>
            <mesh
              material={mats.skin}
              position={[0.292, 0.01, 0.03]}
              scale={[0.45, 0.9, 0.65]}
            >
              <sphereGeometry args={[0.06, 12, 10]} />
            </mesh>
            {/* gold hoop earrings */}
            <mesh material={mats.gold} position={[-0.303, -0.07, 0.06]}>
              <torusGeometry args={[0.052, 0.009, 8, 22]} />
            </mesh>
            <mesh material={mats.gold} position={[0.303, -0.07, 0.06]}>
              <torusGeometry args={[0.052, 0.009, 8, 22]} />
            </mesh>

            {/* face */}
            <Eye side={-1} mats={mats} groupRef={eyeL} />
            <Eye side={1} mats={mats} groupRef={eyeR} />
            <mesh material={mats.skinShade} position={[0, -0.032, 0.296]}>
              <sphereGeometry args={[0.012, 8, 8]} />
            </mesh>
            <mesh material={mats.mouth} position={[0, -0.102, 0.292]}>
              <boxGeometry args={[0.032, 0.007, 0.008]} />
            </mesh>
            <mesh
              material={mats.blush}
              position={[-0.173, -0.04, 0.245]}
              rotation={[0, 0.32, 0]}
              scale={[0.9, 0.46, 0.22]}
            >
              <sphereGeometry args={[0.075, 12, 8]} />
            </mesh>
            <mesh
              material={mats.blush}
              position={[0.173, -0.04, 0.245]}
              rotation={[0, -0.32, 0]}
              scale={[0.9, 0.46, 0.22]}
            >
              <sphereGeometry args={[0.075, 12, 8]} />
            </mesh>

            {/* centre-parted hair cap with a face opening and wavy shell. The
                root tone keeps any exposed dome between the clumps reading as
                shadow between strands rather than a bright smooth scalp. */}
            <mesh
              geometry={hairCapGeometry}
              material={mats.hairRoot}
              position={[0, 0.03, -0.01]}
              scale={[1.02, 1.03, 1.05]}
              castShadow
            />

            {/* swept face-framing locks and crown sheen */}
            {frontLocks.map((lock, index) => (
              <Lock
                key={`front-${index}`}
                points={lock.points}
                radius={lock.radius}
                material={toneMaterial(mats, lock.tone)}
                taper={0.82}
              />
            ))}

            {/* long wavy cascades with secondary motion */}
            <group ref={hairBack}>
              {crownLocks.map((lock, index) => (
                <Lock
                  key={`crown-${index}`}
                  points={lock.points}
                  radius={lock.radius}
                  material={toneMaterial(mats, lock.tone)}
                  tip={false}
                  taper={0.7}
                />
              ))}
              {crownCover.map((lock, index) => (
                <Lock
                  key={`crown-cover-${index}`}
                  points={lock.points}
                  radius={lock.radius}
                  material={toneMaterial(mats, lock.tone)}
                  tip={false}
                  taper={0.7}
                />
              ))}
              {sideCurls.map((lock, index) => (
                <Lock
                  key={`side-${index}`}
                  points={lock.points}
                  radius={lock.radius}
                  material={toneMaterial(mats, lock.tone)}
                  taper={0.82}
                />
              ))}
              {backLocks.map((lock, index) => (
                <Lock
                  key={`back-${index}`}
                  points={lock.points}
                  radius={lock.radius}
                  material={toneMaterial(mats, lock.tone)}
                  taper={0.82}
                />
              ))}
              {/* small centre fall at the nape, leaving the cardigan read */}
              <Lock
                points={[
                  [0, -0.02, -0.3],
                  [0.03, -0.18, -0.32],
                  [-0.02, -0.32, -0.28],
                ]}
                radius={0.05}
                material={mats.hairDeep}
                taper={0.88}
              />
            </group>

            <HairBow side={-1} mats={mats} />
            <HairBow side={1} mats={mats} />
          </group>
        </group>
      </group>
    </group>
  );
}

export default MiniKhuslenProcedural;
