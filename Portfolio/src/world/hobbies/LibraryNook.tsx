"use client";

/**
 * The Reading Nook: a deep garden bench under a rose trellis, buried in
 * dog-eared volumes. Tall stacks lean against the arm, a narrow shelf holds
 * invented neutral spines, and an open book waits face-down on the cushion.
 */

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import {
  BOOK_COLORS,
  GARDEN_Y,
  gardenGeometry,
  gardenMaterials,
  instanceMesh,
  type InstanceSpec,
} from "@/world/hobbies/shared";

const BENCH_X = 0.15;

type BookSpec = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  color: string;
};

function stackBooks(
  origin: [number, number, number],
  count: number,
  seed: number,
  direction: 1 | -1 = 1,
): BookSpec[] {
  const random = seeded(seed);
  const books: BookSpec[] = [];
  let height = 0;
  for (let index = 0; index < count; index += 1) {
    const thickness = 0.035 + random() * 0.035;
    const width = 0.22 + random() * 0.11;
    const depth = 0.16 + random() * 0.08;
    height += thickness / 2;
    const drift = (random() - 0.5) * 0.055;
    books.push({
      position: [
        origin[0] + drift + index * 0.004 * direction,
        origin[1] + height,
        origin[2] + (random() - 0.5) * 0.03,
      ],
      rotation: [0, (random() - 0.5) * 0.34, 0],
      scale: [width, thickness, depth],
      color: BOOK_COLORS[Math.floor(random() * BOOK_COLORS.length)],
    });
    height += thickness / 2 + 0.004;
  }
  return books;
}

type Props = { quality?: QualityTier };

