"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { mergeParts, seeded } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";

/**
 * A hillside waterfall and its stream.
 *
 * The brief asks for a waterfall around x -35..-28, z -26..-22. That footprint
 * is on the dedicated windmill hill in `Landscape.tsx` (its surface is roughly
 * y 6-9 there), so a ground-level fall would be buried inside the hill. The
 * fall is therefore seated on the hill's eastern shoulder and spills into a
 * stream that follows the hill surface down to the page's north edge, where it
 * dissolves into the meadow. The stream never crosses the village footprint or
 * a landmark.
 */

// Mirrors the dedicated windmill hill in Landscape.tsx. Kept local because the
// original constants are private and existing files are not modified.
const HILL = { x: -41, z: -24, centreY: -5, scaleY: 14, radiusX: 26, radiusZ: 22 };

function hillGround(x: number, z: number): number {
  const dx = (x - HILL.x) / HILL.radiusX;
  const dz = (z - HILL.z) / HILL.radiusZ;
  const t = 1 - dx * dx - dz * dz;
  return t > 0 ? HILL.centreY + HILL.scaleY * Math.sqrt(t) : 0;
}

const FALL = {
  x: -27.6,
  z: -21.8,
  width: 1.35,
  height: 2.4,
  yaw: Math.atan2(-11 - -27.6, 0 - -21.8),
};

const RIVER_CONTROL: ReadonlyArray<readonly [number, number]> = [
  [-27.6, -21.8],
  [-25.0, -20.1],
  [-22.2, -18.3],
  [-19.2, -16.4],
  [-16.3, -15.0],
  [-12.8, -14.6],
];

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */

