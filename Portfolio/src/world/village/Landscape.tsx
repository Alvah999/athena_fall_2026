"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { fieldTexture } from "@/world/assets/proceduralTextures";
import { mergeParts, seeded } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";
import { villageRiseAt } from "@/world/timeline";
import type { ProgressRef } from "@/types/journey";

type Quality = "high" | "medium" | "low";

/** Centre of the open book page in village-local space. */
const CENTRE: [number, number] = [-11, 0];

/** Top of the dedicated windmill hill (see the first hill instance). */
const MILL_HILL = { x: -41, z: -24, centreY: -5, scaleY: 14 };
const MILL_TOP = MILL_HILL.centreY + MILL_HILL.scaleY;

/** Approximate height of the windmill hill surface at [x, z]. */
function millGround(x: number, z: number): number {
  const dx = (x - MILL_HILL.x) / 26;
  const dz = (z - MILL_HILL.z) / 22;
  const t = 1 - dx * dx - dz * dz;
  return t > 0 ? MILL_HILL.centreY + MILL_HILL.scaleY * Math.sqrt(t) : 0;
}

type Windmill = {
  stone: THREE.BufferGeometry;
  plaster: THREE.BufferGeometry;
  wood: THREE.BufferGeometry;
  sail: THREE.BufferGeometry;
};

/**
 * A distant windmill silhouette. Everything is baked per material, so the
 * whole mill costs four draw calls while still reading as a tower, gallery,
 * cap and four lattice sails from the village.
 */
function buildWindmill(): Windmill {
  const stone: GeometryPart[] = [];
  const plaster: GeometryPart[] = [];
  const wood: GeometryPart[] = [];
  const sail: GeometryPart[] = [];

  const add = (
    list: GeometryPart[],
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rotZ = 0,
    rotX = 0,
  ) => {
    const matrix = new THREE.Matrix4().makeRotationFromEuler(
      new THREE.Euler(rotX, 0, rotZ, "YXZ"),
    );
    matrix.setPosition(x, y, z);
    list.push({ geometry, matrix });
  };

  // Stone plinth and tapered stone footing.
  add(stone, new THREE.CylinderGeometry(3.5, 3.8, 0.9, 10), 0, 0.45, 0);
  add(stone, new THREE.CylinderGeometry(2.7, 3.35, 3.1, 10), 0, 2.35, 0);
  // Plastered tower body.
  add(plaster, new THREE.CylinderGeometry(1.5, 2.5, 4.4, 10), 0, 6.0, 0);
  // Timber gallery deck, posts and handrail.
  add(wood, new THREE.CylinderGeometry(2.65, 2.65, 0.16, 12), 0, 8.15, 0);
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    add(
      wood,
      new THREE.BoxGeometry(0.08, 0.78, 0.08),
      Math.cos(angle) * 2.48,
      8.62,
      Math.sin(angle) * 2.48,
    );
  }
  add(
    wood,
    new THREE.TorusGeometry(2.48, 0.045, 4, 20),
    0,
    9.0,
    0,
    0,
    Math.PI / 2,
  );
  // Steep wooden cap and finial.
  add(wood, new THREE.ConeGeometry(2.1, 2.0, 12), 0, 10.0, 0);
  add(wood, new THREE.SphereGeometry(0.16, 8, 6), 0, 11.05, 0);

  // Four sails on the front face. A hub, a long spar, three lattice bars and a
  // cream canvas panel per sail.
  const hubY = 9.3;
  const hubZ = 2.35;
  add(wood, new THREE.CylinderGeometry(0.3, 0.3, 0.6, 8), 0, hubY, hubZ, 0, Math.PI / 2);
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 8;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const px = -dy;
    const py = dx;
    add(
      wood,
      new THREE.BoxGeometry(0.2, 7.0, 0.14),
      dx * 3.5,
      hubY + dy * 3.5,
      hubZ,
      angle,
    );
    for (const distance of [1.7, 3.3, 4.9]) {
      add(
        wood,
        new THREE.BoxGeometry(1.55, 0.1, 0.12),
        dx * distance,
        hubY + dy * distance,
        hubZ,
        angle,
      );
    }
    add(
      sail,
      new THREE.BoxGeometry(1.3, 4.9, 0.06),
      dx * 3.5 + px * 0.7,
      hubY + dy * 3.5 + py * 0.7,
      hubZ + 0.02,
      angle,
    );
  }

  return {
    stone: mergeParts(stone),
    plaster: mergeParts(plaster),
    wood: mergeParts(wood),
    sail: mergeParts(sail),
  };
}

type World = {
  fieldMaterial: THREE.MeshStandardMaterial;
  hillMaterial: THREE.MeshStandardMaterial;
  treeMaterial: THREE.MeshStandardMaterial;
  cloudMaterial: THREE.MeshBasicMaterial;
  hills: THREE.InstancedMesh;
  trees: THREE.InstancedMesh;
  clouds: THREE.InstancedMesh;
  windmill: Windmill;
  windmillMaterials: {
    stone: THREE.MeshStandardMaterial;
    plaster: THREE.MeshStandardMaterial;
    wood: THREE.MeshStandardMaterial;
    sail: THREE.MeshStandardMaterial;
  };
  dispose: () => void;
};

