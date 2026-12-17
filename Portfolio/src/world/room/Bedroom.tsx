"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import { PALETTE } from "@/world/config";
import type { ProgressRef } from "@/types/journey";
import { bedroomAt, bookOnDeskAt } from "@/world/timeline";
import {
  clothTexture,
  coverTexture,
  paperTexture,
  plasterTexture,
  woodTexture,
} from "@/world/assets/proceduralTextures";
import { BedroomDust } from "@/world/effects/MagicParticles";
import { ROOM } from "@/world/room/roomConfig";

/**
 * The bedroom is a human-scale set near the world origin (1 unit = 1 metre),
 * separate from the authored kingdom scale on the far side of the book. The
 * camera dives from this room through the open cover; the particle wash and
 * follow-fall (M3) carry the scale change. See DECISIONS.md, item 15.
 *
 * Layout is fixed so the camera keys and the avatar mount can share it:
 * floor y=0, walls 2.95 high, no front wall (the camera sits at its opening).
 */
export { ROOM } from "@/world/room/roomConfig";

const WALL_T = 0.16;
const WIN = {
  left: 1.15,
  right: 2.45,
  bottom: 1.08,
  top: 1.95,
  archR: 0.65,
} as const;

/** A cached texture is shared; clone before changing repeat or wrap. */
function tiled(
  source: THREE.Texture | null,
  rx: number,
  ry: number,
): THREE.Texture | null {
  if (!source) return null;
  const texture = source.clone();
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(rx, ry);
  texture.needsUpdate = true;
  return texture;
}

type FadeEntry = {
  material: THREE.Material;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
};

/**
 * Material opacity fade for a whole set. Presence is a pure function of `p`,
 * so the room fades identically forwards and backwards. Materials marked
 * `userData.skipFade` animate their own opacity (the book's rune glow).
 */
function FadeGroup({
  progressRef,
  presence,
  children,
}: {
  progressRef: ProgressRef;
  presence: (p: number) => number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const entries = useRef<FadeEntry[]>([]);
  const last = useRef(-1);

  useEffect(() => {
    const found: FadeEntry[] = [];
    group.current?.traverse((object) => {
      const withMaterial = object as THREE.Object3D & {
        material?: THREE.Material | THREE.Material[];
      };
      if (!withMaterial.material) return;
      const materials = Array.isArray(withMaterial.material)
        ? withMaterial.material
        : [withMaterial.material];
      for (const material of materials) {
        if (!material || material.userData.skipFade) continue;
        if (found.some((entry) => entry.material === material)) continue;
        found.push({
          material,
          opacity: material.opacity,
          transparent: material.transparent,
          depthWrite: material.depthWrite,
        });
      }
    });
    entries.current = found;
    last.current = -1;
  }, []);

  useFrame(() => {
    const value = clamp(presence(progressRef.current));
    if (Math.abs(value - last.current) < 0.0005) return;
    last.current = value;
    if (group.current) group.current.visible = value > 0.004;
    const fading = value < 0.999;
    for (const entry of entries.current) {
      const { material } = entry;
      material.transparent = fading || entry.transparent;
      material.opacity = entry.opacity * value;
      material.depthWrite = fading ? false : entry.depthWrite;
    }
  });

  return <group ref={group}>{children}</group>;
}

function RoomLights({ progressRef }: { progressRef: ProgressRef }) {
  const windowLight = useRef<THREE.PointLight>(null);
  const pendantLight = useRef<THREE.PointLight>(null);
  const bounceLight = useRef<THREE.PointLight>(null);
  useFrame(() => {
    const presence = bedroomAt(progressRef.current);
    if (windowLight.current) windowLight.current.intensity = 5.6 * presence;
    if (pendantLight.current) pendantLight.current.intensity = 3.4 * presence;
    if (bounceLight.current) bounceLight.current.intensity = 1.5 * presence;
  });
  return (
    <>
      <pointLight
        ref={windowLight}
        position={[1.8, 2.0, -3.9]}
        color="#ffd9a6"
        intensity={5.6}
        distance={8}
        decay={2}
      />
      <pointLight
        ref={pendantLight}
        position={[-0.2, 2.18, 0.3]}
        color="#ffd3a0"
        intensity={3.4}
        distance={7}
        decay={2}
      />
      {/* warm bounce so her seated figure reads against the desk */}
      <pointLight
        ref={bounceLight}
        position={[0.4, 1.7, -0.9]}
        color="#ffe2c4"
        intensity={1.5}
        distance={4.5}
        decay={2}
      />
    </>
  );
}

function FairyLights() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const bulbs = useMemo(() => {
    const count = 16;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      points.push(
        new THREE.Vector3(
          -4.25 + t * 5.1,
          2.44 - Math.sin(Math.PI * t) * 0.34,
          -4.36,
        ),
      );
    }
    return points;
  }, []);
  const geometry = useMemo(() => new THREE.SphereGeometry(0.032, 8, 8), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffd98f", fog: false }),
    [],
  );

  useEffect(() => {
    if (!mesh.current) return;
    const matrix = new THREE.Matrix4();
    bulbs.forEach((point, index) => {
      matrix.makeTranslation(point.x, point.y, point.z);
      mesh.current?.setMatrixAt(index, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [bulbs]);

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, bulbs.length]}
      frustumCulled={false}
    />
  );
}

