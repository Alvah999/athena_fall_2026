/**
 * Static geometry batcher for the hobby garden and studio cottage.
 *
 * The two set pieces are built from hundreds of small, individually authored
 * meshes (lantern frames, chess pieces, books, mullions, flowers...). Every one
 * of those meshes costs a draw call, and every shadow-casting one costs a
 * second submission in the shadow pass. None of them move independently: the
 * only motion is the progress-driven presence fold applied to the parent group.
 *
 * On mount this component walks its children once, bakes each static mesh's
 * transform relative to the batch root, and merges the geometry per
 * material + shadow-flag bucket into single shared buffers. The originals are
 * left in place but hidden, so React reconciliation keeps working and the
 * merged draws sit under the same presence group.
 *
 * Visual contract:
 *  - transforms, geometry and materials are untouched (only concatenated);
 *  - instanced meshes and lines are already batched and are skipped;
 *  - parts smaller than a thumbnail stop casting shadows (their contribution
 *    is a few pixels), while walls, roofs, posts and large furniture keep
 *    their shadow-map submissions and receive behaviour.
 */

"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** World-space radius below which a part's shadow is imperceptible. */
const SHADOW_CASTER_MIN_RADIUS = 0.24;

type Bucket = {
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  geometries: THREE.BufferGeometry[];
};

function normalisedClone(geometry: THREE.BufferGeometry): THREE.BufferGeometry | null {
  if (!geometry.getAttribute("position")) return null;

  // Merging requires a consistent attribute layout. Every material here reads
  // position/normal/uv only (vertex colours ride on instanced meshes, which
  // are skipped), so anything else is stripped from the temporary clone.
  const clone = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(clone.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      clone.deleteAttribute(name);
    }
  }
  if (!clone.getAttribute("normal")) clone.computeVertexNormals();
  if (!clone.getAttribute("uv")) {
    const count = clone.getAttribute("position").count;
    clone.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  clone.morphAttributes = {};
  clone.clearGroups();
  return clone;
}

export default function StaticBatch({
  children,
  batchKey,
}: {
  children: ReactNode;
  /** Re-batch when the authored variant changes (e.g. quality tier). */
  batchKey?: string;
}) {
  const root = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const group = root.current;
    if (!group) return;
    group.updateWorldMatrix(true, true);

    const inverseRoot = new THREE.Matrix4().copy(group.matrixWorld).invert();
    const relative = new THREE.Matrix4();
    const buckets = new Map<string, Bucket>();
    const originals: THREE.Mesh[] = [];

    group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!(mesh as THREE.Mesh & { isMesh?: boolean }).isMesh) return;
      if ((mesh as THREE.Mesh & { isInstancedMesh?: boolean }).isInstancedMesh) return;
      if (mesh.userData?.staticBatch) return;
      if (!mesh.visible) return;
      if (Array.isArray(mesh.material)) return;

      const clone = normalisedClone(mesh.geometry);
      if (!clone) return;

      relative.multiplyMatrices(inverseRoot, mesh.matrixWorld);
      clone.applyMatrix4(relative);
      clone.computeBoundingSphere();
      const radius = clone.boundingSphere?.radius ?? 0;

      const material = mesh.material as THREE.Material;
      const castShadow = mesh.castShadow && radius >= SHADOW_CASTER_MIN_RADIUS;
      const receiveShadow = mesh.receiveShadow;
      const key = `${material.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;

      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material, castShadow, receiveShadow, geometries: [] };
        buckets.set(key, bucket);
      }
      bucket.geometries.push(clone);
      originals.push(mesh);
    });

    const merged: THREE.Mesh[] = [];
    buckets.forEach((bucket) => {
      const { geometries } = bucket;
      if (geometries.length === 0) return;
      const geometry =
        geometries.length === 1 ? geometries[0] : mergeGeometries(geometries, false);
      if (!geometry) {
        for (const part of geometries) part.dispose();
        return;
      }
      if (geometries.length > 1) {
        for (const part of geometries) part.dispose();
      }
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, bucket.material);
      mesh.name = `static-batch:${bucket.material.name || bucket.material.type}`;
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mesh.userData.staticBatch = true;
      group.add(mesh);
      merged.push(mesh);
    });

    for (const mesh of originals) mesh.visible = false;

    return () => {
      for (const mesh of merged) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      for (const mesh of originals) mesh.visible = true;
    };
  }, [batchKey]);

  return <group ref={root}>{children}</group>;
}
