"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeParts, seeded } from "@/world/lib/geometry";
import type { GeometryPart } from "@/world/lib/geometry";
import { campfireAt } from "@/world/timeline";
import type { ProgressRef } from "@/types/journey";

/**
 * The final campfire terrace, authored in village-local coordinates with the
 * ground at y=0. The integrator mounts this inside the village group, which
 * already carries the `BOOK.villageY` page offset.
 *
 * Everything is deterministic: all geometry, stones, seats and ember phases are
 * generated once in `useMemo`. `useFrame` only mutates existing objects and
 * attribute buffers, so arriving at p=1 from either direction looks the same
 * and there is no per-frame allocation. Structural presence is purely
 * `campfireAt(p)`; the flicker, embers and smoke are decorative clock motion
 * that can be frozen for still captures via `animateAmbient`.
 */

/** Where the fire sits in village-local space, just short of her final stop. */
export const CAMPFIRE_X = -27.35;
export const CAMPFIRE_Z = 24.72;

const STONE_COUNT = 14;
const EMBER_COUNT = 90;
const SMOKE_COUNT = 22;
const TWO_PI = Math.PI * 2;

let softDiscCache: THREE.Texture | null = null;

/**
 * Soft round sprite used for embers, smoke and (in StarField) stars. Generated
 * from a canvas at runtime so there is no asset and no network request. The
 * null return is only ever used during SSR, where nothing is mounted.
 */
function softDiscTexture(): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  if (softDiscCache) return softDiscCache;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.35, "rgba(255,255,255,0.72)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  softDiscCache = texture;
  return texture;
}

function useSoftDiscTexture(): THREE.Texture | null {
  return useMemo(() => softDiscTexture(), []);
}

type EmberField = {
  positions: Float32Array;
  base: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
  sway: Float32Array;
  start: Float32Array;
  rise: Float32Array;
};

/** Rising sparks above the fire. Seeded once, wrapped forever. */
function buildEmbers(count: number): EmberField {
  const random = seeded(90210);
  const positions = new Float32Array(count * 3);
  const base = new Float32Array(count * 2);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sway = new Float32Array(count);
  const start = new Float32Array(count);
  const rise = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const angle = random() * TWO_PI;
    const radius = 0.04 + random() * 0.24;
    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius;
    base[i * 2] = bx;
    base[i * 2 + 1] = bz;
    phases[i] = random() * TWO_PI;
    speeds[i] = 0.22 + random() * 0.4;
    sway[i] = 0.02 + random() * 0.055;
    start[i] = 0.16 + random() * 0.18;
    rise[i] = 0.38 + random() * 0.72;
    positions[i * 3] = bx;
    positions[i * 3 + 1] = start[i] + random() * rise[i];
    positions[i * 3 + 2] = bz;
  }
  return { positions, base, phases, speeds, sway, start, rise };
}

type SmokeField = {
  positions: Float32Array;
  base: Float32Array;
  phases: Float32Array;
  start: Float32Array;
  rise: Float32Array;
  speed: Float32Array;
  sway: Float32Array;
};

/** A thin, slow column above the flames. Same buffer is reused each frame. */
function buildSmoke(count: number): SmokeField {
  const random = seeded(4815);
  const positions = new Float32Array(count * 3);
  const base = new Float32Array(count * 2);
  const phases = new Float32Array(count);
  const start = new Float32Array(count);
  const rise = new Float32Array(count);
  const speed = new Float32Array(count);
  const sway = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const angle = random() * TWO_PI;
    const radius = 0.02 + random() * 0.12;
    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius;
    base[i * 2] = bx;
    base[i * 2 + 1] = bz;
    phases[i] = random() * TWO_PI;
    start[i] = 0.5 + random() * 0.2;
    rise[i] = 1.0 + random() * 1.1;
    speed[i] = 0.035 + random() * 0.045;
    sway[i] = 0.04 + random() * 0.1;
    positions[i * 3] = bx;
    positions[i * 3 + 1] = start[i] + (phases[i] / TWO_PI) * rise[i];
    positions[i * 3 + 2] = bz;
  }
  return { positions, base, phases, start, rise, speed, sway };
}

