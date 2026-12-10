/**
 * Garden grounds: the stream, arched bridge, walled perimeter with a rose
 * arch gate, planting beds, lavender, stepping stones, lanterns and the slack
 * string lights that tie the three set-pieces together.
 *
 * Everything is static geometry. No clock-driven movement, so capture mode
 * sees the same garden on every frame.
 */

"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import {
  FLOWER_COLORS,
  GARDEN_Y,
  buildStringLight,
  gardenGeometry,
  gardenMaterials,
  instanceMesh,
  scatter,
  type InstanceSpec,
} from "./shared";

/**
 * The garden bridge sits on the open south-east meadow, east of the walled
 * garden and clear of the village footbridge. It crosses the rill where the
 * water widens into the last pool before the page edge.
 */
const BRIDGE: [number, number, number] = [-20.9, GARDEN_Y, 3.55];
const BRIDGE_ANGLE = 0;

type Bed = {
  seed: number;
  count: number;
  bounds: [number, number, number, number];
  avoid?: Array<[number, number, number]>;
};

const BEDS: Bed[] = [
  // West border beside the lavender, south of the reading nook footing.
  { seed: 101, count: 26, bounds: [-31.88, -30.66, 4.6, 6.05] },
  // North border behind the gazebo, east of the cottage so plaster stays clear.
  { seed: 102, count: 34, bounds: [-26.4, -20.1, 13.44, 13.96] },
  // Narrow border inside the gate.
  { seed: 104, count: 18, bounds: [-20.24, -19.76, 11.55, 13.1] },
];

/**
 * True when a point falls inside a rotated rectangular footprint. Used to keep
 * bank planting off the two bridge decks and the chess terrace.
 */
function insideFootprint(
  x: number,
  z: number,
  cx: number,
  cz: number,
  angle: number,
  halfX: number,
  halfZ: number,
): boolean {
  const dx = x - cx;
  const dz = z - cz;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  return Math.abs(lx) < halfX && Math.abs(lz) < halfZ;
}