function Curtain({ x }: { x: number }) {
  const pleats = [-0.075, -0.025, 0.025, 0.075];
  return (
    <group>
      {pleats.map((offset, i) => (
        <mesh
          key={offset}
          position={[x + offset, 1.92, -4.3 + (i % 2 ? 0.02 : -0.015)]}
          castShadow
        >
          <cylinderGeometry args={[0.052, 0.062, 1.6, 7]} />
          <meshStandardMaterial
            color={i % 2 ? "#c98fa4" : "#d59aae"}
            roughness={0.92}
            metalness={0}
          />
        </mesh>
      ))}
    </group>
  );
}

function WallArt({
  x,
  y,
  w,
  h,
  color,
  moon = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  moon?: boolean;
}) {
  return (
    <group position={[x, y, -4.52]}>
      <mesh castShadow>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.05]} />
        <meshStandardMaterial
          color="#c8a76a"
          roughness={0.5}
          metalness={0.25}
        />
      </mesh>
      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {moon ? (
        <mesh position={[0.08, 0.06, 0.035]}>
          <torusGeometry args={[0.13, 0.026, 8, 24, Math.PI * 1.45]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            roughness={0.4}
            metalness={0.4}
          />
        </mesh>
      ) : (
        <>
          <mesh position={[0, -0.02, 0.035]}>
            <sphereGeometry args={[0.11, 16, 12]} />
            <meshStandardMaterial color="#a8b99b" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.2, 0.035]}>
            <cylinderGeometry args={[0.035, 0.05, 0.26, 10]} />
            <meshStandardMaterial color="#8a6b4f" roughness={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Desk() {
  const topY = ROOM.deskTopY;
  return (
    <group>
      {/* top */}
      <RoundedBox
        args={[ROOM.deskWidth, 0.075, ROOM.deskDepth]}
        radius={0.026}
        smoothness={3}
        position={[0, topY - 0.0375, ROOM.deskCenterZ]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#c79a7f" roughness={0.62} metalness={0.04} />
      </RoundedBox>
      {/* apron */}
      <mesh position={[0, topY - 0.125, -1.42]} castShadow>
        <boxGeometry args={[2.5, 0.14, 0.07]} />
        <meshStandardMaterial color="#b98e74" roughness={0.7} />
      </mesh>
      {/* legs */}
      {(
        [
          [-1.22, -1.48],
          [1.22, -1.48],
          [-1.22, -3.22],
          [1.22, -3.22],
        ] as const
      ).map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, topY / 2 - 0.04, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.038, topY - 0.08, 10]} />
          <meshStandardMaterial color="#8f6a51" roughness={0.72} />
        </mesh>
      ))}
      {/* drawer stack on the right */}
      <group position={[0.86, 0.47, -2.6]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.62, 0.92]} />
          <meshStandardMaterial color="#a97f63" roughness={0.7} />
        </mesh>
        {[0.18, -0.02, -0.22].map((y) => (
          <group key={y} position={[0, y, 0.47]}>
            <mesh>
              <boxGeometry args={[0.62, 0.15, 0.03]} />
              <meshStandardMaterial color="#bd9377" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.02, 0.035]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                roughness={0.35}
                metalness={0.6}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Props that make the desk read as lived-in rather than a stage prop. */
function DeskThings({ animateAmbient }: { animateAmbient: boolean }) {
  const flame = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!flame.current) return;
    if (!animateAmbient) {
      flame.current.scale.set(1, 1, 1);
      return;
    }
    const t = state.clock.elapsedTime;
    flame.current.scale.set(
      1 + Math.sin(t * 9.3) * 0.08,
      1 + Math.sin(t * 13.1 + 1.4) * 0.16,
      1 + Math.cos(t * 8.1) * 0.08,
    );
  });
  return (
    <group>
      {/* mug */}
      <group position={[1.05, 0.955, -1.72]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.072, 0.062, 0.11, 18]} />
          <meshStandardMaterial color="#e8d3c0" roughness={0.55} />
        </mesh>
        <mesh position={[0.088, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.038, 0.012, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#e8d3c0" roughness={0.55} />
        </mesh>
      </group>
      {/* candle */}
      <group position={[-1.12, 0.86, -1.66]}>
        <mesh position={[0, 0.09, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.06, 0.18, 14]} />
          <meshStandardMaterial color="#f2e3c6" roughness={0.8} />
        </mesh>
        <mesh ref={flame} position={[0, 0.23, 0]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshBasicMaterial color="#ffc46b" />
        </mesh>
      </group>
      {/* small stack of books */}
      <group position={[-1.02, 0.89, -2.9]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 0.06, 0.34]} />
          <meshStandardMaterial color="#7d8f9c" roughness={0.85} />
        </mesh>
        <mesh position={[0.03, 0.075, 0.02]} rotation={[0, 0.16, 0]} castShadow>
          <boxGeometry args={[0.4, 0.075, 0.3]} />
          <meshStandardMaterial color="#b98b79" roughness={0.85} />
        </mesh>
        <mesh position={[-0.02, 0.145, -0.01]} rotation={[0, -0.1, 0]} castShadow>
          <boxGeometry args={[0.36, 0.06, 0.27]} />
          <meshStandardMaterial color="#cbb8a1" roughness={0.88} />
        </mesh>
      </group>
      {/* flowers in a small vase */}
      <group position={[1.2, 0.86, -3.02]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.055, 0.22, 14]} />
          <meshStandardMaterial color="#d8c6b4" roughness={0.4} />
        </mesh>
        {[
          [0.02, 0.4, 0.01, 0.15],
          [-0.06, 0.36, 0.03, -0.2],
          [0.07, 0.34, -0.03, 0.3],
        ].map(([x, h, z, tilt], i) => (
          <group key={i} position={[x, 0.22, z]} rotation={[0, 0, tilt]}>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.009, 0.012, h, 6]} />
              <meshStandardMaterial color="#7c8f68" roughness={0.9} />
            </mesh>
            <mesh position={[0, h, 0]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshStandardMaterial color={i % 2 ? "#c98fa4" : "#e0c48a"} roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * The lavender "KHUSLEN'S KINGDOM" prop. Cover is hinged on the back edge so
 * it swings up and away like a storybook lid, revealing a glowing page.
 */
function DeskBook({ progressRef }: { progressRef: ProgressRef }) {
  const hinge = useRef<THREE.Group>(null);
  const rune = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const coverMap = useMemo(() => coverTexture(), []);
  const paperMap = useMemo(() => {
    const texture = tiled(paperTexture(), 2, 2);
    return texture;
  }, []);

  useFrame(() => {
    const p = progressRef.current;
    // She leaps first, then the cover sweeps up and back beneath her feet.
    // Fold-close restores the closed cover so p=1 matches the opening.
    const open =
      smoothstep(0.112, 0.152, p) * (1 - smoothstep(0.95, 0.995, p));
    if (hinge.current) hinge.current.rotation.x = -1.98 * open;
    const presence = bookOnDeskAt(p) * bedroomAt(p);
    if (rune.current) rune.current.opacity = open * presence * 0.9;
    if (glow.current) glow.current.opacity = open * presence * 0.5;
  });

  const spineZ = ROOM.bookCenterZ - ROOM.bookDepth / 2;
  return (
    <group>
      {/* lower cover */}
      <mesh position={[0, ROOM.deskTopY + 0.025, ROOM.bookCenterZ]} castShadow>
        <boxGeometry args={[ROOM.bookWidth, 0.05, ROOM.bookDepth]} />
        <meshStandardMaterial color="#5d3c80" roughness={0.48} metalness={0.06} />
      </mesh>
      {/* page block */}
      <mesh position={[0, ROOM.deskTopY + 0.095, ROOM.bookCenterZ]} castShadow>
        <boxGeometry args={[1.44, 0.09, 1.82]} />
        <meshStandardMaterial
          map={paperMap ?? undefined}
          color="#fff8ea"
          roughness={0.86}
        />
      </mesh>
      {/* visible page top */}
      <mesh
        position={[0, ROOM.deskTopY + 0.141, ROOM.bookCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1.4, 1.78]} />
        <meshStandardMaterial
          map={paperMap ?? undefined}
          color="#fffaf0"
          roughness={0.9}
        />
      </mesh>
      {/* glowing rune on the open page */}
      <mesh
        position={[0, ROOM.deskTopY + 0.145, ROOM.bookCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.33, 0.365, 48]} />
        <meshBasicMaterial
          ref={rune}
          color="#ffd98a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          userData={{ skipFade: true }}
        />
      </mesh>
      <mesh
        position={[0, ROOM.deskTopY + 0.144, ROOM.bookCenterZ]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[0.33, 40]} />
        <meshBasicMaterial
          ref={glow}
          color="#c9a2ee"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          userData={{ skipFade: true }}
        />
      </mesh>

      {/* hinged cover group */}
      <group ref={hinge} position={[0, ROOM.deskTopY + 0.14, spineZ]}>
        <RoundedBox
          args={[ROOM.bookWidth, 0.05, ROOM.bookDepth]}
          radius={0.018}
          smoothness={3}
          position={[0, 0.025, ROOM.bookDepth / 2]}
          castShadow
        >
          <meshStandardMaterial
            color="#7d59a2"
            roughness={0.46}
            metalness={0.06}
          />
        </RoundedBox>
        {/* cover art: portrait texture read upright from the front edge */}
        <mesh
          position={[0, 0.053, ROOM.bookDepth / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[ROOM.bookWidth - 0.06, ROOM.bookDepth - 0.06]} />
          <meshStandardMaterial
            map={coverMap ?? undefined}
            color="#ffffff"
            roughness={0.44}
            metalness={0.08}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* gold bands */}
        {[0.34, 1.56].map((z) => (
          <mesh key={z} position={[0, 0.056, z]}>
            <boxGeometry args={[ROOM.bookWidth - 0.04, 0.006, 0.05]} />
            <meshStandardMaterial
              color={PALETTE.gold}
              roughness={0.32}
              metalness={0.55}
              emissive="#6a4a12"
              emissiveIntensity={0.18}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Bed() {
  return (
    <group position={[-3.55, 0, 0.3]}>
      {/* frame */}
      <RoundedBox
        args={[1.72, 0.3, 2.32]}
        radius={0.05}
        smoothness={3}
        position={[0, 0.2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#a57f63" roughness={0.65} />
      </RoundedBox>
      {/* mattress */}
      <RoundedBox
        args={[1.62, 0.24, 2.2]}
        radius={0.075}
        smoothness={4}
        position={[0, 0.44, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f2e7d8" roughness={0.92} />
      </RoundedBox>
      {/* duvet toward the foot */}
      <RoundedBox
        args={[1.68, 0.2, 1.5]}
        radius={0.08}
        smoothness={4}
        position={[0, 0.61, 0.35]}
        castShadow
      >
        <meshStandardMaterial color="#d9c1d6" roughness={0.94} />
      </RoundedBox>
      {/* knitted throw at the foot */}
      <RoundedBox
        args={[1.7, 0.07, 0.66]}
        radius={0.03}
        smoothness={3}
        position={[0, 0.735, 0.86]}
        castShadow
      >
        <meshStandardMaterial color="#c98fa4" roughness={0.95} />
      </RoundedBox>
      {/* pillows */}
      <RoundedBox
        args={[0.66, 0.16, 0.36]}
        radius={0.07}
        smoothness={4}
        position={[-0.42, 0.62, -0.78]}
        rotation={[0, 0.05, -0.04]}
        castShadow
      >
        <meshStandardMaterial color="#f6ecdd" roughness={0.95} />
      </RoundedBox>
      <RoundedBox
        args={[0.66, 0.16, 0.36]}
        radius={0.07}
        smoothness={4}
        position={[0.42, 0.62, -0.78]}
        rotation={[0, -0.04, 0.03]}
        castShadow
      >
        <meshStandardMaterial color="#eddccb" roughness={0.95} />
      </RoundedBox>
      {/* headboard against the back end */}
      <mesh position={[0, 0.6, -1.2]} castShadow>
        <boxGeometry args={[1.76, 1.2, 0.14]} />
        <meshStandardMaterial color="#c99aad" roughness={0.9} />
      </mesh>
    </group>
  );
}

function ShelfAndGarland() {
  return (
    <group>
      {/* shelf above the headboard */}
      <group position={[-4.32, 1.92, -0.35]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.06, 1.5]} />
          <meshStandardMaterial color="#a57f63" roughness={0.7} />
        </mesh>
        {[-0.5, 0.5].map((z) => (
          <mesh key={z} position={[0.1, -0.14, z]}>
            <boxGeometry args={[0.05, 0.24, 0.05]} />
            <meshStandardMaterial color="#8f6a51" roughness={0.8} />
          </mesh>
        ))}
        {[-0.52, -0.4, -0.28].map((z, i) => (
          <mesh
            key={z}
            position={[0, 0.14 + i * 0.008, z]}
            rotation={[0, 0, i % 2 ? 0.04 : -0.03]}
            castShadow
          >
            <boxGeometry args={[0.18, 0.24 + i * 0.015, 0.075]} />
            <meshStandardMaterial
              color={["#8b9a8b", "#b98b79", "#9b8fa8"][i]}
              roughness={0.88}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.14, 0.38]} castShadow>
          <cylinderGeometry args={[0.07, 0.055, 0.14, 12]} />
          <meshStandardMaterial color="#c08a6d" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.3, 0.38]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#7c946b" roughness={0.95} />
        </mesh>
      </group>
      <FairyLights />
    </group>
  );
}

function DeskFlowerVase() {
  // A second plant by the window sill keeps the corner alive.
  return (
    <group position={[2.62, 0, 1.15]}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.44, 14]} />
        <meshStandardMaterial color="#b98e74" roughness={0.85} />
      </mesh>
      {[
        [-0.14, 0.62, 0.02, 0.1],
        [0.02, 0.8, -0.03, -0.16],
        [0.15, 0.56, 0.04, 0.24],
        [-0.02, 0.46, 0.14, -0.3],
      ].map(([x, y, z, tilt], i) => (
        <group key={i} position={[x, 0.42, z]} rotation={[0, 0, tilt]}>
          <mesh position={[0, y / 2, 0]}>
            <cylinderGeometry args={[0.012, 0.016, y, 6]} />
            <meshStandardMaterial color="#74885f" roughness={0.9} />
          </mesh>
          <mesh position={[0, y, 0]} rotation={[0.5, 0.4, 0]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshStandardMaterial
              color={i % 2 ? "#8fa57c" : "#a8b99b"}
              roughness={0.95}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WindowView() {
  return (
    <group>
      {/* Through-window geometry, not a painted backdrop: sky plane, sun and
          two soft hills, framed by the arch. */}
      <mesh position={[0.7, 2.6, -19]}>
        <planeGeometry args={[30, 18]} />
        <meshBasicMaterial color="#dfe9f5" fog={false} />
      </mesh>
      <mesh position={[2.4, 2.35, -18.4]}>
        <circleGeometry args={[0.62, 32]} />
        <meshBasicMaterial color="#ffe8b8" fog={false} />
      </mesh>
      <mesh position={[0.4, 0.4, -13.5]} scale={[4.6, 1.7, 2.2]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial color="#a8b990" fog={false} />
      </mesh>
      <mesh position={[3.6, 0.5, -16]} scale={[6, 2.4, 2.4]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial color="#bcc9a8" fog={false} />
      </mesh>
    </group>
  );
}

function WindowFrame() {
  return (
    <group>
      {/* sill */}
      <mesh position={[1.8, 1.035, -4.5]} castShadow>
        <boxGeometry args={[1.62, 0.075, 0.24]} />
        <meshStandardMaterial color="#e6dac4" roughness={0.6} />
      </mesh>
      {/* jambs */}
      {[WIN.left - 0.045, WIN.right + 0.045].map((x) => (
        <mesh key={x} position={[x, 1.5, -4.51]} castShadow>
          <boxGeometry args={[0.09, 0.94, 0.12]} />
          <meshStandardMaterial color="#e6dac4" roughness={0.6} />
        </mesh>
      ))}
      {/* arch trim */}
      <mesh position={[1.8, 1.95, -4.5]}>
        <torusGeometry args={[0.7, 0.045, 8, 36, Math.PI]} />
        <meshStandardMaterial color="#e6dac4" roughness={0.6} />
      </mesh>
      {/* mullions */}
      <mesh position={[1.8, 1.58, -4.54]}>
        <boxGeometry args={[0.035, 0.9, 0.045]} />
        <meshStandardMaterial color="#efe4cf" roughness={0.6} />
      </mesh>
      <mesh position={[1.8, 1.55, -4.54]}>
        <boxGeometry args={[1.3, 0.035, 0.045]} />
        <meshStandardMaterial color="#efe4cf" roughness={0.6} />
      </mesh>
      {/* glass */}
      <mesh position={[1.8, 1.52, -4.57]}>
        <planeGeometry args={[1.26, 0.92]} />
        <meshStandardMaterial
          color="#cfe0ee"
          transparent
          opacity={0.08}
          roughness={0.15}
          metalness={0.1}
        />
      </mesh>
      <Curtain x={1.04} />
      <Curtain x={2.56} />
      {/* rod */}
      <mesh position={[1.8, 2.78, -4.33]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 1.96, 10]} />
        <meshStandardMaterial color="#b18b58" roughness={0.4} metalness={0.4} />
      </mesh>
    </group>
  );
}

function ClockAndArt() {
  return (
    <group>
      <WallArt x={-3.05} y={1.98} w={0.56} h={0.74} color="#d9c9dd" moon />
      <WallArt x={-1.85} y={1.9} w={0.72} h={0.54} color="#cdd6c2" />
      {/* wall clock above the desk */}
      <group position={[-0.55, 2.3, -4.54]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.05, 28]} />
          <meshStandardMaterial color="#efe2c9" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.031]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.235, 0.018, 8, 32]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            roughness={0.35}
            metalness={0.5}
          />
        </mesh>
        <mesh position={[0.015, 0.05, 0.045]}>
          <boxGeometry args={[0.015, 0.13, 0.008]} />
          <meshStandardMaterial color="#4a3f4f" roughness={0.7} />
        </mesh>
        <mesh position={[0.06, -0.02, 0.045]} rotation={[0, 0, -1.1]}>
          <boxGeometry args={[0.012, 0.16, 0.008]} />
          <meshStandardMaterial color="#4a3f4f" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function Ceiling() {
  const plasterMap = useMemo(() => tiled(plasterTexture(), 5, 5), []);
  return (
    <group>
      <mesh
        position={[0, ROOM.height, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[ROOM.half * 2, ROOM.half * 2]} />
        <meshStandardMaterial
          map={plasterMap ?? undefined}
          color="#f4e8d4"
          roughness={0.98}
        />
      </mesh>
      {/* pendant */}
      <group position={[-0.2, 0, 0.3]}>
        <mesh position={[0, 2.72, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.46, 6]} />
          <meshStandardMaterial color="#5b4d47" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.45, 0]} rotation={[0, 0, 0]} castShadow>
          <coneGeometry args={[0.27, 0.3, 20, 1, true]} />
          <meshStandardMaterial
            color="#e3c8b4"
            roughness={0.7}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 2.34, 0]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshBasicMaterial color="#ffdca0" />
        </mesh>
      </group>
    </group>
  );
}

export default function Bedroom({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  const floorMap = useMemo(() => tiled(woodTexture(), 5, 5), []);
  const wallMap = useMemo(() => tiled(plasterTexture(), 2, 1.6), []);
  const sideWallMap = useMemo(() => tiled(plasterTexture(), 3, 1.4), []);
  const rugMap = useMemo(() => tiled(clothTexture(), 3, 3), []);

  const wallShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-ROOM.half, 0);
    shape.lineTo(ROOM.half, 0);
    shape.lineTo(ROOM.half, ROOM.height);
    shape.lineTo(-ROOM.half, ROOM.height);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(WIN.left, WIN.bottom);
    hole.lineTo(WIN.right, WIN.bottom);
    hole.lineTo(WIN.right, WIN.top);
    hole.absarc(
      (WIN.left + WIN.right) / 2,
      WIN.top,
      WIN.archR,
      0,
      Math.PI,
      false,
    );
    hole.lineTo(WIN.left, WIN.bottom);
    hole.closePath();
    shape.holes.push(hole);
    return shape;
  }, []);
  const wallGeometry = useMemo(
    () =>
      new THREE.ExtrudeGeometry(wallShape, {
        depth: WALL_T,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    [wallShape],
  );

  return (
    <>
      <RoomLights progressRef={progressRef} />
      <FadeGroup progressRef={progressRef} presence={bedroomAt}>
        {/* floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[ROOM.half * 2, ROOM.half * 2]} />
          <meshStandardMaterial
            map={floorMap ?? undefined}
            color="#d8b596"
            roughness={0.72}
            metalness={0.02}
          />
        </mesh>
        {/* rug */}
        <mesh position={[0.15, 0.012, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.05, 48]} />
          <meshStandardMaterial
            map={rugMap ?? undefined}
            color="#cbb6c9"
            roughness={0.98}
          />
        </mesh>
        <mesh position={[0.15, 0.016, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.92, 2.05, 48]} />
          <meshStandardMaterial color="#e7d6ba" roughness={0.9} />
        </mesh>

        {/* back wall with the arched window cut out */}
        <mesh
          position={[0, 0, ROOM.back - WALL_T]}
          geometry={wallGeometry}
          receiveShadow
        >
          <meshStandardMaterial
            map={wallMap ?? undefined}
            color="#f0e2cc"
            roughness={0.97}
          />
        </mesh>
        {/* side walls */}
        <mesh position={[-ROOM.half - WALL_T / 2, ROOM.height / 2, 0]} receiveShadow>
          <boxGeometry args={[WALL_T, ROOM.height, ROOM.half * 2]} />
          <meshStandardMaterial
            map={sideWallMap ?? undefined}
            color="#f1e4cf"
            roughness={0.97}
          />
        </mesh>
        <mesh position={[ROOM.half + WALL_T / 2, ROOM.height / 2, 0]} receiveShadow>
          <boxGeometry args={[WALL_T, ROOM.height, ROOM.half * 2]} />
          <meshStandardMaterial
            map={sideWallMap ?? undefined}
            color="#efe2cc"
            roughness={0.97}
          />
        </mesh>
        {/* wainscot */}
        {[-ROOM.half, ROOM.half].map((x) => (
          <group key={x} position={[x - Math.sign(x) * 0.02, 0, 0]}>
            <mesh position={[0, 0.46, 0]}>
              <boxGeometry args={[0.04, 0.92, ROOM.half * 2]} />
              <meshStandardMaterial color="#aebd9f" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.94, 0]}>
              <boxGeometry args={[0.09, 0.06, ROOM.half * 2]} />
              <meshStandardMaterial color="#e9dcc4" roughness={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.46, ROOM.back + 0.02]}>
          <boxGeometry args={[ROOM.half * 2, 0.92, 0.04]} />
          <meshStandardMaterial color="#aebd9f" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.94, ROOM.back + 0.03]}>
          <boxGeometry args={[ROOM.half * 2, 0.06, 0.09]} />
          <meshStandardMaterial color="#e9dcc4" roughness={0.8} />
        </mesh>
        {/* skirting */}
        <mesh position={[0, 0.055, ROOM.back + 0.04]}>
          <boxGeometry args={[ROOM.half * 2, 0.11, 0.06]} />
          <meshStandardMaterial color="#e9dcc4" roughness={0.8} />
        </mesh>
        {[-ROOM.half, ROOM.half].map((x) => (
          <mesh key={x} position={[x - Math.sign(x) * 0.03, 0.055, 0]}>
            <boxGeometry args={[0.06, 0.11, ROOM.half * 2]} />
            <meshStandardMaterial color="#e9dcc4" roughness={0.8} />
          </mesh>
        ))}
        {/* crown trim */}
        <mesh position={[0, ROOM.height - 0.05, ROOM.back + 0.05]}>
          <boxGeometry args={[ROOM.half * 2, 0.1, 0.1]} />
          <meshStandardMaterial color="#e9dcc4" roughness={0.85} />
        </mesh>
        {[-ROOM.half, ROOM.half].map((x) => (
          <mesh key={x} position={[x - Math.sign(x) * 0.04, ROOM.height - 0.05, 0]}>
            <boxGeometry args={[0.08, 0.1, ROOM.half * 2]} />
            <meshStandardMaterial color="#e9dcc4" roughness={0.85} />
          </mesh>
        ))}

        <WindowView />
        <WindowFrame />
        <ClockAndArt />
        <Desk />
        <DeskThings animateAmbient={animateAmbient} />
        <Bed />
        <ShelfAndGarland />
        <DeskFlowerVase />
        <Ceiling />

        {/* sun shaft: a nearly invisible warm wedge carrying the motes */}
        <mesh
          position={[1.35, 1.15, -2.4]}
          rotation={[0.49, 0, 0]}
        >
          <boxGeometry args={[1.3, 0.006, 3.4]} />
          <meshBasicMaterial
            color="#ffe3ae"
            transparent
            opacity={0.035}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
        <BedroomDust progressRef={progressRef} />
      </FadeGroup>

      <FadeGroup
        progressRef={progressRef}
        presence={(p) => bookOnDeskAt(p) * bedroomAt(p)}
      >
        <DeskBook progressRef={progressRef} />
      </FadeGroup>
    </>
  );
}
