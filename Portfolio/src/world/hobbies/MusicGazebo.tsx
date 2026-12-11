"use client";

/**
 * The Music Gazebo: a scalloped rose dome on six timber posts, holding a
 * grand piano with real keys and an open lid, plus a violin resting on its
 * stand. The floor is raised two shallow steps above the garden.
 */

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import {
  FLOWER_COLORS,
  GARDEN_Y,
  gardenGeometry,
  gardenMaterials,
  instanceMesh,
  type InstanceSpec,
} from "@/world/hobbies/shared";

const RADIUS = 1.82;
const FLOOR_TOP = GARDEN_Y + 0.24;
const POST_HEIGHT = 2.3;
const POST_RADIUS = 1.62;

function grandCaseGeometry(depth: number, expand = 1): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.74 * expand, 0);
  s.lineTo(0.7 * expand, 0);
  s.lineTo(0.7 * expand, 0.26);
  s.bezierCurveTo(
    0.86 * expand,
    0.66 * expand,
    0.58 * expand,
    1.16 * expand,
    0.2 * expand,
    1.28 * expand,
  );
  s.quadraticCurveTo(0.04 * expand, 1.36 * expand, -0.12 * expand, 1.3 * expand);
  s.bezierCurveTo(
    -0.44 * expand,
    1.28 * expand,
    -0.58 * expand,
    1.02 * expand,
    -0.62 * expand,
    0.9 * expand,
  );
  s.lineTo(-0.74 * expand, 0.24);
  s.closePath();
  const geometry = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function violinGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.2);
  s.bezierCurveTo(0.06, -0.18, 0.09, -0.12, 0.07, -0.08);
  s.bezierCurveTo(0.12, -0.06, 0.13, 0, 0.09, 0.05);
  s.bezierCurveTo(0.12, 0.1, 0.09, 0.16, 0.04, 0.16);
  s.quadraticCurveTo(0, 0.14, -0.04, 0.16);
  s.bezierCurveTo(-0.09, 0.16, -0.12, 0.1, -0.09, 0.05);
  s.bezierCurveTo(-0.13, 0, -0.12, -0.06, -0.07, -0.08);
  s.bezierCurveTo(-0.09, -0.12, -0.06, -0.18, 0, -0.2);
  const geometry = new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geometry.computeVertexNormals();
  return geometry;
}

const GRAND_CASE = grandCaseGeometry(0.24);
const GRAND_LID = (() => {
  const lid = grandCaseGeometry(0.035, 1.02);
  lid.translate(0.76, 0, 0);
  return lid;
})();
const VIOLIN_BODY = violinGeometry();