/** Tiling vertical water streaks with white foam bands. */
function waterfallTexture(): THREE.DataTexture {
  const width = 32;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const streak =
        0.5 +
        0.5 *
          Math.sin(
            u * Math.PI * 2 * 5 + Math.sin(v * Math.PI * 2 * 3) * 0.75,
          );
      const band =
        0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 7 + u * Math.PI * 2 * 2);
      const alpha = clamp(0.3 + streak * 0.4 + band * 0.22, 0, 1);
      const index = (y * width + x) * 4;
      data[index] = Math.round((0.76 + streak * 0.2) * 255);
      data[index + 1] = Math.round((0.87 + streak * 0.1) * 255);
      data[index + 2] = 255;
      data[index + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(
    data,
    width,
    height,
    THREE.RGBAFormat,
  );
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Soft round sprite for the mist puffs. */
function mistTexture(): THREE.DataTexture {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const distance = Math.min(1, Math.sqrt(nx * nx + ny * ny));
      const alpha = Math.pow(1 - distance, 1.7);
      const index = (y * size + x) * 4;
      data[index] = 236;
      data[index + 1] = 245;
      data[index + 2] = 255;
      data[index + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
  );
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
/* Geometry                                                           */
/* ------------------------------------------------------------------ */

/** Stream ribbon that follows the hill surface with a slow widening. */
function riverGeometry(): THREE.BufferGeometry {
  const controls = RIVER_CONTROL.map(
    ([x, z]) => new THREE.Vector3(x, 0, z),
  );
  const curve = new THREE.CatmullRomCurve3(controls, false, "catmullrom", 0.45);
  const segments = 34;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const samples: Array<{
    x: number;
    y: number;
    z: number;
    nx: number;
    nz: number;
    width: number;
    distance: number;
  }> = [];

  let travelled = 0;
  let previousX = 0;
  let previousZ = 0;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const length = Math.hypot(tangent.x, tangent.z) || 1;
    const tx = tangent.x / length;
    const tz = tangent.z / length;
    const y = hillGround(point.x, point.z) + 0.055;
    if (i > 0) {
      travelled += Math.hypot(point.x - previousX, point.z - previousZ);
    }
    previousX = point.x;
    previousZ = point.z;
    samples.push({
      x: point.x,
      y,
      z: point.z,
      // Local right in XZ: (-tz, tx).
      nx: -tz,
      nz: tx,
      width: 0.9 + 0.55 * t,
      distance: travelled,
    });
  }

  const push = (sample: (typeof samples)[number], side: number) => {
    const offset = (sample.width * 0.5) * side;
    vertices.push(
      sample.x + sample.nx * offset,
      sample.y,
      sample.z + sample.nz * offset,
    );
    uvs.push(side < 0 ? 0 : 1, sample.distance / 2.6);
  };

  for (let i = 0; i < segments; i += 1) {
    const a = samples[i];
    const b = samples[i + 1];
    // Winding chosen so the surface normal points up; the material is
    // double-sided anyway so the ribbon survives steep hill sections.
    push(a, -1);
    push(b, -1);
    push(a, 1);

    push(b, -1);
    push(b, 1);
    push(a, 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** A cluster of flat-shaded boulders framing the fall and its lip. */
function rockGeometry(baseY: number): THREE.BufferGeometry {
  const parts: GeometryPart[] = [];
  const widthX = Math.cos(FALL.yaw);
  const widthZ = -Math.sin(FALL.yaw);

  const add = (
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rotationY: number,
  ) => {
    const geometry = new THREE.IcosahedronGeometry(1, 0);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0, rotationY, 0),
      ),
      new THREE.Vector3(sx, sy, sz),
    );
    parts.push({ geometry, matrix });
  };

  // Broad crag behind the falling water.
  add(
    FALL.x - 0.85,
    baseY + 1.55,
    FALL.z - 0.9,
    1.9,
    2.6,
    1.35,
    0.4,
  );
  // Flanking shoulders at the plunge point.
  add(FALL.x + widthX * 1.02, baseY + 0.34, FALL.z + widthZ * 1.02, 0.72, 0.55, 0.62, 0.2);
  add(FALL.x - widthX * 1.04, baseY + 0.3, FALL.z - widthZ * 1.04, 0.66, 0.5, 0.7, 0.7);
  // Lip stones at the top of the fall.
  add(
    FALL.x + widthX * 0.82,
    baseY + FALL.height - 0.18,
    FALL.z + widthZ * 0.82,
    0.55,
    0.42,
    0.5,
    0.5,
  );
  add(
    FALL.x - widthX * 0.86,
    baseY + FALL.height - 0.24,
    FALL.z - widthZ * 0.86,
    0.62,
    0.48,
    0.52,
    0.9,
  );
  // A couple of scattered stones at the toe, out of the water's path.
  add(FALL.x + 1.45, baseY - 0.05, FALL.z + 1.15, 0.38, 0.26, 0.34, 0.1);
  add(FALL.x - 1.5, baseY - 0.07, FALL.z + 0.85, 0.3, 0.2, 0.32, 0.6);

  return mergeParts(parts);
}

/* ------------------------------------------------------------------ */
/* Build                                                              */
/* ------------------------------------------------------------------ */

type WaterfallWorld = {
  root: THREE.Group;
  rockMaterial: THREE.MeshStandardMaterial;
  fallMaterial: THREE.MeshBasicMaterial;
  riverMaterial: THREE.MeshStandardMaterial;
  foamMaterial: THREE.MeshBasicMaterial;
  mistMaterial: THREE.PointsMaterial;
  fallMap: THREE.Texture;
  riverMap: THREE.Texture;
  mistMap: THREE.Texture;
  foamA: THREE.Mesh;
  foamB: THREE.Mesh;
  mist: THREE.Points;
  mistBaseY: number;
  geometries: THREE.BufferGeometry[];
  dispose: () => void;
};

function buildWorld(): WaterfallWorld {
  const baseY = hillGround(FALL.x, FALL.z) + 0.08;
  const fallMap = waterfallTexture();
  const riverMap = fallMap.clone();
  riverMap.wrapS = THREE.RepeatWrapping;
  riverMap.wrapT = THREE.RepeatWrapping;
  riverMap.repeat.set(1.15, 1);
  riverMap.needsUpdate = true;
  const mistMap = mistTexture();

  const rockMaterial = new THREE.MeshStandardMaterial({
    color: "#6f6a7a",
    roughness: 0.98,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const fallMaterial = new THREE.MeshBasicMaterial({
    color: "#e8f5ff",
    map: fallMap,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  fallMap.repeat.set(2.2, 1.4);
  const riverMaterial = new THREE.MeshStandardMaterial({
    color: "#cfe7ee",
    map: riverMap,
    roughness: 0.36,
    metalness: 0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const foamMaterial = new THREE.MeshBasicMaterial({
    color: "#f4fbff",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistMaterial = new THREE.PointsMaterial({
    color: "#e8f5ff",
    map: mistMap,
    size: 0.78,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const root = new THREE.Group();

  const rockGeo = rockGeometry(baseY);
  const rocks = new THREE.Mesh(rockGeo, rockMaterial);
  root.add(rocks);

  const fallGeo = new THREE.PlaneGeometry(FALL.width, FALL.height);
  const fall = new THREE.Mesh(fallGeo, fallMaterial);
  fall.position.set(FALL.x, baseY + FALL.height * 0.5, FALL.z);
  fall.rotation.y = FALL.yaw;
  fall.renderOrder = 5;
  root.add(fall);

  const riverGeo = riverGeometry();
  const river = new THREE.Mesh(riverGeo, riverMaterial);
  river.renderOrder = 3;
  root.add(river);

  const foamGeometryA = new THREE.RingGeometry(0.3, 0.46, 24);
  foamGeometryA.rotateX(-Math.PI / 2);
  const foamGeometryB = new THREE.RingGeometry(0.54, 0.74, 24);
  foamGeometryB.rotateX(-Math.PI / 2);
  const foamA = new THREE.Mesh(foamGeometryA, foamMaterial);
  foamA.position.set(FALL.x, baseY + 0.12, FALL.z);
  foamA.renderOrder = 4;
  const foamB = new THREE.Mesh(foamGeometryB, foamMaterial);
  foamB.position.set(FALL.x, baseY + 0.1, FALL.z);
  foamB.renderOrder = 4;
  root.add(foamA, foamB);

  // Mist: a handful of soft points rising from the plunge point. Positions are
  // local to the plunge pool so the object can rotate in place without the
  // plume orbiting the village origin.
  const random = seeded(5189);
  const mistCount = 24;
  const mistPositions = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 0.2 + Math.sqrt(random()) * 1.25;
    mistPositions[i * 3] = Math.cos(angle) * radius;
    mistPositions[i * 3 + 1] = 0.12 + random() * 1.15;
    mistPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const mistGeometry = new THREE.BufferGeometry();
  mistGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(mistPositions, 3),
  );
  mistGeometry.computeBoundingSphere();
  const mist = new THREE.Points(mistGeometry, mistMaterial);
  mist.position.set(FALL.x, baseY, FALL.z);
  mist.renderOrder = 6;
  root.add(mist);

  const geometries = [
    rockGeo,
    fallGeo,
    riverGeo,
    foamGeometryA,
    foamGeometryB,
    mistGeometry,
  ];

  const dispose = () => {
    rockMaterial.dispose();
    fallMaterial.dispose();
    riverMaterial.dispose();
    foamMaterial.dispose();
    mistMaterial.dispose();
    fallMap.dispose();
    riverMap.dispose();
    mistMap.dispose();
    geometries.forEach((geometry) => geometry.dispose());
  };

  return {
    root,
    rockMaterial,
    fallMaterial,
    riverMaterial,
    foamMaterial,
    mistMaterial,
    fallMap,
    riverMap,
    mistMap,
    foamA,
    foamB,
    mist,
    mistBaseY: baseY,
    geometries,
    dispose,
  };
}

type Props = {
  progressRef: ProgressRef;
};

export default function Waterfall({ progressRef }: Props) {
  const world = useMemo(() => buildWorld(), []);

  useEffect(() => () => world.dispose(), [world]);

  useFrame((state) => {
    const p = progressRef.current;
    const presence = smoothstep(0.18, 0.28, p);
    world.root.visible = presence > 0.003;
    if (!world.root.visible) return;

    const time = state.clock.elapsedTime;
    const depth = presence > 0.995;

    world.rockMaterial.opacity = presence;
    world.rockMaterial.depthWrite = depth;

    world.fallMaterial.opacity = presence * 0.9;
    world.riverMaterial.opacity = presence * 0.78;
    world.riverMaterial.depthWrite = false;

    // Time drives UV scroll, not accumulation, so scrubbing progress never
    // leaves the water in a different phase.
    world.fallMap.offset.y = -((time * 0.95) % 1);
    world.fallMap.offset.x = Math.sin(time * 0.21) * 0.035;
    world.riverMap.offset.y = -((time * 0.18) % 1);
    world.riverMap.offset.x = Math.sin(time * 0.11) * 0.02;

    const pulseA = 1 + Math.sin(time * 1.9) * 0.075;
    const pulseB = 1 + Math.sin(time * 1.9 + 1.7) * 0.06;
    world.foamA.scale.setScalar(pulseA);
    world.foamB.scale.setScalar(pulseB);
    world.foamMaterial.opacity =
      presence * (0.5 + Math.sin(time * 1.6) * 0.12);

    world.mist.position.y = world.mistBaseY + Math.sin(time * 0.55) * 0.08;
    world.mist.rotation.y = time * 0.06;
    world.mistMaterial.opacity =
      presence * (0.3 + Math.sin(time * 0.9) * 0.08);
  });

  return <primitive object={world.root} />;
}
