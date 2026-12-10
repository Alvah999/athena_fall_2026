"use client";

/**
 * The Unfinished Match: a chess table beneath a rose-grown pergola.
 *
 * The position is a hand-authored middlegame (16 pieces each). Every piece is
 * real geometry — turned lathe profiles for the pawns, rooks, bishops, queens
 * and kings, an extruded silhouette for the knights — instanced by type and
 * tinted per side. No flat board decal substitutes for the pieces.
 */

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import {
  GARDEN_Y,
  BOOK_COLORS,
  FLOWER_COLORS,
  gardenGeometry,
  gardenMaterials,
  instanceMesh,
  type InstanceSpec,
} from "@/world/hobbies/shared";

type PieceType = "pawn" | "rook" | "knight" | "bishop" | "queen" | "king";
type Side = "white" | "black";

type PieceSpec = {
  type: PieceType;
  side: Side;
  /** 0 = a-file … 7 = h-file. */
  file: number;
  /** 1 = white home rank … 8 = black home rank. */
  rank: number;
};

/**
 * A plausible middlegame: white has castled, black has pushed c5/e5 and both
 * sides have developed. Kings are on g1/g8, which keeps the set legible.
 */
const PIECES: PieceSpec[] = [
  { type: "king", side: "white", file: 6, rank: 1 },
  { type: "queen", side: "white", file: 3, rank: 2 },
  { type: "rook", side: "white", file: 0, rank: 1 },
  { type: "rook", side: "white", file: 5, rank: 1 },
  { type: "bishop", side: "white", file: 2, rank: 4 },
  { type: "bishop", side: "white", file: 6, rank: 5 },
  { type: "knight", side: "white", file: 2, rank: 3 },
  { type: "knight", side: "white", file: 5, rank: 3 },
  { type: "pawn", side: "white", file: 0, rank: 2 },
  { type: "pawn", side: "white", file: 1, rank: 2 },
  { type: "pawn", side: "white", file: 2, rank: 2 },
  { type: "pawn", side: "white", file: 3, rank: 4 },
  { type: "pawn", side: "white", file: 4, rank: 4 },
  { type: "pawn", side: "white", file: 5, rank: 2 },
  { type: "pawn", side: "white", file: 6, rank: 2 },
  { type: "pawn", side: "white", file: 7, rank: 2 },

  { type: "king", side: "black", file: 6, rank: 8 },
  { type: "queen", side: "black", file: 2, rank: 7 },
  { type: "rook", side: "black", file: 0, rank: 8 },
  { type: "rook", side: "black", file: 5, rank: 8 },
  { type: "bishop", side: "black", file: 6, rank: 4 },
  { type: "bishop", side: "black", file: 4, rank: 7 },
  { type: "knight", side: "black", file: 2, rank: 6 },
  { type: "knight", side: "black", file: 5, rank: 6 },
  { type: "pawn", side: "black", file: 0, rank: 7 },
  { type: "pawn", side: "black", file: 1, rank: 7 },
  { type: "pawn", side: "black", file: 2, rank: 5 },
  { type: "pawn", side: "black", file: 3, rank: 6 },
  { type: "pawn", side: "black", file: 4, rank: 5 },
  { type: "pawn", side: "black", file: 5, rank: 7 },
  { type: "pawn", side: "black", file: 6, rank: 7 },
  { type: "pawn", side: "black", file: 7, rank: 7 },
];

const SQUARE = 0.145;
const BOARD_TOP = GARDEN_Y + 0.805;
const WHITE = "#f1e6cf";
const BLACK = "#4a3550";

function lathe(points: Array<[number, number]>, segments = 10) {
  return new THREE.LatheGeometry(
    points.map(([radius, height]) => new THREE.Vector2(radius, height)),
    segments,
  );
}

function knightGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.035, 0);
  shape.lineTo(0.03, 0);
  shape.lineTo(0.035, 0.02);
  shape.lineTo(0.02, 0.03);
  shape.lineTo(0.025, 0.06);
  shape.lineTo(0.045, 0.075);
  shape.lineTo(0.065, 0.09);
  shape.lineTo(0.06, 0.105);
  shape.lineTo(0.038, 0.1);
  shape.lineTo(0.03, 0.122);
  shape.lineTo(0.018, 0.105);
  shape.lineTo(0.004, 0.125);
  shape.lineTo(-0.002, 0.1);
  shape.lineTo(-0.012, 0.075);
  shape.lineTo(-0.03, 0.045);
  shape.lineTo(-0.047, 0.02);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
    curveSegments: 5,
  });
  geometry.translate(0, 0, -0.0225);
  geometry.computeVertexNormals();
  return geometry;
}

const PIECE_GEOMETRIES: Record<PieceType, THREE.BufferGeometry> = {
  pawn: lathe([
    [0, 0],
    [0.032, 0],
    [0.032, 0.008],
    [0.016, 0.014],
    [0.012, 0.052],
    [0.02, 0.068],
    [0.026, 0.079],
    [0.012, 0.085],
    [0.005, 0.09],
    [0, 0.095],
  ]),
  rook: lathe([
    [0, 0],
    [0.035, 0],
    [0.035, 0.01],
    [0.022, 0.018],
    [0.019, 0.075],
    [0.03, 0.082],
    [0.032, 0.105],
    [0.018, 0.105],
    [0.018, 0.1],
    [0, 0.1],
  ]),
  knight: knightGeometry(),
  bishop: lathe([
    [0, 0],
    [0.034, 0],
    [0.034, 0.009],
    [0.02, 0.016],
    [0.014, 0.06],
    [0.024, 0.075],
    [0.02, 0.083],
    [0.03, 0.1],
    [0.018, 0.115],
    [0.008, 0.128],
    [0.012, 0.134],
    [0.005, 0.142],
    [0, 0.148],
  ]),
  queen: lathe([
    [0, 0],
    [0.038, 0],
    [0.038, 0.01],
    [0.023, 0.018],
    [0.016, 0.08],
    [0.028, 0.095],
    [0.023, 0.104],
    [0.034, 0.122],
    [0.03, 0.138],
    [0.018, 0.145],
    [0.008, 0.152],
    [0, 0.158],
  ]),
  king: lathe([
    [0, 0],
    [0.04, 0],
    [0.04, 0.01],
    [0.024, 0.018],
    [0.017, 0.085],
    [0.03, 0.1],
    [0.025, 0.11],
    [0.037, 0.13],
    [0.031, 0.147],
    [0.02, 0.154],
    [0.008, 0.16],
    [0, 0.164],
  ]),
};

const PIECE_HEIGHTS: Record<PieceType, number> = {
  pawn: 0.095,
  rook: 0.1,
  knight: 0.125,
  bishop: 0.148,
  queen: 0.158,
  king: 0.164,
};

const PIECE_MATERIAL = new THREE.MeshStandardMaterial({
  color: "#ffffff",
  roughness: 0.38,
  metalness: 0.05,
});

type ChessMeshes = {
  squares: THREE.InstancedMesh;
  pieces: THREE.InstancedMesh[];
  crenellations: THREE.InstancedMesh;
  crosses: THREE.InstancedMesh;
};