function Piano({ materials }: { materials: ReturnType<typeof gardenMaterials> }) {
  const keys = useMemo(() => {
    const whiteKeys = [];
    const blackKeys = [];
    const spacing = 0.0206;
    const whiteCount = 52;
    for (let index = 0; index < whiteCount; index += 1) {
      const x = (index - (whiteCount - 1) / 2) * spacing;
      whiteKeys.push({
        position: [x, 0.798, 0.1] as [number, number, number],
        scale: [spacing * 0.82, 0.014, 0.135] as [number, number, number],
      });
      const octaveIndex = index % 7;
      if ([0, 1, 3, 4, 5].includes(octaveIndex) && index < 49) {
        blackKeys.push({
          position: [x + spacing * 0.5, 0.808, 0.072] as [
            number,
            number,
            number,
          ],
          scale: [spacing * 0.46, 0.02, 0.085] as [number, number, number],
        });
      }
    }
    return {
      white: instanceMesh(
        new THREE.BoxGeometry(1, 1, 1),
        materials.ivory,
        whiteKeys,
        false,
        true,
      ),
      black: instanceMesh(
        new THREE.BoxGeometry(1, 1, 1),
        materials.ebony,
        blackKeys,
        false,
        true,
      ),
    };
  }, [materials]);

  return (
    <group position={[0, FLOOR_TOP, 0.2]}>
      {/* Case and open lid. */}
      <mesh
        geometry={GRAND_CASE}
        position={[0, 0.49, 0]}
        material={materials.pianoBlack}
        castShadow
        receiveShadow
      />
      <group position={[-0.76, 0.74, 0]} rotation={[0, 0, 0.58]}>
        <mesh geometry={GRAND_LID} material={materials.pianoBlack} castShadow />
        <mesh
          position={[0.58, 0.045, -0.6]}
          rotation={[0, 0, 0.58]}
          material={materials.gold}
        >
          <cylinderGeometry args={[0.012, 0.012, 0.86, 5]} />
        </mesh>
      </group>
      {/* Lid prop. */}
      <mesh
        position={[0.2, 0.98, -0.6]}
        rotation={[0, 0, 0.5]}
        material={materials.gold}
      >
        <cylinderGeometry args={[0.01, 0.014, 0.52, 5]} />
      </mesh>

      {/* Keyboard cheek blocks and keybed. */}
      <mesh position={[0, 0.72, 0.12]} material={materials.pianoBlack} castShadow>
        <boxGeometry args={[1.16, 0.1, 0.24]} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={`cheek-${x}`} position={[x, 0.77, 0.08]} material={materials.pianoBlack}>
          <boxGeometry args={[0.1, 0.08, 0.3]} />
        </mesh>
      ))}
      <primitive object={keys.white} />
      <primitive object={keys.black} />

      {/* Music desk with a sheet of ruled music. */}
      <group position={[0, 0.96, -0.15]} rotation={[-0.36, 0, 0]}>
        <mesh material={materials.woodDark} castShadow>
          <boxGeometry args={[0.6, 0.025, 0.3]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} material={materials.page}>
          <boxGeometry args={[0.42, 0.008, 0.27]} />
        </mesh>
        {[0.06, 0.03, -0.02, -0.06].map((y, index) => (
          <mesh key={`staff-${index}`} position={[0, 0.026, y]} material={materials.ink}>
            <boxGeometry args={[0.32, 0.002, 0.0025]} />
          </mesh>
        ))}
        {[0.06, 0.02, -0.03, 0.04].map((x, index) => (
          <mesh key={`note-${index}`} position={[x, 0.03, 0.02 - index * 0.02]} material={materials.ink}>
            <sphereGeometry args={[0.007, 6, 4]} />
          </mesh>
        ))}
      </group>

      {/* Three legs and brass casters. */}
      {(
        [
          [-0.55, -0.16],
          [0.55, -0.16],
          [0.02, -1.08],
        ] as const
      ).map(([x, z]) => (
        <group key={`leg-${x}:${z}`} position={[x, 0, z]}>
          <mesh
            position={[0, 0.25, 0]}
            rotation={[x * 0.05, 0, z * 0.03]}
            material={materials.pianoBlack}
            castShadow
          >
            <cylinderGeometry args={[0.04, 0.055, 0.5, 8]} />
          </mesh>
          <mesh position={[0, 0.03, 0]} material={materials.gold}>
            <sphereGeometry args={[0.055, 8, 6]} />
          </mesh>
        </group>
      ))}

      {/* Player's bench with a rumpled velvet cushion. */}
      <group position={[0, 0, 0.78]}>
        <mesh position={[0, 0.48, 0]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[0.82, 0.06, 0.32]} />
        </mesh>
        <mesh position={[0, 0.54, 0]} material={materials.leather} castShadow>
          <boxGeometry args={[0.76, 0.07, 0.3]} />
        </mesh>
        {[-0.32, 0.32].map((x) =>
          [-0.1, 0.1].map((z) => (
            <mesh
              key={`bench-leg-${x}:${z}`}
              position={[x, 0.24, z]}
              material={materials.woodDark}
              castShadow
            >
              <boxGeometry args={[0.05, 0.48, 0.05]} />
            </mesh>
          )),
        )}
        <mesh
          position={[0.45, 0.56, 0.02]}
          rotation={[0.1, 0.4, -0.15]}
          material={materials.ribbon}
        >
          <boxGeometry args={[0.05, 0.36, 0.015]} />
        </mesh>
      </group>
    </group>
  );
}