function compose(
  position: THREE.Vector3,
  rotation: THREE.Euler,
  scale: THREE.Vector3,
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    position,
    new THREE.Quaternion().setFromEuler(rotation),
    scale,
  );
}

function addBox(
  parts: GeometryPart[],
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
): void {
  parts.push({
    geometry: new THREE.BoxGeometry(width, height, depth),
    matrix: compose(
      new THREE.Vector3(x, y, z),
      new THREE.Euler(0, yaw, 0),
      new THREE.Vector3(1, 1, 1),
    ),
  });
}

export default function Campfire({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const flameOuter = useRef<THREE.Mesh>(null);
  const flameMid = useRef<THREE.Mesh>(null);
  const flameCore = useRef<THREE.Mesh>(null);
  const emberGeometry = useRef<THREE.BufferGeometry>(null);
  const emberMaterial = useRef<THREE.PointsMaterial>(null);
  const smokeGeometry = useRef<THREE.BufferGeometry>(null);
  const smokeMaterial = useRef<THREE.PointsMaterial>(null);
  const embers = useMemo(() => buildEmbers(EMBER_COUNT), []);
  const smoke = useMemo(() => buildSmoke(SMOKE_COUNT), []);
  const sprite = useSoftDiscTexture();

  const built = useMemo(() => {
    const stone = new THREE.MeshStandardMaterial({
      color: "#8d857d",
      roughness: 0.94,
      metalness: 0,
      flatShading: true,
      transparent: true,
      opacity: 0,
    });
    const charred = new THREE.MeshStandardMaterial({
      color: "#3b2b24",
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0,
    });
    const bark = new THREE.MeshStandardMaterial({
      color: "#78563d",
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: 0,
    });
    const blanket = new THREE.MeshStandardMaterial({
      color: "#a2707e",
      roughness: 0.98,
      metalness: 0,
      transparent: true,
      opacity: 0,
    });
    const mallow = new THREE.MeshStandardMaterial({
      color: "#f0dcc2",
      roughness: 0.85,
      metalness: 0,
      transparent: true,
      opacity: 0,
    });
    const flameOuterMaterial = new THREE.MeshBasicMaterial({
      color: "#ff7438",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    const flameMidMaterial = new THREE.MeshBasicMaterial({
      color: "#ffa34d",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    const flameCoreMaterial = new THREE.MeshBasicMaterial({
      color: "#ffe2a2",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });

    const solid = [stone, charred, bark, blanket, mallow];

    // ---- Fire ring -------------------------------------------------------
    const stoneGeometry = new THREE.DodecahedronGeometry(1, 0);
    const stones = new THREE.InstancedMesh(
      stoneGeometry,
      stone,
      STONE_COUNT,
    );
    const stoneRandom = seeded(7441);
    const stoneColor = new THREE.Color();
    const stoneTints = ["#918a82", "#7f7870", "#a39a90", "#89817a"];
    for (let i = 0; i < STONE_COUNT; i += 1) {
      const angle = (i / STONE_COUNT) * TWO_PI + (stoneRandom() - 0.5) * 0.16;
      const radius = 0.42 + (stoneRandom() - 0.5) * 0.045;
      const scale = 0.07 + stoneRandom() * 0.035;
      stones.setMatrixAt(
        i,
        compose(
          new THREE.Vector3(
            Math.cos(angle) * radius,
            scale * 0.62,
            Math.sin(angle) * radius,
          ),
          new THREE.Euler(
            stoneRandom() * 0.7,
            stoneRandom() * TWO_PI,
            stoneRandom() * 0.7,
          ),
          new THREE.Vector3(scale, scale * 0.78, scale * 0.9),
        ),
      );
      stoneColor.set(stoneTints[i % stoneTints.length]);
      stones.setColorAt(i, stoneColor);
    }
    stones.instanceMatrix.needsUpdate = true;
    if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
    stones.frustumCulled = false;

    // ---- Crossed fire logs ----------------------------------------------
    const logGeometry = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
    const fireLogs = new THREE.InstancedMesh(logGeometry, charred, 4);
    const logSpecs: Array<[number, number, number, number, number]> = [
      [0.08, 0.085, 0.02, 0.35, 0.82],
      [-0.06, 0.13, 0.05, -0.7, 0.72],
      [0.02, 0.105, -0.04, 1.35, 0.76],
      [0.0, 0.18, 0.0, 0.7, 0.52],
    ];
    for (let i = 0; i < logSpecs.length; i += 1) {
      const [x, y, z, yaw, length] = logSpecs[i];
      fireLogs.setMatrixAt(
        i,
        compose(
          new THREE.Vector3(x, y, z),
          new THREE.Euler(0, yaw, Math.PI / 2),
          new THREE.Vector3(0.075, length, 0.075),
        ),
      );
    }
    fireLogs.instanceMatrix.needsUpdate = true;
    fireLogs.frustumCulled = false;

    // ---- Flame shell ----------------------------------------------------
    const flameGeometry = new THREE.ConeGeometry(1, 1, 9, 1, true);
    flameGeometry.translate(0, 0.5, 0);

    // ---- Seating, aligned with her final stop (local +x/+z of the fire) --
    const seats = new THREE.InstancedMesh(logGeometry, bark, 2);
    seats.setMatrixAt(
      0,
      compose(
        new THREE.Vector3(0.4, 0.17, 0.6),
        new THREE.Euler(0, 0.62, Math.PI / 2),
        new THREE.Vector3(0.17, 0.94, 0.17),
      ),
    );
    seats.setMatrixAt(
      1,
      compose(
        new THREE.Vector3(-0.52, 0.16, -0.66),
        new THREE.Euler(0, -0.5, Math.PI / 2),
        new THREE.Vector3(0.16, 0.84, 0.16),
      ),
    );
    seats.instanceMatrix.needsUpdate = true;
    seats.frustumCulled = false;

    // ---- Folded blanket -------------------------------------------------
    const blanketParts: GeometryPart[] = [];
    addBox(blanketParts, 0.22, 0.055, 0.4, 0.76, 0.028, 0.18, 0.3);
    addBox(blanketParts, 0.18, 0.05, 0.32, 0.76, 0.08, 0.18, 0.38);
    addBox(blanketParts, 0.14, 0.035, 0.24, 0.76, 0.122, 0.18, 0.46);
    const blanketGeometry = mergeParts(blanketParts);

    // ---- Firewood stack -------------------------------------------------
    const firewood = new THREE.InstancedMesh(logGeometry, bark, 3);
    firewood.setMatrixAt(
      0,
      compose(
        new THREE.Vector3(1.02, 0.055, 0.82),
        new THREE.Euler(0, 0.16, Math.PI / 2),
        new THREE.Vector3(0.055, 0.6, 0.055),
      ),
    );
    firewood.setMatrixAt(
      1,
      compose(
        new THREE.Vector3(1.02, 0.055, 0.7),
        new THREE.Euler(0, 0.2, Math.PI / 2),
        new THREE.Vector3(0.05, 0.52, 0.05),
      ),
    );
    firewood.setMatrixAt(
      2,
      compose(
        new THREE.Vector3(1.02, 0.16, 0.76),
        new THREE.Euler(0, 0.1, Math.PI / 2),
        new THREE.Vector3(0.048, 0.48, 0.048),
      ),
    );
    firewood.instanceMatrix.needsUpdate = true;
    firewood.frustumCulled = false;

    // ---- Marshmallow stick ----------------------------------------------
    const stickGeometry = new THREE.CylinderGeometry(0.011, 0.016, 0.8, 5, 1);
    const marshmallowGeometry = new THREE.SphereGeometry(0.055, 10, 8);

    return {
      materials: {
        solid,
        blanket,
        stick: bark,
        mallow,
        flameOuter: flameOuterMaterial,
        flameMid: flameMidMaterial,
        flameCore: flameCoreMaterial,
      },
      stones,
      fireLogs,
      flameGeometry,
      seats,
      blanketGeometry,
      firewood,
      stickGeometry,
      marshmallowGeometry,
    };
  }, []);

  useFrame((state) => {
    const p = progressRef.current;
    const presence = campfireAt(p);
    const visible = presence > 0.004;
    const time = animateAmbient ? state.clock.elapsedTime : 0.85;
    const flicker =
      0.5 +
      0.5 *
        Math.sin(time * 8.3 + 0.7) *
        (0.65 + 0.35 * Math.sin(time * 3.1 + 1.9));

    const materials = built.materials;
    for (let i = 0; i < materials.solid.length; i += 1) {
      const material = materials.solid[i];
      material.opacity = presence;
      // Transparent geometry at near-zero opacity must not write depth or it
      // can punch an invisible hole through the stars behind the fire.
      material.depthWrite = presence > 0.55;
    }

    if (flameOuter.current) {
      const mesh = flameOuter.current;
      mesh.scale.set(
        0.28 * (0.92 + 0.14 * Math.sin(time * 7.7 + 0.4)),
        0.96 * (0.84 + 0.22 * flicker),
        0.28 * (0.92 + 0.14 * Math.cos(time * 6.9 + 1.1)),
      );
      mesh.position.x = Math.sin(time * 5.2) * 0.012;
      mesh.position.z = Math.cos(time * 4.4) * 0.012;
      mesh.rotation.y = time * 0.42;
      mesh.rotation.z = Math.sin(time * 2.8) * 0.045;
    }
    if (flameMid.current) {
      const mesh = flameMid.current;
      mesh.scale.set(
        0.195 * (0.94 + 0.12 * Math.sin(time * 8.9 + 2.2)),
        0.74 * (0.86 + 0.2 * (1 - flicker)),
        0.195 * (0.94 + 0.12 * Math.cos(time * 7.3 + 0.8)),
      );
      mesh.rotation.y = -time * 0.55;
      mesh.rotation.z = Math.cos(time * 3.3 + 0.6) * 0.04;
    }
    if (flameCore.current) {
      const mesh = flameCore.current;
      mesh.scale.set(
        0.125 * (0.96 + 0.08 * Math.sin(time * 10.1 + 1.4)),
        0.5 * (0.9 + 0.16 * flicker),
        0.125 * (0.96 + 0.08 * Math.cos(time * 9.4)),
      );
      mesh.rotation.y = time * 0.7;
    }

    materials.flameOuter.opacity = presence * (0.32 + 0.08 * flicker);
    materials.flameMid.opacity = presence * (0.48 + 0.07 * flicker);
    materials.flameCore.opacity = presence * (0.72 + 0.06 * flicker);

    if (emberMaterial.current) {
      emberMaterial.current.opacity = presence * 0.9;
    }
    if (smokeMaterial.current) {
      smokeMaterial.current.opacity = presence * 0.11;
    }

    if (light.current) {
      light.current.visible = visible;
      light.current.intensity = visible
        ? presence * (9.8 + 2.4 * flicker)
        : 0;
    }

    if (root.current) {
      root.current.visible = visible;
      root.current.scale.setScalar(0.92 + presence * 0.08);
    }

    if (!visible) return;

    const emberGeometryValue = emberGeometry.current;
    if (emberGeometryValue) {
      const attribute = emberGeometryValue.attributes.position;
      if (attribute instanceof THREE.BufferAttribute) {
        const data = attribute.array as Float32Array;
        for (let i = 0; i < EMBER_COUNT; i += 1) {
          const phase = embers.phases[i];
          const cycle = (phase / TWO_PI + time * embers.speeds[i]) % 1;
          const sway = embers.sway[i];
          const baseX = embers.base[i * 2];
          const baseZ = embers.base[i * 2 + 1];
          data[i * 3] =
            baseX + Math.sin(time * 0.85 + phase) * sway;
          data[i * 3 + 1] =
            embers.start[i] + cycle * embers.rise[i];
          data[i * 3 + 2] =
            baseZ + Math.cos(time * 0.7 + phase * 1.3) * sway;
        }
        attribute.needsUpdate = true;
      }
    }

    const smokeGeometryValue = smokeGeometry.current;
    if (smokeGeometryValue) {
      const attribute = smokeGeometryValue.attributes.position;
      if (attribute instanceof THREE.BufferAttribute) {
        const data = attribute.array as Float32Array;
        for (let i = 0; i < SMOKE_COUNT; i += 1) {
          const phase = smoke.phases[i];
          const cycle = (phase / TWO_PI + time * smoke.speed[i]) % 1;
          const spread = smoke.sway[i] * (0.5 + cycle);
          data[i * 3] =
            smoke.base[i * 2] + Math.sin(time * 0.4 + phase) * spread;
          data[i * 3 + 1] =
            smoke.start[i] + cycle * smoke.rise[i];
          data[i * 3 + 2] =
            smoke.base[i * 2 + 1] +
            Math.cos(time * 0.33 + phase * 1.4) * spread;
        }
        attribute.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={root} position={[CAMPFIRE_X, 0, CAMPFIRE_Z]} visible={false}>
      {/* One draw each: ring, crossed logs, seat pair, firewood bundle. */}
      <primitive object={built.stones} />
      <primitive object={built.fireLogs} />
      <primitive object={built.seats} />
      <primitive object={built.firewood} />

      {/* Three nested additive cones read as a low, soft flame. */}
      <mesh
        ref={flameOuter}
        geometry={built.flameGeometry}
        material={built.materials.flameOuter}
        position={[0, 0.05, 0]}
        renderOrder={3}
      />
      <mesh
        ref={flameMid}
        geometry={built.flameGeometry}
        material={built.materials.flameMid}
        position={[0, 0.06, 0]}
        renderOrder={4}
      />
      <mesh
        ref={flameCore}
        geometry={built.flameGeometry}
        material={built.materials.flameCore}
        position={[0, 0.07, 0]}
        renderOrder={5}
      />

      {/* Rising sparks. Positions are written in place; buffers never grow. */}
      <points frustumCulled={false} renderOrder={6}>
        <bufferGeometry ref={emberGeometry}>
          <bufferAttribute
            attach="attributes-position"
            args={[embers.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={emberMaterial}
          map={sprite ?? undefined}
          color="#ffb267"
          size={0.052}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>

      {/* Soft smoke column, very low opacity so it never masks the stars. */}
      <points frustumCulled={false} renderOrder={2}>
        <bufferGeometry ref={smokeGeometry}>
          <bufferAttribute
            attach="attributes-position"
            args={[smoke.positions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={smokeMaterial}
          map={sprite ?? undefined}
          color="#8d8297"
          size={0.24}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </points>

      <mesh
        geometry={built.blanketGeometry}
        material={built.materials.blanket}
        position={[0, 0, 0]}
      />
      <mesh
        geometry={built.stickGeometry}
        material={built.materials.stick}
        position={[0.42, 0.42, 0.28]}
        rotation={[0, -0.5, 0.85]}
      />
      <mesh
        geometry={built.marshmallowGeometry}
        material={built.materials.mallow}
        position={[0.156, 0.684, 0.136]}
      />

      <pointLight
        ref={light}
        position={[0, 0.85, 0]}
        color="#ffb066"
        intensity={0}
        distance={12}
        decay={2}
      />
    </group>
  );
}