function buildWorld(quality: Quality): World {
  const random = seeded(7319);
  const low = quality === "low";

  const fieldSource = fieldTexture();
  let fieldMap: THREE.Texture | null = null;
  if (fieldSource) {
    fieldMap = fieldSource.clone();
    fieldMap.wrapS = THREE.RepeatWrapping;
    fieldMap.wrapT = THREE.RepeatWrapping;
    fieldMap.repeat.set(16, 16);
    fieldMap.needsUpdate = true;
  }

  const fieldMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: fieldMap ?? undefined,
    roughness: 1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hillMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const treeMaterial = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.92,
    flatShading: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: true,
  });

  // Hills — one instanced draw for the whole rolling horizon.
  const hillGeometry = new THREE.SphereGeometry(1, 20, 14);
  const hillCount = (low ? 8 : 13) + 1;
  const hills = new THREE.InstancedMesh(hillGeometry, hillMaterial, hillCount);
  const dummy = new THREE.Object3D();
  const colour = new THREE.Color();
  const hillShades = ["#a9bc8f", "#bcc9a4", "#b7aec9", "#c9b3bb", "#9fb185"];

  // Instance 0 is the dedicated windmill hill.
  dummy.position.set(MILL_HILL.x, MILL_HILL.centreY, MILL_HILL.z);
  dummy.rotation.set(0, 0, 0);
  dummy.scale.set(26, MILL_HILL.scaleY, 22);
  dummy.updateMatrix();
  hills.setMatrixAt(0, dummy.matrix);
  hills.setColorAt(0, colour.set("#a6b78a"));

  for (let i = 1; i < hillCount; i += 1) {
    const angle = ((i - 1) / (hillCount - 1)) * Math.PI * 2 + (random() - 0.5) * 0.32;
    const radius = 48 + random() * 38;
    const sx = 16 + random() * 20;
    const sy = 6 + random() * 9;
    const sz = 12 + random() * 16;
    dummy.position.set(
      CENTRE[0] + Math.cos(angle) * radius,
      -4 - random() * 2.5,
      CENTRE[1] + Math.sin(angle) * radius,
    );
    dummy.rotation.set(0, random() * Math.PI, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    hills.setMatrixAt(i, dummy.matrix);
    hills.setColorAt(i, colour.set(hillShades[i % hillShades.length]));
  }
  hills.instanceMatrix.needsUpdate = true;
  if (hills.instanceColor) hills.instanceColor.needsUpdate = true;

  // Distant pine tree lines on the hills and just beyond the page.
  const coneGeometry = new THREE.ConeGeometry(1, 1, 7);
  coneGeometry.translate(0, 0.5, 0);
  const clusters = [
    { cx: -41, cz: -24, radius: 14, count: low ? 14 : 26 },
    { cx: 20, cz: -18, radius: 10, count: low ? 12 : 22 },
    { cx: -14, cz: -40, radius: 13, count: low ? 12 : 22 },
    // Behind and west of the studio cottage, never over its footprint: the old
    // centre (-35, 12) grew pines through the roof, the south window and the
    // music gazebo's sightline.
    { cx: -44, cz: 22, radius: 8, count: low ? 9 : 17 },
  ];
  const treeCount = clusters.reduce((sum, cluster) => sum + cluster.count, 0);
  const trees = new THREE.InstancedMesh(coneGeometry, treeMaterial, treeCount);
  const pineShades = ["#6d8768", "#7d966f", "#8ea27d", "#5f7a5d", "#9aac86"];
  let treeIndex = 0;
  clusters.forEach((cluster) => {
    for (let i = 0; i < cluster.count; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * cluster.radius;
      const x = cluster.cx + Math.cos(angle) * radius;
      const z = cluster.cz + Math.sin(angle) * radius;
      const base =
        cluster.cx === MILL_HILL.x && cluster.cz === MILL_HILL.z
          ? millGround(x, z) - 0.15
          : -0.05;
      const height = 2.6 + random() * 3.4;
      const girth = 0.75 + random() * 0.55;
      dummy.position.set(x, base, z);
      dummy.rotation.set(0, random() * Math.PI * 2, 0);
      dummy.scale.set(girth, height, girth);
      dummy.updateMatrix();
      trees.setMatrixAt(treeIndex, dummy.matrix);
      trees.setColorAt(
        treeIndex,
        colour.set(pineShades[Math.floor(random() * pineShades.length)]),
      );
      treeIndex += 1;
    }
  });
  trees.instanceMatrix.needsUpdate = true;
  if (trees.instanceColor) trees.instanceColor.needsUpdate = true;

  // Pastel cloud banks: a few puffs per cluster, one instanced draw.
  const cloudGeometry = new THREE.IcosahedronGeometry(1, 1);
  const cloudBanks = low ? 5 : 8;
  const puffsPerBank = low ? 3 : 4;
  const clouds = new THREE.InstancedMesh(
    cloudGeometry,
    cloudMaterial,
    cloudBanks * puffsPerBank,
  );
  const cloudShades = ["#f2c9d4", "#ddc9ea", "#f8e8da", "#eec1cc", "#e8d6ee"];
  let cloudIndex = 0;
  for (let bank = 0; bank < cloudBanks; bank += 1) {
    const angle = (bank / cloudBanks) * Math.PI * 2 + (random() - 0.5) * 0.5;
    const radius = 30 + random() * 55;
    const cx = CENTRE[0] + Math.cos(angle) * radius;
    const cz = CENTRE[1] + Math.sin(angle) * radius;
    const cy = 11 + random() * 10;
    const size = 4.2 + random() * 4;
    for (let puff = 0; puff < puffsPerBank; puff += 1) {
      dummy.position.set(
        cx + (random() - 0.5) * size * 2.4,
        cy + (random() - 0.5) * size * 0.5,
        cz + (random() - 0.5) * size * 1.3,
      );
      dummy.rotation.set(0, random() * Math.PI, 0);
      dummy.scale.set(
        size * (0.55 + random() * 0.7),
        size * (0.2 + random() * 0.16),
        size * (0.4 + random() * 0.45),
      );
      dummy.updateMatrix();
      clouds.setMatrixAt(cloudIndex, dummy.matrix);
      clouds.setColorAt(
        cloudIndex,
        colour.set(cloudShades[Math.floor(random() * cloudShades.length)]),
      );
      cloudIndex += 1;
    }
  }
  clouds.instanceMatrix.needsUpdate = true;
  if (clouds.instanceColor) clouds.instanceColor.needsUpdate = true;

  const windmill = buildWindmill();
  const windmillMaterials = {
    stone: new THREE.MeshStandardMaterial({ color: "#ab9d88", roughness: 0.95 }),
    plaster: new THREE.MeshStandardMaterial({ color: "#efdfc8", roughness: 0.92 }),
    wood: new THREE.MeshStandardMaterial({ color: "#5b402f", roughness: 0.9 }),
    sail: new THREE.MeshStandardMaterial({ color: "#f2e3c8", roughness: 0.85 }),
  };

  const dispose = () => {
    fieldMaterial.dispose();
    if (fieldMap) fieldMap.dispose();
    hillMaterial.dispose();
    hillGeometry.dispose();
    treeMaterial.dispose();
    coneGeometry.dispose();
    cloudMaterial.dispose();
    cloudGeometry.dispose();
    Object.values(windmillMaterials).forEach((material) => material.dispose());
    Object.values(windmill).forEach((geometry) => geometry.dispose());
  };

  return {
    fieldMaterial,
    hillMaterial,
    treeMaterial,
    cloudMaterial,
    hills,
    trees,
    clouds,
    windmill,
    windmillMaterials,
    dispose,
  };
}