function Violin({ materials }: { materials: ReturnType<typeof gardenMaterials> }) {
  return (
    <group position={[-1.24, FLOOR_TOP, 0.12]} rotation={[0, 0.5, 0]}>
      {/* Tripod stand. */}
      {[0, 1, 2].map((index) => {
        const angle = (index / 3) * Math.PI * 2;
        return (
          <mesh
            key={`stand-leg-${index}`}
            position={[Math.cos(angle) * 0.16, 0.3, Math.sin(angle) * 0.16]}
            rotation={[Math.sin(angle) * 0.35, 0, -Math.cos(angle) * 0.35]}
            material={materials.woodDark}
            castShadow
          >
            <cylinderGeometry args={[0.012, 0.018, 0.62, 5]} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.6, 0]} material={materials.woodDark} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.1, 6]} />
      </mesh>
      <mesh position={[0, 0.68, 0]} rotation={[0.12, 0, 0]} material={materials.woodWarm} castShadow>
        <boxGeometry args={[0.42, 0.035, 0.16]} />
      </mesh>

      {/* The violin itself, leaning back against the stand. */}
      <group position={[0, 0.82, 0.01]} rotation={[-0.28, 0.1, 0.16]} scale={1.25}>
        <mesh geometry={VIOLIN_BODY} material={materials.woodWarm} castShadow />
        <mesh
          geometry={VIOLIN_BODY}
          scale={[0.9, 0.94, 0.5]}
          position={[0, 0, 0.022]}
          material={materials.woodPale}
        />
        <mesh position={[0, 0.29, 0.02]} material={materials.woodDark}>
          <boxGeometry args={[0.032, 0.32, 0.035]} />
        </mesh>
        <mesh position={[0, 0.47, 0.025]} rotation={[0, 0, 0]} material={materials.ink}>
          <torusGeometry args={[0.03, 0.012, 6, 10, Math.PI * 1.6]} />
        </mesh>
        <mesh position={[0, 0.04, 0.03]} material={materials.woodDark}>
          <boxGeometry args={[0.07, 0.025, 0.02]} />
        </mesh>
        {[-0.018, -0.006, 0.006, 0.018].map((x) => (
          <mesh key={`string-${x}`} position={[x, 0.27, 0.045]} material={materials.page}>
            <boxGeometry args={[0.0025, 0.4, 0.0025]} />
          </mesh>
        ))}
        {[-0.033, 0.033].map((x) => (
          <mesh key={`f-hole-${x}`} position={[x, 0.04, 0.045]} rotation={[0, 0, x * 2]} material={materials.ink}>
            <boxGeometry args={[0.008, 0.07, 0.004]} />
          </mesh>
        ))}
      </group>

      {/* Bow laid across the stand shelf. */}
      <mesh position={[0.18, 0.71, 0.04]} rotation={[0, 0.3, Math.PI / 2]} material={materials.woodDark}>
        <cylinderGeometry args={[0.008, 0.004, 0.66, 5]} />
      </mesh>
      <mesh position={[0.18, 0.71, 0.06]} rotation={[0, 0.3, Math.PI / 2]} material={materials.page}>
        <boxGeometry args={[0.005, 0.6, 0.004]} />
      </mesh>
    </group>
  );
}

type Props = { quality?: QualityTier };

