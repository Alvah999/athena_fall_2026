/**
 * Interior dressing for the inventor's cottage: the window desk, laptop,
 * sketchbooks and blueprints; brass globe and lamp; a packed shelf; the
 * ribbon-tied pink daybed; rugs, plants, hanging lavender and wall clutter.
 *
 * Everything is authored village-local. The room is small on purpose, so the
 * camera can step in through the south-east door and sit at the desk.
 */

"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import { instanceMesh, type InstanceSpec } from "@/world/hobbies/shared";
import {
  BOOK_COLORS,
  STUDIO_FLOOR_Y,
  STUDIO_SEAT,
  studioGeometry,
  studioMaterials,
} from "./shared";

const DESK_X = -30.45;
const DESK_TOP = 1.02;
const DESK_Z = 11.7;
const SHELF_X = -27.6;
const SHELF_Z = 14.02;
const DAYBED = [-31.5, 0, 13.15] as const;

export default function StudioInterior({ quality = "high" }: { quality?: QualityTier }) {
  const materials = studioMaterials();
  const geometry = studioGeometry();

  const collections = useMemo(() => {
    const random = seeded(9134);
    const rows = quality === "low" ? 3 : 4;
    const perRow = quality === "low" ? 8 : 12;
    const books: InstanceSpec[] = [];
    const bookBases = [0.49, 0.85, 1.21, 1.57];
    const bookColors = [
      ...BOOK_COLORS,
      "#7b8f6a",
      "#b06a5a",
      "#6c8095",
      "#b79a68",
    ];

    for (let row = 0; row < rows; row += 1) {
      let cursor = -0.66;
      for (let index = 0; index < perRow; index += 1) {
        const width = 0.035 + random() * 0.035;
        const height = 0.17 + random() * 0.11;
        const depth = 0.15 + random() * 0.05;
        const lean = random() > 0.82 ? (random() - 0.5) * 0.28 : 0;
        books.push({
          position: [cursor + width / 2, bookBases[row] + height / 2, -0.015],
          rotation: [0, (random() - 0.5) * 0.06, lean],
          scale: [width, height, depth],
          color: bookColors[(index + row * 3) % bookColors.length],
        });
        cursor += width + 0.008 + random() * 0.02;
        if (cursor > 0.62 || (random() > 0.88 && index > 3)) break;
      }
      // A horizontal stack and a gap on the upper shelves.
      if (row > 0) {
        const stackX = -0.48 + random() * 0.7;
        const count = 2 + Math.floor(random() * 2);
        for (let stack = 0; stack < count; stack += 1) {
          books.push({
            position: [stackX, bookBases[row] + 0.022 + stack * 0.05, 0.015],
            rotation: [0, (random() - 0.5) * 0.18, 0],
            scale: [0.19 - stack * 0.012, 0.04, 0.14],
            color: bookColors[(row + stack + 6) % bookColors.length],
          });
        }
      }
    }

    // A few closed books stacked on the floor and the chest.
    const floorBooks: InstanceSpec[] = [];
    [
      [-30.95, 12.92, 0.24],
      [-30.9, 12.99, 0.22],
      [-30.98, 13.06, 0.19],
      [-27.32, 12.14, 0.16],
    ].forEach(([x, z, width], index) => {
      floorBooks.push({
        position: [x, STUDIO_FLOOR_Y + 0.025 + (index % 2) * 0.02, z],
        rotation: [0, index * 0.24, 0],
        scale: [width, 0.045, 0.16],
        color: bookColors[(index + 2) % bookColors.length],
      });
    });

    // Hanging lavender bundles, split across the two tie beams.
    const lavender: InstanceSpec[] = [];
    const lavenderHeads: InstanceSpec[] = [];
    const bundles: [number, number, number][] = [
      [-28.35, 2.3, 12.7],
      [-29.9, 2.28, 13.35],
    ];
    bundles.forEach(([x, y, z]) => {
      for (let index = 0; index < 6; index += 1) {
        const angle = (index / 6) * Math.PI * 2;
        const spread = 0.025 + random() * 0.03;
        const length = 0.32 + random() * 0.14;
        lavender.push({
          position: [x + Math.cos(angle) * spread, y - 0.04, z + Math.sin(angle) * spread],
          rotation: [Math.PI + (random() - 0.5) * 0.14, angle, (random() - 0.5) * 0.12],
          scale: [1, length / 0.36, 1],
          color: index % 2 === 0 ? "#7e9566" : "#72895c",
        });
        lavenderHeads.push({
          position: [x + Math.cos(angle) * spread, y - 0.06 - length, z + Math.sin(angle) * spread],
          rotation: [Math.PI, angle, (random() - 0.5) * 0.1],
          scale: 0.85 + random() * 0.3,
          color: index % 2 === 0 ? "#b9a3d4" : "#a891c6",
        });
      }
    });

    // Potted greenery: a fern beside the desk, a plant on the shelf, a herb pot
    // by the window. All the leaves share one instanced mesh.
    const leaves: InstanceSpec[] = [];
    const leafPots: [number, number, number, number][] = [
      [-31.82, 0.47, 11.5, 1],
      [-27.36, 1.12, 13.98, 0.42],
      [-32.1, 0.55, 13.9, 0.8],
    ];
    leafPots.forEach(([x, y, z, scale]) => {
      for (let index = 0; index < 9; index += 1) {
        const angle = random() * Math.PI * 2;
        const reach = 0.08 + random() * 0.17;
        leaves.push({
          position: [x + Math.cos(angle) * reach, y + 0.1 + random() * 0.28 * scale, z + Math.sin(angle) * reach],
          rotation: [random() * Math.PI, angle, random() * Math.PI],
          scale: [0.7 + random() * 0.7, 0.5 + random() * 0.4, 0.7 + random() * 0.7].map(
            (value) => value * scale,
          ) as [number, number, number],
          color: index % 3 === 0 ? "#6c8758" : "#839c69",
        });
      }
    });

    return {
      books: instanceMesh(geometry.book, materials.white, books),
      floorBooks: instanceMesh(geometry.book, materials.white, floorBooks),
      lavender: instanceMesh(geometry.lavenderStem, materials.white, lavender),
      lavenderHeads: instanceMesh(geometry.lavenderSpike, materials.white, lavenderHeads),
      leaves: instanceMesh(geometry.leafBlob, materials.white, leaves),
    };
  }, [geometry, materials, quality]);

  const tinyBooks = useMemo(() => {
    const random = seeded(4402);
    const specs: InstanceSpec[] = [];
    let x = -0.32;
    for (let index = 0; index < 9; index += 1) {
      const width = 0.026 + random() * 0.025;
      const height = 0.1 + random() * 0.065;
      specs.push({
        position: [x + width / 2, 1.64 + height / 2, -0.02],
        rotation: [0, 0, random() > 0.84 ? (random() - 0.5) * 0.2 : 0],
        scale: [width, height, 0.09],
        color: BOOK_COLORS[index % BOOK_COLORS.length],
      });
      x += width + 0.007;
    }
    return instanceMesh(geometry.book, materials.white, specs);
  }, [geometry.book, materials.white]);

  const rugRings: Array<[number, number, THREE.Material]> = [
    [1.08, 0.72, materials.rug],
    [0.88, 0.57, materials.rugCream],
    [0.68, 0.42, materials.rug],
    [0.47, 0.28, materials.rugCream],
  ];

  return (
    <group name="studio-cottage-interior">
      {/* Braided oval rug. */}
      <group position={[-29.95, STUDIO_FLOOR_Y + 0.004, 12.55]}>
        {rugRings.map(([rx, rz, material], index) => (
          <mesh
            key={`rug-${index}`}
            position={[0, index * 0.006, 0]}
            scale={[rx, 1, rz]}
            material={material}
            receiveShadow
          >
            <cylinderGeometry args={[1, 1, 0.007, 36]} />
          </mesh>
        ))}
      </group>

      {/* Door runner. */}
      <mesh
        position={[-27.4, STUDIO_FLOOR_Y + 0.012, 11.55]}
        rotation={[0, 0.05, 0]}
        material={materials.rugCream}
        receiveShadow
      >
        <boxGeometry args={[0.82, 0.016, 0.9]} />
      </mesh>

      {/* --- desk ------------------------------------------------------- */}
      <group position={[DESK_X, 0, DESK_Z]} name="studio-desk-furniture">
        {/* Legs and aprons. */}
        {[
          [-0.68, -0.22],
          [0.68, -0.22],
          [-0.68, 0.22],
          [0.68, 0.22],
        ].map(([x, z]) => (
          <mesh
            key={`desk-leg-${x}:${z}`}
            position={[x, 0.63, z]}
            material={materials.woodDark}
            castShadow
          >
            <cylinderGeometry args={[0.03, 0.042, 0.7, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.93, -0.22]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[1.48, 0.13, 0.06]} />
        </mesh>
        <mesh position={[0, 0.93, 0.22]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[1.48, 0.13, 0.06]} />
        </mesh>
        <mesh position={[-0.71, 0.93, 0]} material={materials.woodWarm}>
          <boxGeometry args={[0.06, 0.13, 0.44]} />
        </mesh>
        <mesh position={[0.71, 0.93, 0]} material={materials.woodWarm}>
          <boxGeometry args={[0.06, 0.13, 0.44]} />
        </mesh>
        {/* Top. */}
        <mesh position={[0, DESK_TOP - 0.03, 0]} material={materials.wood} castShadow receiveShadow>
          <boxGeometry args={[1.56, 0.06, 0.6]} />
        </mesh>
        {/* Right-hand drawer stack. */}
        <group position={[0.5, 0, 0]}>
          <mesh position={[0, 0.82, -0.2]} material={materials.woodWarm} castShadow>
            <boxGeometry args={[0.4, 0.25, 0.08]} />
          </mesh>
          <mesh position={[0, 0.72, -0.245]} material={materials.woodPale}>
            <boxGeometry args={[0.34, 0.17, 0.015]} />
          </mesh>
          <mesh position={[0, 0.72, -0.255]} material={materials.brass}>
            <sphereGeometry args={[0.025, 8, 6]} />
          </mesh>
        </group>

        {/* Laptop, open toward the chair. */}
        <group position={[0.05, DESK_TOP + 0.004, -0.02]}>
          <mesh position={[0, 0.012, 0.02]} material={materials.iron}>
            <boxGeometry args={[0.46, 0.024, 0.32]} />
          </mesh>
          <mesh position={[0, 0.027, 0.02]} material={materials.woodDark}>
            <boxGeometry args={[0.36, 0.007, 0.18]} />
          </mesh>
          <mesh position={[0, 0.027, 0.14]} material={materials.woodDark}>
            <boxGeometry args={[0.13, 0.005, 0.08]} />
          </mesh>
          <group position={[0, 0.024, -0.14]} rotation={[-0.34, 0, 0]}>
            <mesh position={[0, 0.135, 0]} material={materials.iron}>
              <boxGeometry args={[0.46, 0.27, 0.016]} />
            </mesh>
            <mesh position={[0, 0.135, 0.009]}>
              <planeGeometry args={[0.42, 0.23]} />
              <primitive object={materials.screen} attach="material" />
            </mesh>
            <mesh position={[0, 0.262, 0.008]} material={materials.iron}>
              <boxGeometry args={[0.07, 0.006, 0.006]} />
            </mesh>
          </group>
          {/* A few keys picked out in relief. */}
          {[-0.08, -0.04, 0, 0.04, 0.08].map((x) => (
            <mesh
              key={`key-${x}`}
              position={[x, 0.032, 0.055]}
              material={materials.ink}
            >
              <boxGeometry args={[0.025, 0.004, 0.016]} />
            </mesh>
          ))}
        </group>

        {/* Brass task lamp, left of the laptop. */}
        <group position={[-0.62, DESK_TOP, 0.04]} name="studio-desk-lamp">
          <mesh position={[0, 0.02, 0]} material={materials.brass}>
            <cylinderGeometry args={[0.1, 0.12, 0.04, 12]} />
          </mesh>
          <mesh position={[0, 0.17, 0]} material={materials.brass}>
            <cylinderGeometry args={[0.018, 0.024, 0.28, 6]} />
          </mesh>
          <mesh position={[0.09, 0.31, 0]} rotation={[0, 0, -0.9]} material={materials.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.22, 5]} />
          </mesh>
          <mesh position={[0.2, 0.37, 0]} rotation={[0, 0, 0.3]} material={materials.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 5]} />
          </mesh>
          <mesh position={[0.22, 0.28, 0]} scale={[1, 1, 1]} material={materials.gold} castShadow>
            <cylinderGeometry args={[0.06, 0.13, 0.14, 14, 1, true]} />
          </mesh>
          <mesh position={[0.22, 0.235, 0]} material={materials.glassWarm}>
            <sphereGeometry args={[0.048, 10, 8]} />
          </mesh>
          {quality === "high" ? (
            <pointLight
              position={[0.22, 0.2, 0.02]}
              color="#ffbf78"
              intensity={1.1}
              distance={2.3}
              decay={2}
            />
          ) : null}
        </group>

        {/* Sketchbook stack, right side. */}
        {[
          { x: 0.5, y: 0.035, color: "#c76a8d" },
          { x: 0.51, y: 0.07, color: "#8aa0b8" },
          { x: 0.49, y: 0.105, color: "#d9b167" },
        ].map((book, index) => (
          <mesh
            key={`desk-book-${index}`}
            position={[book.x, DESK_TOP + book.y, 0.03]}
            rotation={[0, (index - 1) * 0.12, 0]}
            castShadow
          >
            <boxGeometry args={[0.22, 0.028, 0.16]} />
            <meshStandardMaterial color={book.color} roughness={0.72} />
          </mesh>
        ))}

        {/* Open sketchbook in the middle, dog-eared and pencilled. */}
        <group position={[-0.17, DESK_TOP + 0.008, 0.11]} rotation={[0, -0.08, 0]}>
          <mesh position={[0, 0.006, 0]} material={materials.leather}>
            <boxGeometry args={[0.4, 0.012, 0.27]} />
          </mesh>
          <mesh position={[-0.098, 0.018, 0]} rotation={[0, 0, 0.07]} material={materials.page}>
            <boxGeometry args={[0.185, 0.008, 0.25]} />
          </mesh>
          <mesh position={[0.098, 0.018, 0]} rotation={[0, 0, -0.07]} material={materials.page}>
            <boxGeometry args={[0.185, 0.008, 0.25]} />
          </mesh>
          {[0, 1, 2, 3].map((line) => (
            <mesh
              key={`sketch-line-${line}`}
              position={[0.1, 0.024, -0.08 + line * 0.032]}
              material={materials.sketchInk}
            >
              <boxGeometry args={[0.13 - line * 0.018, 0.0015, 0.004]} />
            </mesh>
          ))}
          <mesh
            position={[-0.05, 0.023, 0.09]}
            rotation={[0, 0.4, 0]}
            material={materials.leaf}
          >
            <boxGeometry args={[0.05, 0.001, 0.026]} />
          </mesh>
          {/* Dog-ear. */}
          <mesh position={[0.175, 0.023, -0.105]} rotation={[0, 0.78, 0]} material={materials.pageShade}>
            <boxGeometry args={[0.035, 0.002, 0.035]} />
          </mesh>
        </group>

        {/* Blueprints, pencil and mug. */}
        <mesh
          position={[0.23, DESK_TOP + 0.004, 0.17]}
          rotation={[0, 0.36, 0]}
          material={materials.blueprint}
          receiveShadow
        >
          <boxGeometry args={[0.29, 0.003, 0.2]} />
        </mesh>
        <mesh
          position={[0.2, DESK_TOP + 0.012, 0.16]}
          rotation={[0, 0.14, 0.08]}
          material={materials.goldBloom}
        >
          <cylinderGeometry args={[0.004, 0.004, 0.16, 4]} />
        </mesh>
        <group position={[-0.47, DESK_TOP, 0.17]}>
          <mesh position={[0, 0.055, 0]} material={materials.creamBloom} castShadow>
            <cylinderGeometry args={[0.042, 0.036, 0.09, 10]} />
          </mesh>
          <mesh
            position={[0.045, 0.06, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.creamBloom}
          >
            <torusGeometry args={[0.028, 0.008, 4, 10]} />
          </mesh>
          <mesh position={[0, 0.1, 0]} material={materials.ink}>
            <cylinderGeometry args={[0.035, 0.035, 0.004, 10]} />
          </mesh>
        </group>
        <group position={[-0.39, DESK_TOP + 0.03, -0.14]}>
          <mesh material={materials.terracotta}>
            <cylinderGeometry args={[0.05, 0.04, 0.09, 8]} />
          </mesh>
          {[0.04, 0.02, -0.035].map((offset, index) => (
            <mesh
              key={`pencil-${index}`}
              position={[offset, 0.08, offset * 0.4]}
              rotation={[index * 0.12, 0, (index - 1) * 0.16]}
              material={index === 0 ? materials.roseDeep : materials.woodPale}
            >
              <cylinderGeometry args={[0.005, 0.005, 0.19, 5]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* --- chair, settled at the desk ---------------------------------- */}
      <group position={[STUDIO_SEAT[0], 0, STUDIO_SEAT[2]]} name="studio-desk-chair">
        {[
          [-0.2, -0.18],
          [0.2, -0.18],
          [-0.2, 0.18],
          [0.2, 0.18],
        ].map(([x, z]) => (
          <mesh
            key={`chair-leg-${x}:${z}`}
            position={[x, 0.47, z]}
            rotation={[z * 0.18, 0, -x * 0.18]}
            material={materials.woodDark}
            castShadow
          >
            <cylinderGeometry args={[0.024, 0.034, 0.4, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.675, 0]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[0.5, 0.06, 0.48]} />
        </mesh>
        <mesh position={[0, 0.705, 0]} material={materials.clothPink} castShadow>
          <boxGeometry args={[0.45, 0.045, 0.43]} />
        </mesh>
        {[-0.22, 0.22].map((x) => (
          <mesh key={`chair-stile-${x}`} position={[x, 1.0, 0.22]} material={materials.woodWarm} castShadow>
            <boxGeometry args={[0.045, 0.66, 0.045]} />
          </mesh>
        ))}
        <mesh position={[0, 1.03, 0.225]} material={materials.clothPink} castShadow>
          <boxGeometry args={[0.42, 0.48, 0.05]} />
        </mesh>
        <mesh position={[0, 1.29, 0.22]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[0.5, 0.06, 0.06]} />
        </mesh>
        {/* Tufting. */}
        {[-0.12, 0.12].map((x) =>
          [0.94, 1.08, 1.2].map((y) => (
            <mesh key={`tuft-${x}:${y}`} position={[x, y, 0.252]} material={materials.roseDeep}>
              <sphereGeometry args={[0.009, 6, 5]} />
            </mesh>
          )),
        )}
        {/* Ribbon bow on the back. */}
        <group position={[0, 1.3, 0.26]} rotation={[0.05, 0, 0]} name="studio-chair-ribbon">
          {[-1, 1].map((side) => (
            <mesh
              key={`bow-loop-${side}`}
              position={[side * 0.06, 0.02, 0]}
              rotation={[0, 0, side * 0.5]}
              material={materials.ribbon}
            >
              <torusGeometry args={[0.05, 0.014, 5, 12, Math.PI * 1.5]} />
            </mesh>
          ))}
          <mesh material={materials.ribbon}>
            <sphereGeometry args={[0.028, 8, 6]} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh
              key={`bow-tail-${side}`}
              position={[side * 0.035, -0.09, 0.01]}
              rotation={[0, 0, side * 0.2]}
              material={materials.ribbon}
            >
              <boxGeometry args={[0.035, 0.15, 0.012]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* --- brass globe on its own little table ------------------------- */}
      <group position={[-29.25, 0, 11.66]} name="studio-globe-table">
        <mesh position={[0, 0.9, 0]} material={materials.wood} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.045, 16]} />
        </mesh>
        <mesh position={[0, 0.63, 0]} material={materials.woodDark}>
          <cylinderGeometry args={[0.035, 0.055, 0.54, 6]} />
        </mesh>
        {[0, 1, 2].map((index) => {
          const angle = (index / 3) * Math.PI * 2;
          return (
            <mesh
              key={`globe-leg-${index}`}
              position={[Math.cos(angle) * 0.15, 0.38, Math.sin(angle) * 0.15]}
              rotation={[Math.sin(angle) * 0.28, 0, -Math.cos(angle) * 0.28]}
              material={materials.woodDark}
            >
              <cylinderGeometry args={[0.018, 0.03, 0.34, 5]} />
            </mesh>
          );
        })}
        <group position={[0, 0.925, 0]} rotation={[0, -0.5, 0]} name="studio-globe">
          <mesh position={[0, 0.02, 0]} material={materials.brass}>
            <cylinderGeometry args={[0.06, 0.08, 0.04, 12]} />
          </mesh>
          <mesh position={[0, 0.13, 0]} material={materials.brass}>
            <cylinderGeometry args={[0.012, 0.018, 0.2, 6]} />
          </mesh>
          <group position={[0, 0.34, 0]} rotation={[0, 0, 0.38]}>
            <mesh material={materials.brass} rotation={[0.3, 0, 0]}>
              <torusGeometry args={[0.195, 0.009, 5, 28]} />
            </mesh>
            <mesh material={materials.globe} castShadow>
              <sphereGeometry args={[0.17, 20, 16]} />
            </mesh>
            {/* Finial sits on the ring's top point (the 0.3 rad tilt puts that
                point at z≈0.058), not floating above it. */}
            <mesh position={[0, 0.22, 0.058]} material={materials.brass}>
              <coneGeometry args={[0.018, 0.05, 6]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* --- bookshelf on the north wall --------------------------------- */}
      <group position={[SHELF_X, 0, SHELF_Z]} name="studio-bookshelf">
        <mesh position={[0, 1.1, 0.13]} material={materials.woodDark} castShadow>
          <boxGeometry args={[1.56, 1.96, 0.03]} />
        </mesh>
        {[-0.76, 0.76].map((x) => (
          <mesh key={`shelf-side-${x}`} position={[x, 1.1, 0]} material={materials.wood} castShadow>
            <boxGeometry args={[0.055, 1.96, 0.27]} />
          </mesh>
        ))}
        {[0.46, 0.82, 1.18, 1.54, 1.92].map((y) => (
          <mesh key={`shelf-board-${y}`} position={[0, y, -0.005]} material={materials.wood} castShadow receiveShadow>
            <boxGeometry args={[1.56, 0.045, 0.27]} />
          </mesh>
        ))}
        <primitive object={collections.books} />
        {/* Shelf treasures. */}
        <mesh position={[-0.43, 0.6, 0.0]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.055, 0.04, 0.1, 8]} />
        </mesh>
        <mesh position={[-0.43, 0.67, 0]} material={materials.leafDeep}>
          <icosahedronGeometry args={[0.07, 0]} />
        </mesh>
        <mesh position={[0.31, 0.66, -0.02]} material={materials.brassDeep} castShadow>
          <torusGeometry args={[0.055, 0.013, 5, 16]} />
        </mesh>
        <mesh position={[0.31, 0.71, -0.02]} material={materials.brass}>
          <sphereGeometry args={[0.035, 10, 8]} />
        </mesh>
        <mesh position={[0.24, 1.04, -0.04]} rotation={[0, 0.2, 0]} material={materials.terracotta}>
          <cylinderGeometry args={[0.055, 0.045, 0.09, 8]} />
        </mesh>
        <mesh position={[0.24, 1.11, -0.04]} material={materials.creamBloom}>
          <icosahedronGeometry args={[0.06, 0]} />
        </mesh>
        {/* Hanging lavender on the shelf edge. */}
        <mesh position={[-0.61, 1.5, -0.12]} rotation={[0.15, 0, 0.05]} material={materials.ribbon}>
          <cylinderGeometry args={[0.012, 0.012, 0.03, 6]} />
        </mesh>
        {[0, 1, 2].map((index) => (
          <mesh
            key={`shelf-lavender-${index}`}
            position={[-0.61 + (index - 1) * 0.018, 1.43, -0.11]}
            rotation={[Math.PI + 0.1, 0, (index - 1) * 0.08]}
            material={materials.lavenderStem}
          >
            <cylinderGeometry args={[0.005, 0.008, 0.17, 4]} />
          </mesh>
        ))}
      </group>

      {/* --- ribbon-tied daybed ------------------------------------------ */}
      <group position={[DAYBED[0], 0, DAYBED[2]]} name="studio-daybed">
        {/* Frame. */}
        <mesh position={[0, 0.38, 0]} material={materials.wood} castShadow>
          <boxGeometry args={[1.04, 0.2, 1.58]} />
        </mesh>
        {[
          [-0.43, -0.66],
          [0.43, -0.66],
          [-0.43, 0.66],
          [0.43, 0.66],
        ].map(([x, z]) => (
          <mesh key={`bed-leg-${x}:${z}`} position={[x, 0.16, z]} material={materials.woodDark} castShadow>
            <cylinderGeometry args={[0.035, 0.05, 0.28, 6]} />
          </mesh>
        ))}
        {/* Mattress and quilt. */}
        <mesh position={[0, 0.53, 0]} material={materials.quilt} castShadow>
          <boxGeometry args={[0.94, 0.16, 1.46]} />
        </mesh>
        <mesh position={[0, 0.62, 0.06]} material={materials.clothPink} castShadow>
          <boxGeometry args={[0.96, 0.055, 1.22]} />
        </mesh>
        <mesh position={[0, 0.65, 0.48]} material={materials.quilt}>
          <boxGeometry args={[0.96, 0.05, 0.32]} />
        </mesh>
        {/* Folded quilt at the foot. */}
        <mesh position={[0, 0.63, -0.48]} rotation={[0, 0.04, 0]} material={materials.rugCream} castShadow>
          <boxGeometry args={[0.9, 0.08, 0.3]} />
        </mesh>
        {/* Ribbon around the quilt. */}
        <mesh position={[0, 0.665, 0.08]} material={materials.ribbon}>
          <boxGeometry args={[0.975, 0.018, 0.07]} />
        </mesh>
        <mesh position={[0.48, 0.66, 0.08]} material={materials.ribbon}>
          <boxGeometry args={[0.02, 0.04, 0.07]} />
        </mesh>
        <group position={[0.5, 0.68, 0.08]} name="studio-daybed-bow">
          {[-1, 1].map((side) => (
            <mesh
              key={`bed-bow-${side}`}
              position={[0, 0.04, side * 0.05]}
              rotation={[side * 0.6, 0, 0]}
              material={materials.ribbon}
            >
              <torusGeometry args={[0.05, 0.014, 5, 12, Math.PI * 1.5]} />
            </mesh>
          ))}
          <mesh material={materials.ribbon}>
            <sphereGeometry args={[0.026, 8, 6]} />
          </mesh>
        </group>
        {/* Headboard at the north end. */}
        <mesh position={[0, 0.94, 0.79]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[1.04, 0.86, 0.07]} />
        </mesh>
        <mesh position={[0, 0.96, 0.755]} material={materials.rugCream}>
          <boxGeometry args={[0.9, 0.66, 0.03]} />
        </mesh>
        {[-0.32, -0.1, 0.12, 0.34].map((x) => (
          <mesh key={`headboard-rib-${x}`} position={[x, 0.96, 0.72]} material={materials.ribbon}>
            <boxGeometry args={[0.012, 0.66, 0.012]} />
          </mesh>
        ))}
        {/* Cushions, propped against the headboard. */}
        {[
          [-0.3, 0.76, 0.62, 0.16, materials.creamBloom],
          [0.02, 0.77, 0.66, -0.08, materials.clothPink],
          [0.32, 0.755, 0.6, -0.2, materials.goldBloom],
          [-0.12, 0.82, 0.57, 0.05, materials.rose],
        ].map(([x, y, z, rotation, material], index) => (
          <mesh
            key={`daybed-cushion-${index}`}
            position={[x as number, y as number, z as number]}
            rotation={[0.35, rotation as number, 0.08 * (index - 1)]}
            material={material as THREE.Material}
            castShadow
          >
            <boxGeometry args={[0.3, 0.3, 0.1]} />
          </mesh>
        ))}
        <mesh position={[0.06, 0.8, 0.58]} rotation={[0.2, 0, 1.57]} material={materials.quilt} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.34, 10]} />
        </mesh>
        {/* A book left face-down. */}
        <mesh position={[0.2, 0.67, -0.06]} rotation={[0, 0.3, 0]} material={materials.leather}>
          <boxGeometry args={[0.2, 0.035, 0.15]} />
        </mesh>
        <mesh position={[0.21, 0.69, -0.06]} rotation={[0, 0.3, 0]} material={materials.page}>
          <boxGeometry args={[0.17, 0.012, 0.13]} />
        </mesh>
      </group>

      {/* Reading sconce above the daybed. The north-west corner is the only
          part of the room the window and pendant barely reach, so this is what
          makes the reading nook read as warm rather than murky from the door. */}
      <group position={[-32.34, 1.76, 13.55]} rotation={[0, Math.PI / 2, 0]} name="studio-daybed-sconce">
        <mesh position={[0, 0, 0.01]} material={materials.brassDeep} castShadow>
          <boxGeometry args={[0.1, 0.18, 0.02]} />
        </mesh>
        <mesh position={[0, 0.05, 0.09]} rotation={[Math.PI / 2, 0, 0]} material={materials.brass}>
          <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
        </mesh>
        <mesh position={[0, 0.12, 0.16]} material={materials.brass}>
          <cylinderGeometry args={[0.06, 0.022, 0.05, 10]} />
        </mesh>
        <mesh position={[0, 0.085, 0.16]} material={materials.glassWarm}>
          <sphereGeometry args={[0.036, 10, 8]} />
        </mesh>
      </group>

      {/* Chest at the foot of the daybed. */}
      <group position={[-30.55, 0, 13.86]} name="studio-chest">
        <mesh position={[0, 0.37, 0]} material={materials.leather} castShadow>
          <boxGeometry args={[0.52, 0.28, 0.36]} />
        </mesh>
        <mesh position={[0, 0.53, 0]} rotation={[0.06, 0, 0]} material={materials.leatherDeep} castShadow>
          <boxGeometry args={[0.54, 0.05, 0.38]} />
        </mesh>
        {[-0.16, 0.16].map((x) => (
          <mesh key={`chest-strap-${x}`} position={[x, 0.37, 0.185]} material={materials.brassDeep}>
            <boxGeometry args={[0.04, 0.3, 0.012]} />
          </mesh>
        ))}
        <mesh position={[0, 0.47, 0.19]} material={materials.brass}>
          <boxGeometry args={[0.08, 0.06, 0.02]} />
        </mesh>
      </group>

      {/* --- rugs, books, plants and wall pieces -------------------------- */}
      <primitive object={collections.floorBooks} />
      <primitive object={collections.leaves} />

      {/* Hanging lavender under the tie beams, with ribbons. */}
      {[
        [-28.35, 2.3, 12.7],
        [-29.9, 2.28, 13.35],
      ].map(([x, y, z]) => (
        <mesh key={`lavender-tie-${x}`} position={[x, y - 0.02, z]} material={materials.ribbon}>
          <cylinderGeometry args={[0.035, 0.035, 0.035, 8]} />
        </mesh>
      ))}
      <primitive object={collections.lavender} />
      <primitive object={collections.lavenderHeads} />

      {/* Potted fern beside the desk. */}
      <group position={[-31.82, STUDIO_FLOOR_Y, 11.5]} name="studio-desk-plant">
        <mesh position={[0, 0.11, 0]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.13, 0.1, 0.22, 10]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={materials.soil}>
          <cylinderGeometry args={[0.115, 0.115, 0.015, 10]} />
        </mesh>
      </group>

      {/* The tall plant near the daybed. */}
      <group position={[-32.1, STUDIO_FLOOR_Y, 13.9]} name="studio-corner-plant">
        <mesh position={[0, 0.15, 0]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.15, 0.11, 0.3, 10]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={materials.soil}>
          <cylinderGeometry args={[0.135, 0.135, 0.015, 10]} />
        </mesh>
      </group>

      {/* Shelf over the door wall, east of the window, with tiny books. */}
      <group position={[-28.7, 0, 11.15]} name="studio-wall-shelf">
        <mesh position={[0, 1.62, 0]} material={materials.wood} castShadow>
          <boxGeometry args={[0.72, 0.04, 0.16]} />
        </mesh>
        {[-0.32, 0.32].map((x) => (
          <mesh key={`bracket-${x}`} position={[x, 1.54, 0]} material={materials.iron}>
            <boxGeometry args={[0.025, 0.14, 0.1]} />
          </mesh>
        ))}
        <primitive object={tinyBooks} />
        <mesh position={[0.25, 1.72, 0]} material={materials.terracotta}>
          <cylinderGeometry args={[0.045, 0.035, 0.08, 8]} />
        </mesh>
        <mesh position={[0.25, 1.78, 0]} material={materials.leafDeep}>
          <icosahedronGeometry args={[0.055, 0]} />
        </mesh>
      </group>

      {/* Corkboard and pinned sketches on the east wall. */}
      <group position={[-26.89, 1.65, 12.75]} rotation={[0, -Math.PI / 2, 0]} name="studio-corkboard">
        <mesh material={materials.woodWarm} castShadow>
          <boxGeometry args={[0.62, 0.46, 0.035]} />
        </mesh>
        <mesh position={[0, 0, 0.02]} material={materials.soil}>
          <boxGeometry args={[0.54, 0.38, 0.012]} />
        </mesh>
        {[
          [-0.14, 0.08, 0.12, 0.09, -0.12, materials.page],
          [0.08, 0.1, 0.09, 0.12, 0.08, materials.pageShade],
          [0.14, -0.08, 0.1, 0.07, 0.16, materials.blueprint],
          [-0.09, -0.09, 0.08, 0.06, -0.2, materials.page],
        ].map(([x, y, sx, sy, rot, material], index) => (
          <mesh
            key={`pin-note-${index}`}
            position={[x as number, y as number, 0.032]}
            rotation={[0, 0, rot as number]}
            material={material as THREE.Material}
          >
            <boxGeometry args={[sx as number, sy as number, 0.004]} />
          </mesh>
        ))}
        {[
          [-0.14, 0.13],
          [0.08, 0.16],
          [0.14, -0.03],
          [-0.09, -0.06],
        ].map(([x, y]) => (
          <mesh key={`pin-${x}:${y}`} position={[x, y, 0.042]} material={materials.brass}>
            <sphereGeometry args={[0.012, 6, 5]} />
          </mesh>
        ))}
      </group>

      {/* Peg rail with a scarf and a sun hat beside the door. */}
      <group position={[-26.9, 1.35, 11.45]} rotation={[0, -Math.PI / 2, 0]} name="studio-coat-pegs">
        <mesh material={materials.woodDark} castShadow>
          <boxGeometry args={[0.62, 0.07, 0.05]} />
        </mesh>
        {[-0.2, 0, 0.2].map((x) => (
          <mesh key={`peg-${x}`} position={[x, -0.04, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={materials.brass}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 5]} />
          </mesh>
        ))}
        <mesh position={[-0.2, -0.3, 0.12]} rotation={[0, 0, 0.04]} material={materials.clothPink} castShadow>
          <boxGeometry args={[0.13, 0.46, 0.025]} />
        </mesh>
        <mesh position={[0.2, -0.13, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={materials.goldBloom}>
          <torusGeometry args={[0.11, 0.045, 6, 16]} />
        </mesh>
      </group>

      {/* Pendant lamp hanging from the middle tie beam. */}
      <group position={[-29.7, 0, 12.5]} name="studio-pendant">
        <mesh position={[0, 2.34, 0]} material={materials.iron}>
          <cylinderGeometry args={[0.006, 0.006, 0.32, 4]} />
        </mesh>
        <mesh position={[0, 2.15, 0]} material={materials.brassDeep} castShadow>
          <cylinderGeometry args={[0.055, 0.17, 0.14, 14, 1, true]} />
        </mesh>
        <mesh position={[0, 2.09, 0]} material={materials.glassWarm}>
          <sphereGeometry args={[0.055, 10, 8]} />
        </mesh>
      </group>

      {/* Warm interior lights. The window always gives a little daylight; the
          pendant and task lamp only appear on richer quality tiers. */}
      {quality !== "low" ? (
        <pointLight
          position={[-30.45, 1.45, 11.35]}
          color="#ffd39b"
          intensity={0.85}
          distance={3.4}
          decay={2}
        />
      ) : null}
      {quality === "high" ? (
        <>
          <pointLight position={[-29.7, 2.0, 12.5]} color="#ffce93" intensity={1.4} distance={4.2} decay={2} />
          <pointLight position={[-31.1, 1.32, 11.74]} color="#ffb870" intensity={0.7} distance={2.0} decay={2} />
        </>
      ) : null}
      {quality !== "low" ? (
        <>
          <pointLight position={[-32.05, 1.8, 13.55]} color="#ffc98f" intensity={1.5} distance={3.2} decay={2} />
          {/* Soft bounce from the room side so the quilt and headboard faces
              the camera sees are not left as a silhouette. */}
          <pointLight position={[-30.9, 1.62, 13.1]} color="#ffd6a8" intensity={0.6} distance={2.8} decay={2} />
        </>
      ) : null}
    </group>
  );
}