export default function LibraryNook({ quality = "high" }: Props) {
  const materials = useMemo(gardenMaterials, []);
  const geometry = useMemo(gardenGeometry, []);

  const { covers, pages, shelfSpines } = useMemo(() => {
    const random = seeded(4242);
    const coverSpecs: BookSpec[] = [];
    const pageSpecs: BookSpec[] = [];

    const stacks: Array<[[number, number, number], number, number]> = [
      [[0.94, GARDEN_Y, -0.16], 9, 11],
      [[-0.98, GARDEN_Y, 0.16], 7, 23],
      [[1.28, GARDEN_Y, 0.28], 5, 37],
      [[-0.12, GARDEN_Y + 0.48, 0.12], 3, 41],
    ];
    stacks.forEach(([origin, count, seed]) => {
      stackBooks(origin, count, seed).forEach((book) => {
        const [w, t, d] = book.scale;
        coverSpecs.push({
          ...book,
          position: [
            book.position[0],
            book.position[1] - 0.002,
            book.position[2],
          ],
        });
        pageSpecs.push({
          ...book,
          position: [
            book.position[0],
            book.position[1],
            book.position[2] + 0.006,
          ],
          scale: [w * 0.88, t * 0.72, d * 0.9],
          color: "#f3e7cd",
        });
      });
    });

    // A short, low bookcase against the hedge: three shelves of thin spines.
    const spines: BookSpec[] = [];
    const shelfY = [0.28, 0.68, 1.08];
    shelfY.forEach((y, shelfIndex) => {
      let cursor = -0.46;
      while (cursor < 0.42) {
        const thickness = 0.028 + random() * 0.038;
        const height = 0.4 + random() * 0.16;
        const lean = cursor > 0.34 ? -0.2 - random() * 0.1 : (random() - 0.5) * 0.05;
        spines.push({
          position: [cursor + thickness / 2, GARDEN_Y + y + height / 2 + 0.03, 0],
          rotation: [0, 0, lean],
          scale: [thickness, height, 0.16 + random() * 0.05],
          color: BOOK_COLORS[(shelfIndex * 3 + Math.floor(random() * 9)) % BOOK_COLORS.length],
        });
        cursor += thickness + 0.008;
      }
    });

    const coverGeometry = new THREE.BoxGeometry(1, 1, 1);
    const pageGeometry = new THREE.BoxGeometry(1, 1, 1);
    return {
      covers: instanceMesh(
        coverGeometry,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78 }),
        coverSpecs,
        true,
        true,
      ),
      pages: instanceMesh(
        pageGeometry,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }),
        pageSpecs,
        false,
        true,
      ),
      shelfSpines: instanceMesh(
        pageGeometry,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 }),
        spines,
        false,
        true,
      ),
    };
  }, []);

  const vines = useMemo(() => {
    const random = seeded(5150);
    const leaves: InstanceSpec[] = [];
    const blooms: InstanceSpec[] = [];
    for (let i = 0; i < 54; i += 1) {
      const x = (random() - 0.5) * 3.7;
      leaves.push({
        position: [x, 1.72 + random() * 0.52, -0.52 + (random() - 0.5) * 0.24],
        scale: 0.5 + random() * 0.6,
        color: random() < 0.4 ? "#6d8a58" : "#93aa77",
      });
      if (i % 5 === 0) {
        blooms.push({
          position: [x + 0.06, 1.74 + random() * 0.46, -0.42],
          scale: 0.7 + random() * 0.5,
          color: random() < 0.5 ? "#e8a0b9" : "#f3e6c8",
        });
      }
    }
    return {
      leaves: instanceMesh(geometry.leafBlob, materials.leaf, leaves),
      blooms: instanceMesh(
        geometry.roseBloom,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.74 }),
        blooms,
      ),
    };
  }, [geometry, materials]);

  return (
    <group position={[-31.0, 0, 8.2]} rotation={[0, Math.PI / 2, 0]}>
      {/* Mossy flagstone footing. */}
      <mesh
        position={[0.15, GARDEN_Y + 0.008, -0.25]}
        material={materials.terrace}
        receiveShadow
      >
        <boxGeometry args={[3.5, 0.018, 1.7]} />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => {
        const random = seeded(800 + index);
        const angle = Math.PI + (index / 14) * Math.PI;
        return (
          <mesh
            key={`border-${index}`}
            position={[
              0.15 + Math.cos(angle) * (1.72 + random() * 0.08),
              GARDEN_Y + 0.05,
              -0.2 + Math.sin(angle) * (0.7 + random() * 0.04),
            ]}
            scale={[0.72 + random() * 0.4, 0.5 + random() * 0.3, 0.62 + random() * 0.3]}
            rotation={[random(), random() * 3, random() * 0.4]}
            material={random() < 0.4 ? materials.stoneShade : materials.stone}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[0.18, 0]} />
          </mesh>
        );
      })}

      {/* Trellis and its arch. */}
      {[-1.9, 1.9].map((x) => (
        <mesh
          key={`trellis-${x}`}
          position={[x, GARDEN_Y + 1.1, -0.56]}
          material={materials.timber}
          castShadow
        >
          <boxGeometry args={[0.075, 2.2, 0.075]} />
        </mesh>
      ))}
      {[0.32, 0.72, 1.12, 1.52, 1.94].map((y) => (
        <mesh
          key={`rail-${y}`}
          position={[0.15, GARDEN_Y + y, -0.56]}
          material={materials.woodDark}
          castShadow
        >
          <boxGeometry args={[3.8, 0.045, 0.04]} />
        </mesh>
      ))}
      {[-0.9, -0.3, 0.3, 0.9].map((x) => (
        <mesh
          key={`lattice-${x}`}
          position={[0.15 + x, GARDEN_Y + 1.1, -0.58]}
          rotation={[0, 0, x * 0.28]}
          material={materials.woodPale}
        >
          <boxGeometry args={[0.032, 2.0, 0.03]} />
        </mesh>
      ))}
      <mesh
        position={[0.15, GARDEN_Y + 2.24, -0.56]}
        rotation={[0.12, 0, 0]}
        material={materials.timber}
        castShadow
      >
        <boxGeometry args={[4.1, 0.1, 0.12]} />
      </mesh>
      <primitive object={vines.leaves} />
      <primitive object={vines.blooms} />

      {/* Bench: deep seat, slatted back, broad arms. */}
      <group position={[BENCH_X, GARDEN_Y, 0]}>
        <mesh
          position={[0, 0.44, 0.02]}
          material={materials.woodWarm}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.68, 0.09, 0.58]} />
        </mesh>
        <mesh position={[0, 0.505, 0.02]} material={materials.clothPink} castShadow>
          <boxGeometry args={[1.5, 0.075, 0.5]} />
        </mesh>
        {[-0.7, 0.7].map((x) => (
          <mesh
            key={`leg-${x}`}
            position={[x, 0.2, 0]}
            material={materials.woodDark}
            castShadow
          >
            <boxGeometry args={[0.12, 0.42, 0.5]} />
          </mesh>
        ))}
        {[-0.56, 0, 0.56].map((x) => (
          <mesh
            key={`back-${x}`}
            position={[x, 0.86, -0.3]}
            rotation={[-0.12, 0, 0]}
            material={materials.woodPale}
            castShadow
          >
            <boxGeometry args={[0.34, 0.72, 0.055]} />
          </mesh>
        ))}
        {[-0.82, 0.82].map((x) => (
          <mesh
            key={`arm-${x}`}
            position={[x, 0.68, 0.06]}
            material={materials.woodDark}
            castShadow
          >
            <boxGeometry args={[0.09, 0.08, 0.58]} />
          </mesh>
        ))}
        {/* Draped quilt, folded twice over the east arm. */}
        <mesh
          position={[0.78, 0.54, 0.08]}
          rotation={[0, 0, -0.24]}
          material={materials.quilt}
          castShadow
        >
          <boxGeometry args={[0.5, 0.16, 0.56]} />
        </mesh>
        <mesh
          position={[0.7, 0.38, 0.1]}
          rotation={[0.05, 0.1, -0.32]}
          material={materials.quilt}
          castShadow
        >
          <boxGeometry args={[0.34, 0.4, 0.48]} />
        </mesh>
        <mesh
          position={[0.56, 0.31, 0.22]}
          rotation={[0.12, 0.3, -0.5]}
          material={materials.ribbon}
        >
          <boxGeometry args={[0.05, 0.3, 0.02]} />
        </mesh>

        {/* The abandoned open book, spine up on the cushion. */}
        <group position={[-0.24, 0.55, 0.02]} rotation={[0, 0.16, 0]}>
          <mesh position={[0, 0.02, 0]} material={materials.leatherDeep} castShadow>
            <boxGeometry args={[0.34, 0.035, 0.24]} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={`page-${side}`}>
              <mesh
                position={[side * 0.085, 0.052, 0]}
                rotation={[0, 0, side * 0.12]}
                material={materials.page}
                castShadow
              >
                <boxGeometry args={[0.16, 0.02, 0.22]} />
              </mesh>
              <mesh
                position={[side * 0.086, 0.064, 0]}
                rotation={[0, 0, side * 0.12]}
                material={materials.pageShade}
              >
                <boxGeometry args={[0.155, 0.004, 0.21]} />
              </mesh>
            </group>
          ))}
          <mesh
            position={[-0.16, 0.055, 0.09]}
            rotation={[0.5, 0.4, 0.2]}
            material={materials.rose}
          >
            <boxGeometry args={[0.06, 0.002, 0.035]} />
          </mesh>
          <mesh position={[0.02, 0.04, 0.115]} material={materials.ribbon}>
            <boxGeometry args={[0.02, 0.004, 0.11]} />
          </mesh>
        </group>
      </group>

      <primitive object={covers} />
      <primitive object={pages} />

      {/* Shallow bookcase, back against the hedge. */}
      <group position={[-1.62, GARDEN_Y, -0.72]} rotation={[0, 0.16, 0]}>
        <mesh position={[0, 0.12, 0]} material={materials.woodDark} castShadow>
          <boxGeometry args={[1.0, 0.24, 0.28]} />
        </mesh>
        {[0.24, 0.64, 1.04, 1.44].map((y) => (
          <mesh key={`shelf-${y}`} position={[0, y, 0]} material={materials.woodWarm} castShadow>
            <boxGeometry args={[1.02, 0.04, 0.28]} />
          </mesh>
        ))}
        {[-0.49, 0.49].map((x) => (
          <mesh key={`side-${x}`} position={[x, 0.72, 0]} material={materials.woodDark} castShadow>
            <boxGeometry args={[0.04, 1.44, 0.28]} />
          </mesh>
        ))}
        <mesh position={[0, 1.46, 0]} material={materials.woodDark} castShadow>
          <boxGeometry args={[1.06, 0.05, 0.3]} />
        </mesh>
      </group>
      <group position={[-1.62, 0, -0.72]} rotation={[0, 0.16, 0]}>
        <primitive object={shelfSpines} />
      </group>

      {/* Side table and the mug that has gone cold. */}
      <group position={[1.42, GARDEN_Y, 0.3]}>
        <mesh position={[0, 0.52, 0]} material={materials.woodPale} castShadow>
          <cylinderGeometry args={[0.27, 0.24, 0.055, 10]} />
        </mesh>
        <mesh position={[0, 0.26, 0]} material={materials.woodDark} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 0.5, 8]} />
        </mesh>
        <mesh position={[0, 0.03, 0]} material={materials.woodDark} castShadow>
          <cylinderGeometry args={[0.19, 0.21, 0.05, 8]} />
        </mesh>
        <mesh position={[0.08, 0.58, 0.03]} material={materials.creamBloom} castShadow>
          <cylinderGeometry args={[0.055, 0.048, 0.1, 10]} />
        </mesh>
        <mesh position={[0.14, 0.595, 0.03]} material={materials.creamBloom} rotation={[0, 0, 0.1]}>
          <torusGeometry args={[0.032, 0.009, 5, 8, Math.PI * 1.4]} />
        </mesh>
        <mesh position={[-0.1, 0.555, -0.02]} rotation={[0, 0.5, 0]} material={materials.gold}>
          <torusGeometry args={[0.05, 0.006, 5, 12]} />
        </mesh>
        <mesh position={[-0.1, 0.555, 0.012]} material={materials.gold}>
          <torusGeometry args={[0.05, 0.006, 5, 12]} />
        </mesh>
      </group>

      {/* Lantern hung from the trellis. */}
      <group position={[0.32, GARDEN_Y, 0.02]}>
        <mesh position={[0, 2.02, 0]} material={materials.iron}>
          <cylinderGeometry args={[0.006, 0.006, 0.4, 4]} />
        </mesh>
        <mesh position={[0, 1.8, 0]} material={materials.iron}>
          <coneGeometry args={[0.14, 0.08, 4]} />
        </mesh>
        <mesh position={[0, 1.7, 0]} material={materials.glassWarm}>
          <boxGeometry args={[0.14, 0.16, 0.14]} />
        </mesh>
        {[-1, 1].map((x) =>
          [-1, 1].map((z) => (
            <mesh key={`frame-${x}:${z}`} position={[x * 0.08, 1.7, z * 0.08]} material={materials.iron}>
              <boxGeometry args={[0.01, 0.17, 0.01]} />
            </mesh>
          )),
        )}
        <mesh position={[0, 1.61, 0]} material={materials.iron}>
          <boxGeometry args={[0.19, 0.02, 0.19]} />
        </mesh>
        {quality !== "low" && (
          <pointLight
            position={[0, 1.65, 0.1]}
            color="#ffc98a"
            intensity={quality === "high" ? 3.0 : 1.8}
            distance={4.6}
            decay={2}
          />
        )}
      </group>

      {/* Small potted ivy at the bench's west foot. */}
      <group position={[-1.1, GARDEN_Y, 0.4]}>
        <mesh position={[0, 0.12, 0]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.15, 0.11, 0.22, 9]} />
        </mesh>
        {Array.from({ length: 7 }, (_, index) => {
          const random = seeded(910 + index);
          return (
            <mesh
              key={`ivy-${index}`}
              position={[
                (random() - 0.5) * 0.24,
                0.27 + random() * 0.2,
                (random() - 0.5) * 0.2,
              ]}
              scale={0.45 + random() * 0.35}
              material={index % 3 === 0 ? materials.leafPale : materials.leaf}
              castShadow
            >
              <icosahedronGeometry args={[0.11, 0]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