export default function MusicGazebo({ quality = "high" }: Props) {
  const materials = useMemo(gardenMaterials, []);
  const geometry = useMemo(gardenGeometry, []);

  const railing = useMemo(() => {
    const rails: InstanceSpec[] = [];
    const balusters: InstanceSpec[] = [];
    const posts = Array.from({ length: 6 }, (_, index) => {
      const angle = -Math.PI / 2 + Math.PI / 6 + (index / 6) * Math.PI * 2;
      return angle;
    });
    posts.forEach((angle, index) => {
      const next = posts[(index + 1) % posts.length];
      const midAngle = angle + Math.PI / 6;
      if (Math.sin(midAngle) < -0.72) return; // Front entrance: leave it open.
      const x = Math.cos(midAngle) * POST_RADIUS;
      const z = Math.sin(midAngle) * POST_RADIUS;
      const chord = 2 * POST_RADIUS * Math.sin(Math.PI / 6);
      const tangent = midAngle + Math.PI / 2;
      rails.push({
        position: [x, FLOOR_TOP + 0.92, z] as [number, number, number],
        rotation: [0, -tangent, 0] as [number, number, number],
        scale: [chord * 0.94, 0.05, 0.045] as [number, number, number],
      });
      rails.push({
        position: [x, FLOOR_TOP + 0.52, z] as [number, number, number],
        rotation: [0, -tangent, 0] as [number, number, number],
        scale: [chord * 0.94, 0.035, 0.03] as [number, number, number],
      });
      for (let step = 1; step < 5; step += 1) {
        const ratio = step / 5;
        const a = angle + (next - angle) * ratio;
        balusters.push({
          position: [
            Math.cos(a) * POST_RADIUS,
            FLOOR_TOP + 0.53,
            Math.sin(a) * POST_RADIUS,
          ] as [number, number, number],
          scale: [0.022, 0.78, 0.022] as [number, number, number],
        });
      }
    });
    return {
      rails: instanceMesh(
        new THREE.BoxGeometry(1, 1, 1),
        materials.woodDark,
        rails,
        true,
        true,
      ),
      balusters: instanceMesh(
        new THREE.BoxGeometry(1, 1, 1),
        materials.woodPale,
        balusters,
        true,
        true,
      ),
    };
  }, [materials]);

  const garlands = useMemo(() => {
    const random = seeded(6060);
    const leaves = [];
    const blooms = [];
    for (let index = 0; index < 84; index += 1) {
      const angle = random() * Math.PI * 2;
      const height = 1.0 + random() * 1.55;
      const postAngle = Math.round(angle / (Math.PI / 3)) * (Math.PI / 3) - Math.PI / 2;
      const usePost = random() < 0.45;
      const radius = usePost ? POST_RADIUS + (random() - 0.5) * 0.14 : 1.0 + random() * 0.85;
      leaves.push({
        position: [
          Math.cos(usePost ? postAngle : angle) * radius,
          FLOOR_TOP + height,
          Math.sin(usePost ? postAngle : angle) * radius,
        ] as [number, number, number],
        scale: 0.45 + random() * 0.6,
        color: random() < 0.4 ? "#647f51" : "#8da773",
      });
      if (index % 5 === 0) {
        blooms.push({
          position: [
            Math.cos(usePost ? postAngle : angle) * (radius + 0.04),
            FLOOR_TOP + height + 0.06,
            Math.sin(usePost ? postAngle : angle) * (radius + 0.04),
          ] as [number, number, number],
          scale: 0.7 + random() * 0.5,
          color: FLOWER_COLORS[index % FLOWER_COLORS.length],
        });
      }
    }
    // A fragrant drift of roses along the dome rim.
    for (let index = 0; index < 22; index += 1) {
      const angle = (index / 22) * Math.PI * 2;
      blooms.push({
        position: [
          Math.cos(angle) * (POST_RADIUS + 0.04),
          FLOOR_TOP + POST_HEIGHT + 0.04,
          Math.sin(angle) * (POST_RADIUS + 0.04),
        ] as [number, number, number],
        scale: 0.8 + (index % 3) * 0.18,
        color: index % 4 === 0 ? "#f3e6c8" : "#e8a0b9",
      });
    }
    return {
      leaves: instanceMesh(geometry.leafBlob, materials.leaf, leaves),
      blooms: instanceMesh(
        geometry.roseBloom,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 }),
        blooms,
      ),
    };
  }, [geometry, materials]);

  const domeRibs = useMemo(() => {
    const ribs = [];
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, FLOOR_TOP + POST_HEIGHT + 0.93, 0),
        new THREE.Vector3(
          Math.cos(angle) * 1.42,
          FLOOR_TOP + POST_HEIGHT + 0.56,
          Math.sin(angle) * 1.42,
        ),
        new THREE.Vector3(
          Math.cos(angle) * (POST_RADIUS + 0.05),
          FLOOR_TOP + POST_HEIGHT + 0.035,
          Math.sin(angle) * (POST_RADIUS + 0.05),
        ),
      );
      ribs.push(
        new THREE.TubeGeometry(curve, 8, 0.022, 4, false),
      );
    }
    return ribs;
  }, []);

  return (
    // South lawn, across the rill from the walled garden: the Round 2 spot is
    // now inside the mansion footprint.
    <group position={[-23.2, 0, 1.0]}>
      {/* Two low stone ruffles raise the floor above the grass. */}
      <mesh position={[0, GARDEN_Y + 0.035, 0]} material={materials.stoneShade} receiveShadow>
        <cylinderGeometry args={[RADIUS + 0.2, RADIUS + 0.26, 0.07, 10]} />
      </mesh>
      <mesh position={[0, GARDEN_Y + 0.1, 0]} material={materials.stone} receiveShadow>
        <cylinderGeometry args={[RADIUS + 0.1, RADIUS + 0.16, 0.08, 10]} />
      </mesh>
      {/* Timber dance floor. */}
      <mesh position={[0, FLOOR_TOP - 0.035, 0]} material={materials.woodPale} receiveShadow castShadow>
        <cylinderGeometry args={[RADIUS, RADIUS, 0.07, 8]} />
      </mesh>
      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        return (
          <mesh
            key={`floor-board-${index}`}
            position={[Math.cos(angle) * 0.92, FLOOR_TOP + 0.002, Math.sin(angle) * 0.92]}
            rotation={[0, -angle, 0]}
            material={materials.woodWarm}
          >
            <boxGeometry args={[1.76, 0.008, 0.09]} />
          </mesh>
        );
      })}

      {/* Posts and their simple capitals. */}
      {Array.from({ length: 6 }, (_, index) => {
        const angle = -Math.PI / 2 + Math.PI / 6 + (index / 6) * Math.PI * 2;
        const x = Math.cos(angle) * POST_RADIUS;
        const z = Math.sin(angle) * POST_RADIUS;
        return (
          <group key={`post-${index}`} position={[x, 0, z]}>
            <mesh
              position={[0, FLOOR_TOP + POST_HEIGHT / 2, 0]}
              rotation={[0, -angle, 0]}
              material={materials.timber}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.075, 0.09, POST_HEIGHT, 7]} />
            </mesh>
            <mesh position={[0, FLOOR_TOP + POST_HEIGHT - 0.05, 0]} rotation={[0, -angle, 0]} material={materials.woodDark} castShadow>
              <boxGeometry args={[0.2, 0.1, 0.2]} />
            </mesh>
          </group>
        );
      })}

      <primitive object={railing.rails} />
      <primitive object={railing.balusters} />

      {/* A cream fascia ring and the rose dome. */}
      <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.creamBloom}>
        <torusGeometry args={[POST_RADIUS + 0.02, 0.07, 6, 24]} />
      </mesh>
      <mesh position={[0, FLOOR_TOP + POST_HEIGHT - 0.18, 0]} scale={[1, 0.55, 1]} material={materials.roseDeep} castShadow>
        <sphereGeometry args={[2.02, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.43]} />
      </mesh>
      {domeRibs.map((rib, index) => (
        <mesh key={`rib-${index}`} geometry={rib} material={materials.creamBloom} />
      ))}
      {/* Scalloped valance around the rim. */}
      {Array.from({ length: 18 }, (_, index) => {
        const angle = (index / 18) * Math.PI * 2;
        return (
          <mesh
            key={`scallop-${index}`}
            position={[
              Math.cos(angle) * (POST_RADIUS + 0.01),
              FLOOR_TOP + POST_HEIGHT - 0.02,
              Math.sin(angle) * (POST_RADIUS + 0.01),
            ]}
            rotation={[0, -angle, Math.PI]}
            material={materials.roseDeep}
          >
            <coneGeometry args={[0.12, 0.2, 6]} />
          </mesh>
        );
      })}
      {/* Finial. */}
      <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 0.93, 0]} material={materials.gold}>
        <sphereGeometry args={[0.13, 10, 8]} />
      </mesh>
      <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 1.12, 0]} material={materials.gold}>
        <coneGeometry args={[0.055, 0.28, 6]} />
      </mesh>

      <primitive object={garlands.leaves} />
      <primitive object={garlands.blooms} />

      <Piano materials={materials} />
      <Violin materials={materials} />

      {/* Hanging lantern beneath the dome. */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 0.42, 0]} material={materials.iron}>
          <cylinderGeometry args={[0.007, 0.007, 0.55, 4]} />
        </mesh>
        <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 0.14, 0]} material={materials.iron}>
          <coneGeometry args={[0.18, 0.1, 6]} />
        </mesh>
        <mesh position={[0, FLOOR_TOP + POST_HEIGHT + 0.01, 0]} material={materials.glassWarm}>
          <boxGeometry args={[0.18, 0.2, 0.18]} />
        </mesh>
        {[-1, 1].map((x) =>
          [-1, 1].map((z) => (
            <mesh
              key={`gazebo-lantern-${x}:${z}`}
              position={[x * 0.1, FLOOR_TOP + POST_HEIGHT + 0.01, z * 0.1]}
              material={materials.iron}
            >
              <boxGeometry args={[0.012, 0.22, 0.012]} />
            </mesh>
          )),
        )}
        {quality !== "low" && (
          <pointLight
            position={[0, FLOOR_TOP + POST_HEIGHT, 0.2]}
            color="#ffc98a"
            intensity={quality === "high" ? 3.8 : 2.4}
            distance={6.5}
            decay={2}
          />
        )}
      </group>

      {/* Potted flowers flanking the entrance. */}
      {[
        [-1.05, -1.35],
        [1.05, -1.35],
      ].map(([x, z], index) => (
        <group key={`urn-${index}`} position={[x, GARDEN_Y, z]}>
          <mesh position={[0, 0.18, 0]} material={materials.stoneLight} castShadow>
            <cylinderGeometry args={[0.18, 0.13, 0.36, 8]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} material={materials.grassDeep}>
            <sphereGeometry args={[0.15, 7, 5]} />
          </mesh>
          {Array.from({ length: 5 }, (_, bloom) => {
            const random = seeded(720 + index * 7 + bloom);
            return (
              <mesh
                key={`bloom-${bloom}`}
                position={[
                  (random() - 0.5) * 0.26,
                  0.42 + random() * 0.13,
                  (random() - 0.5) * 0.24,
                ]}
                scale={0.75 + random() * 0.4}
                material={
                  bloom % 3 === 0
                    ? materials.rose
                    : bloom % 3 === 1
                      ? materials.creamBloom
                      : materials.lavenderBloom
                }
              >
                <icosahedronGeometry args={[0.06, 0]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}