function buildChess(): ChessMeshes {
  const squareSpecs = [];
  for (let file = 0; file < 8; file += 1) {
    for (let rank = 1; rank <= 8; rank += 1) {
      squareSpecs.push({
        position: [
          (file - 3.5) * SQUARE,
          GARDEN_Y + 0.8,
          (3.5 - (rank - 1)) * SQUARE,
        ] as [number, number, number],
        color: (file + rank) % 2 === 0 ? WHITE : "#8a6470",
      });
    }
  }
  const squares = instanceMesh(
    new THREE.BoxGeometry(SQUARE - 0.002, 0.01, SQUARE - 0.002),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.62 }),
    squareSpecs,
    false,
    true,
  );

  const pieces: THREE.InstancedMesh[] = [];
  const crenellationSpecs: InstanceSpec[] = [];
  const crossSpecs: InstanceSpec[] = [];

  (Object.keys(PIECE_GEOMETRIES) as PieceType[]).forEach((type) => {
    const specs = PIECES.filter((piece) => piece.type === type);
    if (specs.length === 0) return;
    const mesh = instanceMesh(
      PIECE_GEOMETRIES[type],
      PIECE_MATERIAL,
      specs.map((piece) => {
        const x = (piece.file - 3.5) * SQUARE;
        const z = (3.5 - (piece.rank - 1)) * SQUARE;
        const facing = piece.side === "white" ? Math.PI / 2 : -Math.PI / 2;
        return {
          position: [x, BOARD_TOP, z] as [number, number, number],
          rotation:
            type === "knight"
              ? ([0, facing, 0] as [number, number, number])
              : ([0, 0, 0] as [number, number, number]),
          color: piece.side === "white" ? WHITE : BLACK,
        };
      }),
      true,
      true,
    );
    pieces.push(mesh);

    if (type === "rook") {
      specs.forEach((piece) => {
        const x = (piece.file - 3.5) * SQUARE;
        const z = (3.5 - (piece.rank - 1)) * SQUARE;
        for (let notch = 0; notch < 4; notch += 1) {
          const angle = (notch / 4) * Math.PI * 2;
          crenellationSpecs.push({
            position: [
              x + Math.cos(angle) * 0.024,
              BOARD_TOP + 0.106,
              z + Math.sin(angle) * 0.024,
            ] as [number, number, number],
            rotation: [0, -angle, 0] as [number, number, number],
            color: piece.side === "white" ? WHITE : BLACK,
          });
        }
      });
    }

    if (type === "king") {
      specs.forEach((piece) => {
        const x = (piece.file - 3.5) * SQUARE;
        const z = (3.5 - (piece.rank - 1)) * SQUARE;
        const top = BOARD_TOP + PIECE_HEIGHTS.king;
        crossSpecs.push({
          position: [x, top + 0.014, z] as [number, number, number],
          scale: [0.008, 0.03, 0.008] as [number, number, number],
          color: piece.side === "white" ? WHITE : BLACK,
        });
        crossSpecs.push({
          position: [x, top + 0.018, z] as [number, number, number],
          rotation: [0, 0, Math.PI / 2] as [number, number, number],
          scale: [0.008, 0.024, 0.008] as [number, number, number],
          color: piece.side === "white" ? WHITE : BLACK,
        });
      });
    }
  });

  const crenellations = instanceMesh(
    new THREE.BoxGeometry(0.014, 0.018, 0.014),
    PIECE_MATERIAL,
    crenellationSpecs,
    true,
    true,
  );
  const crosses = instanceMesh(
    new THREE.BoxGeometry(1, 1, 1),
    PIECE_MATERIAL,
    crossSpecs,
    false,
    false,
  );

  return { squares, pieces, crenellations, crosses };
}

type Props = { quality?: QualityTier };

