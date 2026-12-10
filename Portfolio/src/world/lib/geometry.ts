/**
 * Small geometry helpers shared by the book, village and character.
 * Everything is deterministic; nothing depends on Math.random at build time.
 */

import * as THREE from "three";

/** Deterministic 32-bit PRNG in [0, 1). */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Triangular prism used for gable roofs, pointing up the +Y axis. */
export function gableGeometry(
  width: number,
  height: number,
  depth: number,
): THREE.BufferGeometry {
  const w = width / 2;
  const d = depth / 2;
  const vertices = new Float32Array([
    // front gable
    -w, 0, d, w, 0, d, 0, height, d,
    // back gable
    w, 0, -d, -w, 0, -d, 0, height, -d,
    // left slope
    -w, 0, -d, -w, 0, d, 0, height, d,
    -w, 0, -d, 0, height, d, 0, height, -d,
    // right slope
    w, 0, d, w, 0, -d, 0, height, -d,
    w, 0, d, 0, height, -d, 0, height, d,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  // Planar-ish UVs so the tile texture reads on the slopes.
  const uvs: number[] = [];
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i += 1) {
    uvs.push(
      (positions.getX(i) / width + 0.5) * 2,
      (positions.getY(i) / Math.max(height, 0.001)) * 2,
    );
  }
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** Pleated skirt: alternating radii create soft folds. */
export function pleatedSkirtGeometry(
  topRadius: number,
  bottomRadius: number,
  height: number,
  pleats = 12,
  segments = 48,
): THREE.BufferGeometry {
  const rows = 3;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const radial = (angle: number, row: number) => {
    const t = row / (rows - 1);
    const base = topRadius + (bottomRadius - topRadius) * Math.pow(t, 0.85);
    const wave = Math.cos(angle * pleats) * 0.5 + 0.5;
    return base + wave * (0.022 + t * 0.045);
  };
  for (let row = 0; row < rows; row += 1) {
    for (let seg = 0; seg < segments; seg += 1) {
      const angle = (seg / segments) * Math.PI * 2;
      const r = radial(angle, row);
      const y = height * (row / (rows - 1));
      positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
      uvs.push(seg / segments, row / (rows - 1));
    }
  }
  for (let row = 0; row < rows - 1; row += 1) {
    for (let seg = 0; seg < segments; seg += 1) {
      const a = row * segments + seg;
      const b = row * segments + ((seg + 1) % segments);
      const c = (row + 1) * segments + seg;
      const d = (row + 1) * segments + ((seg + 1) % segments);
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

/** Rounded, slightly domed roof cap for the observatory. */
export function domeGeometry(radius: number): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(
    radius,
    24,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  return geometry;
}

/** Ribbon strip that follows a flat path — used for the cobbled lane. */
export function ribbonGeometry(
  points: Array<[number, number]>,
  width: number,
  y: number,
): THREE.BufferGeometry {
  const half = width / 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  // Accumulate real distance along the path so one texture tile spans one
  // lane width. The old point-index UV repeated the cobbles hundreds of
  // times per lane, aliasing to flat grey-green at a distance.
  let travelled = 0;
  for (let i = 0; i < points.length; i += 1) {
    const [x, z] = points[i];
    if (i > 0) {
      const [px, pz] = points[i - 1];
      travelled += Math.hypot(x - px, z - pz);
    }
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length;
    const nz = dx / length;
    const v = travelled / Math.max(width, 0.001);
    positions.push(x + nx * half, y, z + nz * half);
    positions.push(x - nx * half, y, z - nz * half);
    uvs.push(0, v);
    uvs.push(1, v);
    if (i < points.length - 1) {
      const a = i * 2;
      // Wind the quads so the surface normal points up (+Y). The old order
      // produced downward normals, so the lane was back-face culled from every
      // normal viewing angle and the street read as bare meadow.
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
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

/** A geometry plus the local transform to bake into it. */
export type GeometryPart = {
  geometry: THREE.BufferGeometry;
  matrix?: THREE.Matrix4;
};

/**
 * Bake a list of primitives into one BufferGeometry so a whole timber-framed
 * façade costs a single draw call. Only the attributes used by the village
 * primitives (position, normal, uv) are carried over.
 */
export function mergeParts(parts: GeometryPart[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (const part of parts) {
    const source = part.geometry.index
      ? part.geometry.toNonIndexed()
      : part.geometry.clone();
    if (part.matrix) source.applyMatrix4(part.matrix);
    if (!source.getAttribute("normal")) source.computeVertexNormals();
    const position = source.getAttribute("position");
    const normal = source.getAttribute("normal");
    const uv = source.getAttribute("uv");
    for (let i = 0; i < position.count; i += 1) {
      positions.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    source.dispose();
    // The batcher creates a fresh primitive per part; the merged copy above is
    // what the renderer keeps, so release the original to avoid a slow leak.
    if (source !== part.geometry) part.geometry.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Two roof slopes with a ridge along Z, no gable end caps. The plaster gable
 * walls stay visible between the slopes, and the eaves overhang the walls.
 */
export function roofSlopesGeometry(
  width: number,
  depth: number,
  rise: number,
  overhangX = 0.9,
  overhangZ = 0.9,
): THREE.BufferGeometry {
  const w = width / 2 + overhangX;
  const d = depth / 2 + overhangZ;
  const slope = Math.hypot(w, rise);
  const positions: number[] = [];
  const uvs: number[] = [];
  const push = (x: number, y: number, z: number, u: number, v: number) => {
    positions.push(x, y, z);
    uvs.push(u, v);
  };
  // Left slope, wound so the normal points up and out to -X.
  push(-w, 0, -d, 0, 0);
  push(-w, 0, d, (d * 2) / 2.4, 0);
  push(0, rise, d, (d * 2) / 2.4, slope / 1.9);
  push(-w, 0, -d, 0, 0);
  push(0, rise, d, (d * 2) / 2.4, slope / 1.9);
  push(0, rise, -d, 0, slope / 1.9);
  // Right slope.
  push(w, 0, d, 0, 0);
  push(w, 0, -d, (d * 2) / 2.4, 0);
  push(0, rise, -d, (d * 2) / 2.4, slope / 1.9);
  push(w, 0, d, 0, 0);
  push(0, rise, -d, (d * 2) / 2.4, slope / 1.9);
  push(0, rise, d, 0, slope / 1.9);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Triangular gable infill wall, facing +Z, standing on y=0. */
export function gableInfillGeometry(
  width: number,
  height: number,
): THREE.BufferGeometry {
  const w = width / 2;
  const positions = new Float32Array([
    -w, 0, 0, w, 0, 0, 0, height, 0,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/** Converts a THREE angle (radians) safely into a 0..2π turn. */
export function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  return ((angle % twoPi) + twoPi) % twoPi;
}

/** Shortest angular distance, used for heading damping. */
export function angleDelta(from: number, to: number): number {
  let delta = wrapAngle(to) - wrapAngle(from);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}