type Props = {
  progressRef: ProgressRef;
  quality: Quality;
};

/**
 * Everything beyond the page: a sunlit field skirt that hides the desk at
 * street level, rolling pastel hills, distant pines, cloud banks and the
 * windmill. It arrives with the village and folds away with it, so the closed
 * book and the final composition are untouched.
 */
export default function Landscape({ progressRef, quality }: Props) {
  const root = useRef<THREE.Group>(null);
  const mill = useRef<THREE.Group>(null);
  const world = useMemo(() => buildWorld(quality), [quality]);

  useFrame(() => {
    const rise = villageRiseAt(progressRef.current);
    const visible = rise > 0.002;
    if (root.current) root.current.visible = visible;
    if (mill.current) mill.current.visible = rise > 0.12;

    const fade = Math.min(1, rise);
    const depth = fade > 0.55;
    world.fieldMaterial.opacity = fade;
    world.fieldMaterial.depthWrite = depth;
    world.hillMaterial.opacity = fade;
    world.hillMaterial.depthWrite = depth;
    world.treeMaterial.opacity = fade;
    world.treeMaterial.depthWrite = depth;
    world.cloudMaterial.opacity = fade * 0.92;
  });

  return (
    <group ref={root} visible={false}>
      {/* Painted field continuing to the fog: the street-level horizon must
          never reveal the desk under the book. */}
      <mesh
        position={[CENTRE[0], -0.035, CENTRE[1]]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={world.fieldMaterial}
        renderOrder={-2}
      >
        <planeGeometry args={[360, 360, 1, 1]} />
      </mesh>

      <primitive object={world.hills} renderOrder={-1} />
      <primitive object={world.trees} renderOrder={0} />
      <primitive object={world.clouds} renderOrder={6} />

      <group
        ref={mill}
        position={[MILL_HILL.x, MILL_TOP - 0.65, MILL_HILL.z]}
        rotation={[0, 0.38, 0]}
        scale={1.12}
      >
        <mesh geometry={world.windmill.stone} material={world.windmillMaterials.stone} />
        <mesh geometry={world.windmill.plaster} material={world.windmillMaterials.plaster} />
        <mesh geometry={world.windmill.wood} material={world.windmillMaterials.wood} />
        <mesh geometry={world.windmill.sail} material={world.windmillMaterials.sail} />
      </group>
    </group>
  );
}