export default function ChessPergola({ quality = "high" }: Props) {
  const materials = useMemo(gardenMaterials, []);
  const geometry = useMemo(gardenGeometry, []);
  const chess = useMemo(buildChess, []);

  const vines = useMemo(() => {
    const random = seeded(7071);
    const leaves = [];
    const blossoms = [];
    for (let i = 0; i < 96; i += 1) {
      const along = (random() - 0.5) * 3.5;
      const side = random() < 0.5 ? -1 : 1;
      const onBeam = random() < 0.68;
      leaves.push({
        position: [
          onBeam ? along : side * (1.55 + random() * 0.2),
          2.1 + random() * 0.34,
          onBeam ? side * (1.5 + random() * 0.28) : (random() - 0.5) * 3.5,
        ] as [number, number, number],
        scale: 0.55 + random() * 0.7,
        color: random() < 0.4 ? "#6d8a58" : "#8fa773",
      });
      if (i % 4 === 0) {
        blossoms.push({
          position: [
            onBeam ? along + 0.1 : side * (1.5 + random() * 0.2),
            2.18 + random() * 0.3,
            onBeam ? side * (1.5 + random() * 0.22) : (random() - 0.5) * 3.5,
          ] as [number, number, number],
          scale: 0.8 + random() * 0.6,
          color: FLOWER_COLORS[i % FLOWER_COLORS.length],
        });
      }
    }
    return {
      leaves: instanceMesh(geometry.leafBlob, materials.leaf, leaves),
      blossoms: instanceMesh(
        geometry.roseBloom,
        new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 }),
        blossoms,
      ),
    };
  }, [geometry, materials]);

  const scorebook = useMemo(() => {
    const pages = instanceMesh(
      new THREE.BoxGeometry(0.17, 0.012, 0.23),
      materials.page,
      BOOK_COLORS.slice(0, 1).map((_, index) => ({
        position: [-0.47 + index * 0.012, GARDEN_Y + 0.815, 0.58] as [
          number,
          number,
          number,
        ],
        rotation: [0, 0.28, 0] as [number, number, number],
      })),
      false,
      true,
    );
    return pages;
  }, [materials]);

  return (
    <group position={[-27.9, 0, 6.4]}>
      {/* Table: pedestal, apron and a thick, hand-worn top. */}
      <mesh
        position={[0, GARDEN_Y + 0.35, 0]}
        material={materials.woodDark}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.09, 0.14, 0.66, 10]} />
      </mesh>
      <mesh
        position={[0, GARDEN_Y + 0.045, 0]}
        material={materials.woodDark}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.34, 0.4, 0.09, 10]} />
      </mesh>
      <mesh
        position={[0, GARDEN_Y + 0.705, 0]}
        material={materials.woodWarm}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.5, 0.08, 1.5]} />
      </mesh>
      <mesh
        position={[0, GARDEN_Y + 0.785, 0]}
        material={materials.woodDark}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.38, 0.02, 1.38]} />
      </mesh>
      <mesh position={[0, GARDEN_Y + 0.797, 0]} material={materials.gold}>
        <boxGeometry args={[1.39, 0.004, 1.39]} />
      </mesh>

      <primitive object={chess.squares} />
      {chess.pieces.map((piece, index) => (
        <primitive key={`piece-${index}`} object={piece} />
      ))}
      <primitive object={chess.crenellations} />
      <primitive object={chess.crosses} />
      <primitive object={scorebook} />

      {/* Wooden bench to the garden side. */}
      <group position={[0, 0, 1.13]}>
        <mesh
          position={[-0.52, GARDEN_Y + 0.2, 0]}
          material={materials.stoneShade}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.17, 0.4, 0.36]} />
        </mesh>
        <mesh
          position={[0.52, GARDEN_Y + 0.2, 0]}
          material={materials.stoneShade}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.17, 0.4, 0.36]} />
        </mesh>
        {[-0.08, 0.08].map((offset) => (
          <mesh
            key={offset}
            position={[0, GARDEN_Y + 0.42, offset]}
            material={materials.woodPale}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.36, 0.045, 0.16]} />
          </mesh>
        ))}
        <mesh
          position={[0, GARDEN_Y + 0.48, 0.2]}
          material={materials.woodWarm}
          castShadow
        >
          <boxGeometry args={[1.36, 0.5, 0.045]} />
        </mesh>
      </group>

      {/* Stone bench tucked between two posts. */}
      <group position={[-1.14, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh
          position={[0, GARDEN_Y + 0.19, 0]}
          material={materials.stone}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.18, 0.12, 0.4]} />
        </mesh>
        <mesh
          position={[-0.42, GARDEN_Y + 0.09, 0]}
          material={materials.stoneShade}
          castShadow
        >
          <boxGeometry args={[0.16, 0.2, 0.34]} />
        </mesh>
        <mesh
          position={[0.42, GARDEN_Y + 0.09, 0]}
          material={materials.stoneShade}
          castShadow
        >
          <boxGeometry args={[0.16, 0.2, 0.34]} />
        </mesh>
        <mesh
          position={[0.2, GARDEN_Y + 0.27, 0]}
          material={materials.clothPink}
          castShadow
        >
          <boxGeometry args={[0.34, 0.05, 0.34]} />
        </mesh>
      </group>

      {/* Pergola posts, beams and rafters. */}
      {(
        [
          [-1.66, -1.6],
          [1.66, -1.6],
          [-1.66, 1.6],
          [1.66, 1.6],
        ] as const
      ).map(([x, z]) => (
        <mesh
          key={`${x}:${z}`}
          position={[x, GARDEN_Y + 1.08, z]}
          material={materials.timber}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.055, 0.07, 2.16, 7]} />
        </mesh>
      ))}
      {[-1.6, 1.6].map((z) => (
        <mesh
          key={`beam-${z}`}
          position={[0, GARDEN_Y + 2.19, z]}
          material={materials.timber}
          castShadow
        >
          <boxGeometry args={[3.7, 0.1, 0.12]} />
        </mesh>
      ))}
      {[-1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65].map((x) => (
        <mesh
          key={`rafter-${x}`}
          position={[x, GARDEN_Y + 2.27, 0]}
          material={materials.woodWarm}
          castShadow
        >
          <boxGeometry args={[0.065, 0.07, 3.42]} />
        </mesh>
      ))}
      {/* Curved-ish corner braces, made from leaning posts. */}
      {(
        [
          [-1.55, -1.5, 0.6],
          [1.55, -1.5, -0.6],
          [-1.55, 1.5, 0.6],
          [1.55, 1.5, -0.6],
        ] as const
      ).map(([x, z, tilt]) => (
        <mesh
          key={`brace-${x}:${z}`}
          position={[x * 0.9, GARDEN_Y + 1.7, z * 0.9]}
          rotation={[0.35, 0, tilt]}
          material={materials.woodDark}
          castShadow
        >
          <cylinderGeometry args={[0.028, 0.034, 0.7, 5]} />
        </mesh>
      ))}

      <primitive object={vines.leaves} />
      <primitive object={vines.blossoms} />

      {/* Hanging lantern and warm pool of light. */}
      <group position={[0, GARDEN_Y, 0]}>
        <mesh position={[0, 2.05, 0]} material={materials.iron}>
          <cylinderGeometry args={[0.008, 0.008, 0.28, 4]} />
        </mesh>
        <mesh position={[0, 1.88, 0]} material={materials.iron}>
          <boxGeometry args={[0.21, 0.025, 0.21]} />
        </mesh>
        <mesh position={[0, 1.77, 0]} material={materials.glassWarm}>
          <boxGeometry args={[0.16, 0.19, 0.16]} />
        </mesh>
        {[-1, 1].map((x) =>
          [-1, 1].map((z) => (
            <mesh
              key={`lantern-${x}:${z}`}
              position={[x * 0.09, 1.77, z * 0.09]}
              material={materials.iron}
            >
              <boxGeometry args={[0.012, 0.2, 0.012]} />
            </mesh>
          )),
        )}
        <mesh position={[0, 1.9, 0]} material={materials.iron}>
          <coneGeometry args={[0.15, 0.09, 4]} />
        </mesh>
        {quality !== "low" && (
          <pointLight
            position={[0, 1.8, 0]}
            color="#ffc98a"
            intensity={quality === "high" ? 3.4 : 2.2}
            distance={5.2}
            decay={2}
          />
        )}
      </group>

      {/* Scattered rose petals on the table — evidence of a long game. */}
      {[
        [-0.42, 0.9],
        [0.3, 0.72],
        [0.52, 0.5],
        [-0.2, 0.96],
      ].map(([x, z], index) => (
        <mesh
          key={`petal-${index}`}
          position={[x, GARDEN_Y + 0.812, z]}
          rotation={[-Math.PI / 2, 0, index * 0.9]}
          material={materials.rose}
        >
          <circleGeometry args={[0.028, 6]} />
        </mesh>
      ))}
    </group>
  );
}