/** Land the garden and its landmarks on the meadow without disturbing paths. */
export default function GardenGrounds({ quality = "high" }: { quality?: QualityTier }) {
  const materials = gardenMaterials();
  const geometry = gardenGeometry();

  const planting = useMemo(() => {
    const whiteBloom = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.74,
      flatShading: true,
    });
    const stems: InstanceSpec[] = [];
    const heads: InstanceSpec[] = [];
    const leaves: InstanceSpec[] = [];
    const lavenderStems: InstanceSpec[] = [];
    const lavenderSpikes: InstanceSpec[] = [];
    const foxgloves: InstanceSpec[] = [];
    const foxgloveStems: InstanceSpec[] = [];
    const rand = seeded(410);

    const addFlower = (
      x: number,
      z: number,
      height: number,
      color: string,
      baseY = GARDEN_Y + 0.02,
      withLeaf = true,
    ) => {
      const scale = height / 0.17;
      const lean = (rand() - 0.5) * 0.09;
      stems.push({
        position: [x, baseY, z],
        rotation: [lean, rand() * Math.PI, lean * 0.5],
        scale: [1, scale, 1],
      });
      heads.push({
        position: [x + lean * 0.24, baseY + height, z],
        rotation: [rand() * 0.6, rand() * Math.PI, 0],
        scale: [0.7 + rand() * 0.7, 0.6 + rand() * 0.6, 0.7 + rand() * 0.7],
        color,
      });
      if (withLeaf) {
        leaves.push({
          position: [x + (rand() - 0.5) * 0.14, baseY + 0.045, z + (rand() - 0.5) * 0.14],
          rotation: [rand() * 0.8, rand() * Math.PI, rand() * 0.8],
          scale: [0.4 + rand() * 0.35, 0.22 + rand() * 0.2, 0.4 + rand() * 0.35],
        });
      }
    };

    const addFoxglove = (x: number, z: number, height: number) => {
      foxgloveStems.push({
        position: [x, GARDEN_Y + 0.02, z],
        scale: [1, height / 0.3, 1],
        rotation: [0, rand() * Math.PI, (rand() - 0.5) * 0.08],
      });
      for (let level = 0; level < 4; level += 1) {
        const t = 0.46 + level * 0.15;
        foxgloves.push({
          position: [x + (rand() - 0.5) * 0.03, GARDEN_Y + 0.02 + height * t, z],
          rotation: [0, rand() * Math.PI, 0],
          scale: [0.9 - level * 0.12, 1.2, 0.9 - level * 0.12],
        });
      }
    };

    BEDS.forEach((bed) => {
      const points = scatter(bed.seed, bed.count, bed.bounds, bed.avoid ?? []);
      points.forEach(([x, z], index) => {
        const height = 0.13 + rand() * 0.2;
        const color = FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)];
        addFlower(x, z, height, color);
        if (index % 12 === 0) addFoxglove(x, z, 0.46 + rand() * 0.22);
      });
    });

    // The oval bed at the flower POI.
    const oval = { x: -21.35, z: 5.95, rx: 1.46, rz: 0.8 };
    for (let index = 0; index < 72; index += 1) {
      const angle = rand() * Math.PI * 2;
      const radius = Math.sqrt(rand());
      const x = oval.x + Math.cos(angle) * radius * oval.rx;
      const z = oval.z + Math.sin(angle) * radius * oval.rz;
      if (Math.hypot(x - oval.x, z - oval.z) < 0.42) continue;
      const height = 0.16 + rand() * 0.24;
      addFlower(
        x,
        z,
        height,
        FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)],
        GARDEN_Y + 0.13,
      );
      if (index % 14 === 0) addFoxglove(x, z, 0.5 + rand() * 0.2);
    }

    // Lavender rows beside the stream. The stems are short; the spikes read as
    // the soft purple haze from the meadow camera.
    [4.72, 5.0, 5.28].forEach((z, row) => {
      for (let index = 0; index < 4; index += 1) {
        const x = -31.85 + index * 0.28 + (rand() - 0.5) * 0.05;
        const jitterZ = z + (rand() - 0.5) * 0.05;
        const height = 0.26 + rand() * 0.14;
        lavenderStems.push({
          position: [x, GARDEN_Y + 0.02, jitterZ],
          rotation: [(rand() - 0.5) * 0.12, rand() * Math.PI, (rand() - 0.5) * 0.12],
          scale: [1, height / 0.3, 1],
        });
        lavenderSpikes.push({
          position: [x, GARDEN_Y + 0.02 + height, jitterZ],
          rotation: [0, rand() * Math.PI, 0],
          scale: [0.85 + row * 0.04, 0.9 + rand() * 0.35, 0.85 + row * 0.04],
        });
      }
    });

    // A second lavender drift along the south bank, clear of the water and the
    // terrace edge.
    for (let index = 0; index < 16; index += 1) {
      const x = -30.6 + rand() * 2.7;
      const z = 2.64 + rand() * 0.3;
      const height = 0.22 + rand() * 0.16;
      lavenderStems.push({
        position: [x, GARDEN_Y + 0.01, z],
        rotation: [0, rand() * Math.PI, (rand() - 0.5) * 0.16],
        scale: [1, height / 0.3, 1],
      });
      lavenderSpikes.push({
        position: [x, GARDEN_Y + 0.01 + height, z],
        rotation: [0, rand() * Math.PI, 0],
        scale: [0.8, 0.8 + rand() * 0.3, 0.8],
      });
    }

    return {
      stems: instanceMesh(geometry.flowerStem, materials.grassDeep, stems),
      heads: instanceMesh(geometry.flowerHead, whiteBloom, heads),
      leaves: instanceMesh(geometry.leafBlob, materials.leaf, leaves),
      lavenderStems: instanceMesh(geometry.lavenderStem, materials.grassDeep, lavenderStems),
      lavenderSpikes: instanceMesh(geometry.lavenderSpike, materials.lavenderBloom, lavenderSpikes),
      foxgloveStems: instanceMesh(geometry.lavenderStem, materials.grassDeep, foxgloveStems),
      foxgloves: instanceMesh(geometry.roseBloom, materials.foxglove, foxgloves),
    };
  }, [geometry, materials]);

  const works = useMemo(() => {
    const rand = seeded(912);
    const whiteStone = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.96 });
    const whiteSilk = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.72,
      flatShading: true,
    });

    // --- stream banks -------------------------------------------------------
    const bankStones: InstanceSpec[] = [];
    const stoneColors = ["#cfc1a3", "#b9ab90", "#ded1b5", "#9d9584"];
    for (let index = 0; index < 82; index += 1) {
      const x = -32.5 + rand() * 13.5;
      const side = rand() < 0.5 ? -1 : 1;
      const z =
        3.7 +
        Math.sin((x + 3) * 0.52) * 0.16 +
        side * (0.58 + rand() * 0.26);
      // Keep the banks clear of both bridge decks and the chess terrace.
      if (
        insideFootprint(x, z, -24.62, 4.98, -0.499, 1.72, 1.95) ||
        insideFootprint(x, z, BRIDGE[0], BRIDGE[2], 0, 0.85, 1.1) ||
        (x > -30.4 && x < -25.4 && z > 4.26)
      ) {
        continue;
      }
      bankStones.push({
        position: [x, GARDEN_Y + 0.015 + rand() * 0.02, z],
        rotation: [rand() * 0.5, rand() * Math.PI, rand() * 0.5],
        scale: [0.45 + rand() * 0.75, 0.3 + rand() * 0.4, 0.45 + rand() * 0.65],
        color: stoneColors[Math.floor(rand() * stoneColors.length)],
      });
    }

    const reeds: InstanceSpec[] = [];
    const clumps: Array<[number, number]> = [
      [-31.15, 3.0],
      [-29.0, 4.0],
      [-26.4, 3.03],
      [-22.4, 2.95],
      [-18.9, 3.25],
    ];
    clumps.forEach(([cx, cz]) => {
      for (let index = 0; index < 9; index += 1) {
        reeds.push({
          position: [cx + (rand() - 0.5) * 0.38, GARDEN_Y + 0.01, cz + (rand() - 0.5) * 0.25],
          rotation: [(rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25],
          scale: [1, 0.55 + rand() * 0.55, 1],
        });
      }
    });
    // A handful of reeds right at the bridge abutments.
    [[-21.95, 3.75], [-19.85, 3.3]].forEach(([cx, cz]) => {
      for (let index = 0; index < 5; index += 1) {
        reeds.push({
          position: [cx + (rand() - 0.5) * 0.3, GARDEN_Y + 0.01, cz + (rand() - 0.5) * 0.2],
          rotation: [0, rand() * Math.PI, (rand() - 0.5) * 0.2],
          scale: [1, 0.6 + rand() * 0.4, 1],
        });
      }
    });

    // --- steps and terraces -------------------------------------------------
    const stoneSpecs: InstanceSpec[] = [];
    const addPath = (points: Array<[number, number]>, count: number, seed: number) => {
      const local = seeded(seed);
      const curve = new THREE.CatmullRomCurve3(
        points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      );
      for (let index = 0; index < count; index += 1) {
        const t = count === 1 ? 0 : index / (count - 1);
        const point = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const side = index % 2 === 0 ? 0.14 : -0.12;
        stoneSpecs.push({
          position: [
            point.x - tangent.z * side,
            GARDEN_Y + 0.018 + local() * 0.006,
            point.z + tangent.x * side,
          ],
          rotation: [0, Math.atan2(tangent.x, tangent.z) + (local() - 0.5) * 0.35, 0],
          scale: [
            0.26 + local() * 0.09,
            0.045,
            0.19 + local() * 0.07,
          ],
          color: local() > 0.5 ? "#d8cbb0" : "#c3b69c",
        });
      }
    };
    // Lane from the village bridge landing up to the cottage door, keeping east
    // of the pond and west of the gazebo.
    addPath(
      [
        [-25.5, 6.6],
        [-25.25, 7.2],
        [-25.4, 8.0],
        [-25.7, 9.3],
        [-26.6, 10.4],
        [-27.6, 10.95],
      ],
      24,
      701,
    );
    addPath([[-25.55, 6.9], [-24.7, 7.3], [-23.8, 7.5]], 5, 702);
    addPath([[-25.8, 9.35], [-27.2, 9.3], [-28.4, 9.45], [-29.25, 9.55]], 7, 703);
    // Spur from the garden bridge north landing, outside the east wall, to the
    // gate opening.
    addPath(
      [
        [-20.6, 4.6],
        [-19.9, 5.0],
        [-19.5, 5.8],
        [-19.15, 6.8],
        [-19.05, 8.0],
        [-19.05, 9.2],
        [-19.25, 9.9],
        [-19.55, 10.2],
      ],
      14,
      705,
    );

    // --- low hedging and wall planting -------------------------------------
    const hedgeSpecs: InstanceSpec[] = [];
    for (let index = 0; index < 4; index += 1) {
      const x = -23.4 + index * 0.34;
      hedgeSpecs.push({
        position: [x, GARDEN_Y + 0.2, 4.65 + (rand() - 0.5) * 0.12],
        rotation: [0, rand() * Math.PI, 0],
        scale: [0.62 + rand() * 0.24, 0.48 + rand() * 0.2, 0.5 + rand() * 0.16],
      });
    }
    // A soft round bush at each end of the oval flower bed.
    [[-23.7, 5.6], [-19.9, 5.1]].forEach(([x, z]) => {
      for (let index = 0; index < 3; index += 1) {
        hedgeSpecs.push({
          position: [x + (rand() - 0.5) * 0.35, GARDEN_Y + 0.18, z + (rand() - 0.5) * 0.3],
          rotation: [0, rand() * Math.PI, 0],
          scale: [0.62 + rand() * 0.35, 0.48 + rand() * 0.2, 0.62 + rand() * 0.35],
        });
      }
    });

    const roseLeaves: InstanceSpec[] = [];
    const roseBlooms: InstanceSpec[] = [];
    const roseRuns: Array<{
      x: number;
      z: number;
      span: number;
      horizontal: boolean;
      y0: number;
      y1: number;
    }> = [
      { x: -32.16, z: 8.8, span: 3.0, horizontal: false, y0: 0.42, y1: 1.02 },
      { x: -32.16, z: 6.85, span: 2.2, horizontal: false, y0: 0.38, y1: 0.92 },
      { x: -23.1, z: 14.04, span: 5.2, horizontal: true, y0: 0.4, y1: 1.05 },
      { x: -19.58, z: 10.1, span: 1.7, horizontal: false, y0: 1.2, y1: 2.25 },
    ];
    roseRuns.forEach((run) => {
      for (let index = 0; index < 30; index += 1) {
        const offset = (rand() - 0.5) * run.span;
        const y = run.y0 + rand() * (run.y1 - run.y0);
        const jitter = (rand() - 0.5) * 0.16;
        roseLeaves.push({
          position: [
            run.horizontal ? run.x + offset : run.x + jitter,
            y,
            run.horizontal ? run.z + jitter : run.z + offset,
          ],
          rotation: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
          scale: [0.62 + rand() * 0.4, 0.45 + rand() * 0.3, 0.62 + rand() * 0.4],
        });
        if (index % 8 === 0) {
          roseBlooms.push({
            position: [
              run.horizontal ? run.x + offset + (rand() - 0.5) * 0.2 : run.x + 0.1 + jitter,
              y + 0.08,
              run.horizontal ? run.z + 0.1 + jitter : run.z + offset + (rand() - 0.5) * 0.2,
            ],
            rotation: [rand(), rand(), rand()],
            scale: 0.7 + rand() * 0.55,
            color: rand() > 0.5 ? "#e6a3ba" : "#c76a8d",
          });
        }
      }
    });

    // Mushrooms tucked along the wall footings.
    const mushroomStems: InstanceSpec[] = [];
    const mushroomCaps: InstanceSpec[] = [];
    for (let index = 0; index < 18; index += 1) {
      const west = index % 2 === 0;
      const x = west ? -31.9 + rand() * 0.22 : -26.1 + rand() * 5.6;
      const z = west ? 4.75 + rand() * 1.25 : 13.88 + rand() * 0.12;
      const scale = 0.6 + rand() * 0.7;
      mushroomStems.push({
        position: [x, GARDEN_Y + 0.035 * scale, z],
        scale: [scale, scale, scale],
      });
      mushroomCaps.push({
        position: [x, GARDEN_Y + 0.075 * scale, z],
        rotation: [0, rand() * Math.PI, 0],
        scale: [scale, scale * 0.65, scale],
      });
    }

    // --- dressings ----------------------------------------------------------
    const bridgeSlabs: InstanceSpec[] = [];
    const slabColors = ["#d3c4a5", "#c6b697", "#ddcfb2"];
    for (let index = 0; index < 9; index += 1) {
      const t = (index + 0.5) / 9;
      const z = -0.85 + index * 0.21;
      const y = 0.1 + 0.2 * Math.sin(Math.PI * t);
      const tilt = -0.33 * Math.cos(Math.PI * t);
      bridgeSlabs.push({
        position: [0, GARDEN_Y + y, z],
        rotation: [tilt, 0, 0],
        scale: [1.26, 0.075, 0.24],
        color: slabColors[index % slabColors.length],
      });
      [-0.61, 0.61].forEach((x) => {
        bridgeSlabs.push({
          position: [x, GARDEN_Y + y + 0.15, z],
          rotation: [tilt, 0, 0],
          scale: [0.1, 0.26, 0.23],
          color: slabColors[(index + 1) % slabColors.length],
        });
      });
    }

    return {
      whiteStone,
      whiteSilk,
      bankStones: instanceMesh(geometry.pebble, whiteStone, bankStones),
      reeds: instanceMesh(
        new THREE.CylinderGeometry(0.009, 0.014, 0.6, 4).translate(0, 0.3, 0),
        materials.grassDeep,
        reeds,
      ),
      stones: instanceMesh(new THREE.BoxGeometry(1, 1, 1), whiteStone, stoneSpecs),
      hedges: instanceMesh(new THREE.IcosahedronGeometry(0.5, 1), materials.hedge, hedgeSpecs),
      roseLeaves: instanceMesh(geometry.leafBlob, materials.leafDeep, roseLeaves),
      roseBlooms: instanceMesh(geometry.roseBloom, whiteSilk, roseBlooms),
      mushroomStems: instanceMesh(
        new THREE.CylinderGeometry(0.012, 0.016, 0.07, 5),
        materials.page,
        mushroomStems,
      ),
      mushroomCaps: instanceMesh(
        new THREE.SphereGeometry(0.055, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2),
        materials.terracotta,
        mushroomCaps,
      ),
      bridgeSlabs: instanceMesh(new THREE.BoxGeometry(1, 1, 1), materials.stoneLight, bridgeSlabs),
      stringLights: [
        // Pergola corner to the gazebo's south-west post.
        buildStringLight([-26.24, 2.26, 7.95], [-25.0, 2.55, 9.8], 0.34, 8),
        // Pergola corner to the reading nook's trellis beam.
        buildStringLight([-29.56, 2.26, 8.0], [-31.5, 2.27, 8.95], 0.45, 10),
        // The two cedar poles.
        buildStringLight([-24.7, 1.86, 5.2], [-24.7, 1.86, 8.9], 0.28, 9),
      ],
    };
  }, [geometry, materials]);

  const lanterns: Array<[number, number]> = [
    [-24.2, 5.1],
    [-25.7, 8.8],
    [-27.9, 10.55],
    [-20.15, 10.1],
  ];

  return (
    <group name="hobby-garden-grounds">
      {/* Gravel terrace beneath the chess table. */}
      <mesh
        position={[-27.9, GARDEN_Y + 0.006, 6.45]}
        material={materials.terrace}
        receiveShadow
      >
        <boxGeometry args={[4.9, 0.025, 4.3]} />
      </mesh>

      {/* Grass on the page margin beyond the inner meadow, so the wall planting
          and the west arm of the rill never sit on bare page. */}
      <mesh position={[-31.45, 0.018, 8.575]} material={materials.grass} receiveShadow>
        <boxGeometry args={[2.9, 0.012, 11.75]} />
      </mesh>
      <mesh position={[-24.575, 0.018, 13.725]} material={materials.grass} receiveShadow>
        <boxGeometry args={[10.85, 0.012, 1.45]} />
      </mesh>

      {/* Narrow gravel threshold along the cottage's east side, covering the
          unused village road disc where it surfaces beside the gazebo. */}
      <mesh position={[-26.42, GARDEN_Y + 0.05, 11.7]} material={materials.terrace} receiveShadow>
        <boxGeometry args={[0.56, 0.06, 3.4]} />
      </mesh>

      {/* --- stream ------------------------------------------------------- */}
      {(
        [
          [-31.2, 3.58, 1.5, 0.55],
          [-28.35, 3.52, 1.9, 0.6],
          [-25.3, 3.56, 1.8, 0.6],
          [-22.3, 3.68, 1.7, 0.58],
          [-19.6, 3.5, 1.1, 0.52],
        ] as const
      ).map(([x, z, rx, rz]) => (
        <group key={`stream-${x}`}>
          <mesh
            position={[x, GARDEN_Y + 0.012, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[rx + 0.12, rz + 0.1, 1]}
            material={materials.waterDeep}
            receiveShadow
          >
            <circleGeometry args={[1, 22]} />
          </mesh>
          <mesh
            position={[x, GARDEN_Y + 0.026, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[rx, rz, 1]}
            material={materials.water}
          >
            <circleGeometry args={[1, 22]} />
          </mesh>
        </group>
      ))}
      <primitive object={works.bankStones} />
      <primitive object={works.reeds} />

      {/* A few lily pads drifting near the west bank. */}
      {[
        [-30.55, 3.48, 0.75],
        [-30.05, 3.82, 0.55],
        [-29.65, 3.44, 0.65],
        [-26.15, 3.7, 0.5],
      ].map(([x, z, scale], index) => (
        <mesh
          key={`lily-${index}`}
          position={[x, GARDEN_Y + 0.038, z]}
          rotation={[-Math.PI / 2, 0, index * 0.7]}
          scale={scale}
          material={materials.leaf}
        >
          <circleGeometry args={[1, 12, 0.35, Math.PI * 2 - 0.45]} />
        </mesh>
      ))}

      {/* --- arched bridge ------------------------------------------------- */}
      <group position={BRIDGE} rotation={[0, BRIDGE_ANGLE, 0]} name="stream-bridge">
        {[-0.55, 0.55].map((x) => (
          <mesh
            key={`bridge-arch-${x}`}
            position={[x, GARDEN_Y + 0.005, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.stoneShade}
            castShadow
          >
            <torusGeometry args={[0.2, 0.055, 6, 14, Math.PI]} />
          </mesh>
        ))}
        <mesh position={[0, GARDEN_Y + 0.27, 0]} material={materials.stoneLight} castShadow>
          <boxGeometry args={[1.05, 0.09, 0.14]} />
        </mesh>
        <primitive object={works.bridgeSlabs} />
        {[-0.82, 0.82].map((z) =>
          [-0.63, 0.63].map((x) => (
            <group key={`bridge-pier-${x}:${z}`} position={[x, GARDEN_Y + 0.18, z]}>
              <mesh material={materials.stone} castShadow receiveShadow>
                <boxGeometry args={[0.17, 0.36, 0.17]} />
              </mesh>
              <mesh position={[0, 0.22, 0]} material={materials.stoneLight} castShadow>
                <sphereGeometry args={[0.085, 7, 5]} />
              </mesh>
            </group>
          )),
        )}
        {/* Abutments make the arch sit into the banks. */}
        {[-1.02, 1.02].map((z) => (
          <mesh
            key={`bridge-abutment-${z}`}
            position={[0, GARDEN_Y + 0.055, z]}
            material={materials.stoneShade}
            receiveShadow
          >
            <boxGeometry args={[1.42, 0.12, 0.34]} />
          </mesh>
        ))}
      </group>

      {/* --- stepping stones and hedges ----------------------------------- */}
      <primitive object={works.stones} />
      <primitive object={works.hedges} />

      {/* --- walls, piers and gate ---------------------------------------- */}
      {(
        [
          { position: [-32.34, GARDEN_Y + 0.4, 7.5] as const, size: [0.3, 0.8, 6.2] as const },
          { position: [-22.93, GARDEN_Y + 0.4, 14.2] as const, size: [6.95, 0.8, 0.3] as const },
          { position: [-19.5, GARDEN_Y + 0.4, 8.35] as const, size: [0.3, 0.8, 1.75] as const },
          { position: [-19.5, GARDEN_Y + 0.4, 12.55] as const, size: [0.3, 0.8, 3.05] as const },
        ] as const
      ).map((wall, index) => (
        <group key={`wall-${index}`}>
          <mesh position={wall.position} material={materials.stone} castShadow receiveShadow>
            <boxGeometry args={wall.size} />
          </mesh>
          <mesh
            position={[wall.position[0], wall.position[1] + 0.44, wall.position[2]]}
            material={materials.stoneLight}
            castShadow
          >
            <boxGeometry args={[wall.size[0] + 0.08, 0.08, wall.size[2] + 0.08]} />
          </mesh>
        </group>
      ))}
      {(
        [
          [-32.34, 4.35],
          [-32.34, 10.6],
          [-26.4, 13.65],
          [-19.5, 13.65],
          [-19.5, 9.05],
          [-19.5, 11.15],
          [-19.5, 7.6],
        ] as const
      ).map(([x, z]) => (
        <group key={`pier-${x}:${z}`} position={[x, GARDEN_Y, z]}>
          <mesh position={[0, 0.62, 0]} material={materials.stone} castShadow receiveShadow>
            <boxGeometry args={[0.46, 1.24, 0.46]} />
          </mesh>
          <mesh position={[0, 1.28, 0]} material={materials.stoneLight} castShadow>
            <boxGeometry args={[0.54, 0.1, 0.54]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={materials.stone} castShadow>
            <sphereGeometry args={[0.14, 8, 6]} />
          </mesh>
        </group>
      ))}

      {/* Rose arch over the gate. */}
      <group position={[-19.48, GARDEN_Y, 10.1]} name="garden-gate">
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 1.3, 0]} material={materials.iron}>
          <torusGeometry args={[0.95, 0.032, 5, 20, Math.PI]} />
        </mesh>
        {[-0.95, 0.95].map((z) => (
          <mesh key={`gate-arch-foot-${z}`} position={[0, 1.3, z]} material={materials.iron}>
            <sphereGeometry args={[0.05, 6, 5]} />
          </mesh>
        ))}
        {/* Open iron gate leaf, hinged at the north pier. */}
        <group position={[0, 0, 0.95]} rotation={[0, 1.18, 0]}>
          {Array.from({ length: 8 }, (_, index) => (
            <mesh
              key={`gate-bar-${index}`}
              position={[0, 0.68, -0.18 - index * 0.2]}
              material={materials.iron}
              castShadow
            >
              <cylinderGeometry args={[0.017, 0.017, 1.3, 5]} />
            </mesh>
          ))}
          {[0.22, 1.14].map((y) => (
            <mesh key={`gate-rail-${y}`} position={[0, y, -0.86]} material={materials.iron}>
              <boxGeometry args={[0.035, 0.035, 1.62]} />
            </mesh>
          ))}
          <mesh
            position={[0, 0.72, -0.86]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.iron}
          >
            <torusGeometry args={[0.18, 0.02, 4, 12]} />
          </mesh>
        </group>
      </group>
      <primitive object={works.roseLeaves} />
      <primitive object={works.roseBlooms} />

      {/* --- flower beds --------------------------------------------------- */}
      <group name="garden-beds">
        <mesh
          position={[-31.27, GARDEN_Y + 0.06, 5.32]}
          material={materials.stoneShade}
          receiveShadow
        >
          <boxGeometry args={[1.34, 0.12, 1.55]} />
        </mesh>
        <mesh position={[-31.27, GARDEN_Y + 0.09, 5.32]} material={materials.soil} receiveShadow>
          <boxGeometry args={[1.22, 0.12, 1.43]} />
        </mesh>
        <mesh
          position={[-23.25, GARDEN_Y + 0.06, 13.69]}
          material={materials.stoneShade}
          receiveShadow
        >
          <boxGeometry args={[6.6, 0.12, 0.7]} />
        </mesh>
        <mesh position={[-23.25, GARDEN_Y + 0.09, 13.69]} material={materials.soil} receiveShadow>
          <boxGeometry args={[6.45, 0.12, 0.58]} />
        </mesh>
        <mesh
          position={[-20.0, GARDEN_Y + 0.06, 12.35]}
          material={materials.stoneShade}
          receiveShadow
        >
          <boxGeometry args={[0.66, 0.12, 1.7]} />
        </mesh>
        <mesh position={[-20.0, GARDEN_Y + 0.09, 12.35]} material={materials.soil} receiveShadow>
          <boxGeometry args={[0.54, 0.12, 1.58]} />
        </mesh>
        {/* Oval rose bed. */}
        <mesh
          position={[-21.35, GARDEN_Y + 0.075, 5.95]}
          scale={[1.85, 0.13, 1.08]}
          material={materials.stoneShade}
          receiveShadow
        >
          <cylinderGeometry args={[1, 1, 1, 22]} />
        </mesh>
        <mesh
          position={[-21.35, GARDEN_Y + 0.132, 5.95]}
          scale={[1.7, 0.03, 0.95]}
          material={materials.soil}
          receiveShadow
        >
          <cylinderGeometry args={[1, 1, 1, 22]} />
        </mesh>
      </group>
      <primitive object={planting.stems} />
      <primitive object={planting.heads} />
      <primitive object={planting.leaves} />
      <primitive object={planting.lavenderStems} />
      <primitive object={planting.lavenderSpikes} />
      <primitive object={planting.foxgloveStems} />
      <primitive object={planting.foxgloves} />

      {/* A stone birdbath in the oval bed. */}
      <group position={[-21.35, GARDEN_Y + 0.13, 5.95]} name="garden-birdbath">
        <mesh position={[0, 0.08, 0]} material={materials.stoneLight} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.22, 0.14, 10]} />
        </mesh>
        <mesh position={[0, 0.32, 0]} material={materials.stone} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.44, 8]} />
        </mesh>
        <mesh position={[0, 0.55, 0]} material={materials.stoneLight} castShadow>
          <cylinderGeometry args={[0.38, 0.27, 0.1, 14]} />
        </mesh>
        <mesh
          position={[0, 0.595, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.water}
        >
          <circleGeometry args={[0.31, 16]} />
        </mesh>
        <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.stone}>
          <torusGeometry args={[0.34, 0.025, 5, 18]} />
        </mesh>
      </group>

      {/* Watering can, tucked beside the oval bed. */}
      <group position={[-23.15, GARDEN_Y, 5.2]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.11, 0]} material={materials.brassDeep} castShadow>
          <cylinderGeometry args={[0.12, 0.1, 0.22, 10]} />
        </mesh>
        <mesh
          position={[0.16, 0.17, 0]}
          rotation={[0, 0, -1.1]}
          material={materials.brassDeep}
          castShadow
        >
          <cylinderGeometry args={[0.018, 0.032, 0.28, 6]} />
        </mesh>
        <mesh
          position={[0.3, 0.23, 0]}
          rotation={[0, 0, -0.15]}
          material={materials.brass}
          castShadow
        >
          <cylinderGeometry args={[0.05, 0.025, 0.06, 8]} />
        </mesh>
        <mesh
          position={[-0.06, 0.26, 0]}
          rotation={[0, 0, 0.35]}
          material={materials.brassDeep}
        >
          <torusGeometry args={[0.09, 0.012, 4, 10, Math.PI]} />
        </mesh>
      </group>

      {/* Bee skep beside the lavender rows. */}
      <group position={[-31.2, GARDEN_Y, 4.5]} name="garden-bee-skep">
        <mesh position={[0, 0.06, 0]} material={materials.woodDark} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.12, 10]} />
        </mesh>
        <mesh position={[0, 0.26, 0]} material={materials.creamBloom} castShadow>
          <sphereGeometry args={[0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {[0.2, 0.29, 0.38].map((y, index) => (
          <mesh key={`skep-band-${y}`} position={[0, y, 0]} material={materials.goldBloom}>
            <torusGeometry args={[0.3 - index * 0.035, 0.012, 4, 14]} />
          </mesh>
        ))}
        <mesh position={[0, 0.56, 0]} material={materials.woodDark}>
          <sphereGeometry args={[0.035, 6, 5]} />
        </mesh>
      </group>

      {/* --- lanterns ------------------------------------------------------ */}
      {lanterns.map(([x, z], index) => (
        <group key={`lantern-${index}`} position={[x, GARDEN_Y, z]} name="garden-lantern">
          <mesh position={[0, 0.07, 0]} material={materials.stoneShade} castShadow>
            <cylinderGeometry args={[0.12, 0.16, 0.1, 8]} />
          </mesh>
          <mesh position={[0, 0.68, 0]} material={materials.iron} castShadow>
            <cylinderGeometry args={[0.024, 0.034, 1.22, 6]} />
          </mesh>
          <mesh position={[0, 1.32, 0]} material={materials.iron} castShadow>
            <boxGeometry args={[0.19, 0.05, 0.19]} />
          </mesh>
          <mesh position={[0, 1.46, 0]} material={materials.glassWarm}>
            <boxGeometry args={[0.14, 0.2, 0.14]} />
          </mesh>
          {[-0.1, 0.1].flatMap((dx) =>
            [-0.1, 0.1].map((dz) => (
              <mesh
                key={`lantern-post-${dx}:${dz}`}
                position={[dx, 1.46, dz]}
                material={materials.iron}
              >
                <boxGeometry args={[0.02, 0.24, 0.02]} />
              </mesh>
            )),
          )}
          <mesh position={[0, 1.61, 0]} material={materials.iron} castShadow>
            <coneGeometry args={[0.14, 0.12, 4]} />
          </mesh>
          <mesh position={[0, 1.69, 0]} material={materials.iron}>
            <sphereGeometry args={[0.025, 6, 5]} />
          </mesh>
          {quality === "high" && index === 1 ? (
            <pointLight
              position={[0, 1.48, 0]}
              intensity={2.2}
              distance={4.2}
              decay={2}
              color="#ffc37e"
            />
          ) : null}
        </group>
      ))}

      {/* Two cedar poles carrying the third string light. */}
      {[
        [-24.7, 5.2],
        [-24.7, 8.9],
      ].map(([x, z], index) => (
        <group key={`string-pole-${index}`} position={[x, GARDEN_Y, z]}>
          <mesh position={[0, 0.85, 0]} material={materials.timber} castShadow>
            <cylinderGeometry args={[0.045, 0.06, 1.7, 7]} />
          </mesh>
          <mesh position={[0, 1.72, 0]} material={materials.iron}>
            <sphereGeometry args={[0.035, 6, 5]} />
          </mesh>
          <mesh position={[0, 1.64, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.iron}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 5]} />
          </mesh>
        </group>
      ))}
      {works.stringLights.map((light, index) => (
        <group key={`string-light-${index}`}>
          <primitive object={light.line} />
          <primitive object={light.bulbs} />
        </group>
      ))}

      {/* Wall mushrooms. */}
      <primitive object={works.mushroomStems} />
      <primitive object={works.mushroomCaps} />

      {/* Clipped topiary flanking the gate. */}
      {[8.65, 11.55].map((z) => (
        <group key={`topiary-${z}`} position={[-20.0, GARDEN_Y, z]}>
          <mesh position={[0, 0.12, 0]} material={materials.terracotta} castShadow>
            <cylinderGeometry args={[0.15, 0.12, 0.24, 8]} />
          </mesh>
          <mesh position={[0, 0.55, 0]} material={materials.hedge} castShadow>
            <coneGeometry args={[0.23, 0.7, 8]} />
          </mesh>
          <mesh position={[0, 0.94, 0]} material={materials.rose}>
            <sphereGeometry args={[0.06, 6, 5]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
