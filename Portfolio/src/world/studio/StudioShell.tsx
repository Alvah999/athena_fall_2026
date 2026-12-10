/**
 * The cottage shell: stone footing, plaster-and-timber walls, a deep-set
 * mullioned south window, an open door at the south-east corner, exposed
 * rafters and a steep shingled roof. The interior is deliberately enterable —
 * the camera passes through the door opening under the dropped tie beams.
 *
 * All measurements are village-local; the floor sits at STUDIO_FLOOR_Y.
 */

"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { QualityTier } from "@/world/config";
import { seeded } from "@/world/lib/geometry";
import { instanceMesh, type InstanceSpec } from "@/world/hobbies/shared";
import {
  STUDIO_EAVE_Y,
  STUDIO_FLOOR_Y,
  STUDIO_RIDGE_Y,
  STUDIO_RIDGE_Z,
  STUDIO_WALLS,
  studioGeometry,
  studioMaterials,
} from "./shared";

const SOUTH_Z = STUDIO_WALLS.southZ;
const NORTH_Z = STUDIO_WALLS.northZ;
const WEST_X = STUDIO_WALLS.westX;
const EAST_X = STUDIO_WALLS.eastX;
const THICK = STUDIO_WALLS.thickness;

const WINDOW = {
  minX: -31.25,
  maxX: -29.65,
  minY: 0.95,
  maxY: 2.15,
} as const;

const DOOR = {
  minX: -27.85,
  maxX: -26.95,
  maxY: 2.16,
} as const;

export default function StudioShell({ quality = "high" }: { quality?: QualityTier }) {
  const materials = studioMaterials();
  const geometry = studioGeometry();

  const exterior = useMemo(() => {
    const random = seeded(6221);
    const density = quality === "high" ? 1 : quality === "medium" ? 0.7 : 0.4;
    const leaves: InstanceSpec[] = [];
    const blooms: InstanceSpec[] = [];
    const addRose = (x: number, y: number, z: number, faceZ: boolean) => {
      leaves.push({
        position: [
          x + (random() - 0.5) * 0.26,
          y,
          z + (faceZ ? (random() - 0.5) * 0.12 : (random() - 0.5) * 0.26),
        ],
        rotation: [random() * Math.PI, random() * Math.PI, random() * Math.PI],
        scale: [0.4 + random() * 0.42, 0.3 + random() * 0.3, 0.4 + random() * 0.42],
      });
      if (random() > 0.76) {
        blooms.push({
          position: [
            x + (random() - 0.5) * 0.2,
            y + 0.05,
            z + (faceZ ? 0.08 : (random() - 0.5) * 0.2),
          ],
          rotation: [random(), random(), random()],
          scale: 0.65 + random() * 0.5,
          color: random() > 0.5 ? "#e6a3ba" : "#c76a8d",
        });
      }
    };

    // South front, either side of the window and door.
    for (let index = 0; index < Math.round(42 * density); index += 1) {
      const x = -32.2 + random() * 5.3;
      if (x > WINDOW.minX - 0.1 && x < WINDOW.maxX + 0.1) continue;
      if (x > DOOR.minX - 0.12 && x < DOOR.maxX + 0.12) continue;
      addRose(x, 0.35 + random() * 1.9, SOUTH_Z - 0.16, true);
    }
    // West gable wall.
    for (let index = 0; index < Math.round(26 * density); index += 1) {
      addRose(WEST_X - 0.16, 0.3 + random() * 1.9, 11.0 + random() * 3.0, false);
    }
    // A little around the door jambs.
    [DOOR.minX - 0.18, DOOR.maxX + 0.18].forEach((x) => {
      for (let index = 0; index < 10; index += 1) {
        addRose(x + (random() - 0.5) * 0.2, 0.3 + random() * 2.0, SOUTH_Z - 0.17, true);
      }
    });

    const boxFlowers: { stems: InstanceSpec[]; heads: InstanceSpec[]; leaves: InstanceSpec[] } = {
      stems: [],
      heads: [],
      leaves: [],
    };
    const colors = ["#e8a0b9", "#f3e6c8", "#d7b7e6", "#e4c273", "#c76a8d"];
    for (let index = 0; index < 14; index += 1) {
      const x = -31.1 + index * 0.1 + (random() - 0.5) * 0.05;
      const z = 10.72 + (random() - 0.5) * 0.1;
      const height = 0.14 + random() * 0.16;
      boxFlowers.stems.push({
        position: [x, 0.95, z],
        rotation: [(random() - 0.5) * 0.3, random() * Math.PI, (random() - 0.5) * 0.3],
        scale: [1, height / 0.2, 1],
      });
      boxFlowers.heads.push({
        position: [x, 0.95 + height, z],
        rotation: [random(), random(), random()],
        scale: 0.7 + random() * 0.5,
        color: colors[index % colors.length],
      });
      boxFlowers.leaves.push({
        position: [x, 0.97, z + (random() - 0.5) * 0.08],
        rotation: [random(), random(), random()],
        scale: [0.32, 0.16, 0.32],
      });
    }

    return {
      leaves: instanceMesh(geometry.leafBlob, materials.leafDeep, leaves),
      blooms: instanceMesh(geometry.roseBloom, materials.whiteFlat, blooms),
      boxStems: instanceMesh(geometry.flowerStem, materials.leafDeep, boxFlowers.stems),
      boxHeads: instanceMesh(geometry.flowerHead, materials.whiteFlat, boxFlowers.heads),
      boxLeaves: instanceMesh(geometry.leafBlob, materials.leaf, boxFlowers.leaves),
    };
  }, [geometry, materials, quality]);

  const roofBattens = useMemo(() => {
    const specs: InstanceSpec[] = [];
    [0.22, 0.42, 0.62, 0.82].forEach((t) => {
      const southZ = 10.67 + t * 1.91;
      const northZ = 14.49 - t * 1.91;
      const y = STUDIO_EAVE_Y + t * 0.8 + 0.076;
      specs.push({
        position: [-29.65, y, southZ],
        rotation: [-0.398, 0, 0],
        scale: [6.32, 0.035, 0.045],
      });
      specs.push({
        position: [-29.65, y, northZ],
        rotation: [0.398, 0, 0],
        scale: [6.32, 0.035, 0.045],
      });
    });
    return instanceMesh(new THREE.BoxGeometry(1, 1, 1), materials.timberDark, specs);
  }, [materials]);

  const rafters = useMemo(() => {
    const specs: InstanceSpec[] = [];
    [-32.0, -30.8, -29.6, -28.4, -27.2].forEach((x) => {
      const run = 2.02;
      specs.push({
        position: [x, STUDIO_EAVE_Y + 0.36, 11.62],
        rotation: [-0.398, 0, 0],
        scale: [0.07, 0.09, run],
      });
      specs.push({
        position: [x, STUDIO_EAVE_Y + 0.36, 13.54],
        rotation: [0.398, 0, 0],
        scale: [0.07, 0.09, run],
      });
    });
    return instanceMesh(new THREE.BoxGeometry(1, 1, 1), materials.timber, specs);
  }, [materials]);

  // The gable triangle is an extruded profile; rotating it about y turns the
  // profile plane into the east/west wall.
  const gable = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.82, 0);
    shape.lineTo(1.82, 0);
    shape.lineTo(0, 0.8);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false });
  }, []);

  const shellWall = (
    position: [number, number, number],
    size: [number, number, number],
    key: string,
  ) => (
    <mesh key={key} position={position} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );

  return (
    <group name="studio-cottage-shell">
      {/* Stone footing and wooden floor. */}
      <mesh position={[-29.65, 0.13, 12.64]} material={materials.stone} castShadow receiveShadow>
        <boxGeometry args={[6.14, 0.26, 3.72]} />
      </mesh>
      {Array.from({ length: 9 }, (_, index) => (
        <mesh
          key={`floorboard-${index}`}
          position={[-32.26 + index * 0.63, STUDIO_FLOOR_Y - 0.02, 12.64]}
          material={index % 2 === 0 ? materials.floor : materials.floorPale}
          receiveShadow
        >
          <boxGeometry args={[0.6, 0.035, 3.02]} />
        </mesh>
      ))}

      {/* South wall, segmented around the window and door. */}
      {shellWall(
        [(-32.64 + WINDOW.minX) / 2, 1.39, SOUTH_Z],
        [WINDOW.minX + 32.64, 2.26, THICK],
        "south-west",
      )}
      {shellWall(
        [-28.75, 1.39, SOUTH_Z],
        [DOOR.minX - WINDOW.maxX, 2.26, THICK],
        "south-mid",
      )}
      {shellWall(
        [-26.805, 1.39, SOUTH_Z],
        [0.29, 2.26, THICK],
        "south-east",
      )}
      {shellWall(
        [(WINDOW.minX + WINDOW.maxX) / 2, 0.605, SOUTH_Z],
        [WINDOW.maxX - WINDOW.minX, 0.69, THICK],
        "south-below-window",
      )}
      {shellWall(
        [(WINDOW.minX + WINDOW.maxX) / 2, 2.335, SOUTH_Z],
        [WINDOW.maxX - WINDOW.minX, 0.37, THICK],
        "south-above-window",
      )}
      {shellWall(
        [(DOOR.minX + DOOR.maxX) / 2, 2.34, SOUTH_Z],
        [DOOR.maxX - DOOR.minX, 0.36, THICK],
        "south-above-door",
      )}

      {/* Remaining walls. */}
      {shellWall([-29.65, 1.39, NORTH_Z], [5.98, 2.26, THICK], "north")}
      {shellWall([WEST_X, 1.39, 12.64], [THICK, 2.26, 3.52], "west")}
      {shellWall([EAST_X, 1.39, 12.64], [THICK, 2.26, 3.52], "east")}

      {/* Gables. */}
      <mesh
        position={[WEST_X - 0.12, STUDIO_EAVE_Y, STUDIO_RIDGE_Z]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={gable}
        material={materials.plaster}
        castShadow
        receiveShadow
      />
      <mesh
        position={[EAST_X - 0.12, STUDIO_EAVE_Y, STUDIO_RIDGE_Z]}
        rotation={[0, Math.PI / 2, 0]}
        geometry={gable}
        material={materials.plaster}
        castShadow
        receiveShadow
      />

      {/* Roof slopes, ridge and bargeboards. */}
      <mesh
        position={[-29.65, STUDIO_EAVE_Y + 0.4, 11.64]}
        rotation={[-0.398, 0, 0]}
        material={materials.roof}
        castShadow
      >
        <boxGeometry args={[6.4, 0.12, 2.1]} />
      </mesh>
      <mesh
        position={[-29.65, STUDIO_EAVE_Y + 0.4, 13.52]}
        rotation={[0.398, 0, 0]}
        material={materials.roof}
        castShadow
      >
        <boxGeometry args={[6.4, 0.12, 2.1]} />
      </mesh>
      <mesh position={[-29.65, STUDIO_RIDGE_Y + 0.02, STUDIO_RIDGE_Z]} material={materials.timberDark}>
        <boxGeometry args={[6.46, 0.1, 0.16]} />
      </mesh>
      <primitive object={roofBattens} />
      {[WEST_X - 0.34, EAST_X + 0.34].map((x) => (
        <group key={`barge-${x}`} position={[x, 0, 0]}>
          <mesh
            position={[0, STUDIO_EAVE_Y + 0.4, 11.64]}
            rotation={[-0.398, 0, 0]}
            material={materials.timberDark}
          >
            <boxGeometry args={[0.09, 0.15, 2.18]} />
          </mesh>
          <mesh
            position={[0, STUDIO_EAVE_Y + 0.4, 13.52]}
            rotation={[0.398, 0, 0]}
            material={materials.timberDark}
          >
            <boxGeometry args={[0.09, 0.15, 2.18]} />
          </mesh>
        </group>
      ))}

      {/* Exposed interior rafters, ridge beam and tie beams. */}
      <primitive object={rafters} />
      <mesh position={[-29.65, STUDIO_RIDGE_Y - 0.14, STUDIO_RIDGE_Z]} material={materials.timber}>
        <boxGeometry args={[5.5, 0.14, 0.12]} />
      </mesh>
      {[11.75, 12.6, 13.45].map((z) => (
        <mesh key={`tie-${z}`} position={[-29.65, 2.44, z]} material={materials.timber} castShadow>
          <boxGeometry args={[5.5, 0.1, 0.11]} />
        </mesh>
      ))}

      {/* Interior corner posts and wall beams. */}
      {[
        [WEST_X + 0.16, SOUTH_Z + 0.16],
        [EAST_X - 0.16, SOUTH_Z + 0.16],
        [WEST_X + 0.16, NORTH_Z - 0.16],
        [EAST_X - 0.16, NORTH_Z - 0.16],
      ].map(([x, z]) => (
        <mesh
          key={`inner-post-${x}:${z}`}
          position={[x, 1.39, z]}
          material={materials.timber}
          castShadow
        >
          <boxGeometry args={[0.13, 2.26, 0.13]} />
        </mesh>
      ))}
      <mesh position={[-29.65, 2.34, SOUTH_Z + 0.16]} material={materials.timber}>
        <boxGeometry args={[5.5, 0.1, 0.12]} />
      </mesh>
      <mesh position={[-29.65, 1.02, NORTH_Z - 0.17]} material={materials.timber}>
        <boxGeometry args={[5.5, 0.09, 0.07]} />
      </mesh>

      {/* Exterior corner timbers and a horizontal band. */}
      {[
        [WEST_X - 0.14, SOUTH_Z - 0.14],
        [EAST_X + 0.14, SOUTH_Z - 0.14],
        [WEST_X - 0.14, NORTH_Z + 0.14],
        [EAST_X + 0.14, NORTH_Z + 0.14],
      ].map(([x, z]) => (
        <mesh
          key={`outer-post-${x}:${z}`}
          position={[x, 1.4, z]}
          material={materials.timberDark}
          castShadow
        >
          <boxGeometry args={[0.16, 2.28, 0.16]} />
        </mesh>
      ))}
      {[
        [-31.9, SOUTH_Z - 0.13],
        [-28.75, SOUTH_Z - 0.13],
      ].map(([x, z]) => (
        <mesh key={`front-stud-${x}`} position={[x, 1.4, z]} material={materials.timberDark} castShadow>
          <boxGeometry args={[0.1, 2.28, 0.08]} />
        </mesh>
      ))}
      <mesh position={[-29.65, 2.44, SOUTH_Z - 0.13]} material={materials.timberDark}>
        <boxGeometry args={[5.9, 0.11, 0.08]} />
      </mesh>
      {/* Sill-height band stops at the door; it runs under the window. */}
      <mesh position={[-30.225, 0.94, SOUTH_Z - 0.13]} material={materials.timberDark}>
        <boxGeometry args={[4.75, 0.09, 0.08]} />
      </mesh>
      <mesh position={[-26.805, 0.94, SOUTH_Z - 0.13]} material={materials.timberDark}>
        <boxGeometry args={[0.28, 0.09, 0.08]} />
      </mesh>

      {/* --- deep-set mullioned window ---------------------------------- */}
      <group position={[-30.45, 0, SOUTH_Z]} name="studio-window-frame">
        {/* Reveals line the thickness of the wall. */}
        <mesh position={[0, 0.93, 0]} material={materials.plasterWarm} receiveShadow>
          <boxGeometry args={[1.76, 0.06, 0.34]} />
        </mesh>
        <mesh position={[0, 2.17, 0]} material={materials.plasterWarm} receiveShadow>
          <boxGeometry args={[1.76, 0.06, 0.34]} />
        </mesh>
        {[-0.83, 0.83].map((x) => (
          <mesh key={`reveal-${x}`} position={[x, 1.55, 0]} material={materials.plasterWarm}>
            <boxGeometry args={[0.06, 1.24, 0.34]} />
          </mesh>
        ))}
        {/* The garden beyond the glass is the real village set-piece: this
            window is cut into the south wall, so no painted backdrop may sit
            behind it. (A blurred foliage texture used to fill the opening,
            which read as flat blobs and hid the modelled garden.) */}
        {/* Frame and mullions. */}
        {[
          [0, 1.55, -0.09, 0.07, 1.26, 0.1],
          [-0.77, 1.55, -0.09, 0.06, 1.26, 0.1],
          [0.77, 1.55, -0.09, 0.06, 1.26, 0.1],
          [0, 2.15, -0.09, 1.62, 0.07, 0.1],
          [0, 0.95, -0.09, 1.62, 0.07, 0.1],
          [0, 1.55, -0.09, 0.045, 1.2, 0.07],
          [0, 1.34, -0.09, 1.56, 0.04, 0.07],
          [0, 1.76, -0.09, 1.56, 0.04, 0.07],
        ].map(([x, y, z, sx, sy, sz], index) => (
          <mesh
            key={`mullion-${index}`}
            position={[x, y, z]}
            material={materials.timberDark}
            castShadow
          >
            <boxGeometry args={[sx, sy, sz]} />
          </mesh>
        ))}
        {/* Interior sill and a pair of little props. */}
        <mesh position={[0, 0.91, 0.18]} material={materials.wood} castShadow>
          <boxGeometry args={[1.82, 0.06, 0.3]} />
        </mesh>
        <mesh position={[0, 0.86, -0.18]} material={materials.stoneLight} castShadow>
          <boxGeometry args={[1.88, 0.07, 0.24]} />
        </mesh>
        <mesh position={[0.55, 0.98, 0.18]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.07, 0.055, 0.12, 8]} />
        </mesh>
        <mesh position={[0.55, 1.08, 0.18]} material={materials.leaf}>
          <icosahedronGeometry args={[0.09, 0]} />
        </mesh>
        <mesh position={[-0.5, 0.965, 0.16]} rotation={[0, 0.4, 0]} material={materials.leather}>
          <boxGeometry args={[0.22, 0.05, 0.16]} />
        </mesh>
      </group>

      {/* Exterior flower box under the window. */}
      <group position={[-30.45, 0, 10.73]} name="studio-window-box">
        <mesh position={[0, 0.87, 0]} material={materials.woodWarm} castShadow>
          <boxGeometry args={[1.72, 0.2, 0.26]} />
        </mesh>
        <mesh position={[0, 0.965, 0]} material={materials.soil}>
          <boxGeometry args={[1.6, 0.04, 0.18]} />
        </mesh>
        <primitive object={exterior.boxStems} />
        <primitive object={exterior.boxHeads} />
        <primitive object={exterior.boxLeaves} />
      </group>

      {/* --- door --------------------------------------------------------- */}
      <group position={[0, 0, SOUTH_Z]} name="studio-door">
        {[-0.47, 0.47].map((x) => (
          <mesh
            key={`door-jamb-${x}`}
            position={[(DOOR.minX + DOOR.maxX) / 2 + x, 1.24, 0]}
            material={materials.timberDark}
            castShadow
          >
            <boxGeometry args={[0.09, 1.96, 0.28]} />
          </mesh>
        ))}
        <mesh
          position={[(DOOR.minX + DOOR.maxX) / 2, 2.2, 0]}
          material={materials.timberDark}
          castShadow
        >
          <boxGeometry args={[1.02, 0.1, 0.28]} />
        </mesh>
        {/* Door leaf swung inward, with plank lines, hinges and a handle. */}
        <group position={[DOOR.minX, STUDIO_FLOOR_Y, 0]} rotation={[0, -1.2, 0]}>
          <mesh position={[0.44, 0.92, 0]} material={materials.woodWarm} castShadow>
            <boxGeometry args={[0.86, 1.84, 0.06]} />
          </mesh>
          {[0.16, 0.38, 0.6, 0.82].map((x) => (
            <mesh key={`door-plank-${x}`} position={[x, 0.92, -0.035]} material={materials.woodDark}>
              <boxGeometry args={[0.025, 1.8, 0.02]} />
            </mesh>
          ))}
          <mesh position={[0.72, 0.92, -0.06]} material={materials.iron}>
            <sphereGeometry args={[0.035, 7, 6]} />
          </mesh>
          {[0.25, 1.55].map((y) => (
            <mesh key={`hinge-${y}`} position={[0.02, y, -0.04]} material={materials.iron}>
              <boxGeometry args={[0.1, 0.05, 0.025]} />
            </mesh>
          ))}
          <mesh position={[0.44, 0.5, 0.032]} material={materials.ribbon}>
            <boxGeometry args={[0.1, 0.32, 0.01]} />
          </mesh>
        </group>
        {/* Stone step outside. */}
        <mesh position={[-0.0, 0.07, -0.34]} material={materials.stoneLight} castShadow receiveShadow>
          <boxGeometry args={[1.28, 0.14, 0.5]} />
        </mesh>
      </group>

      {/* Exterior wall lantern and little plaque. */}
      <group position={[-28.12, 1.62, 10.83]} name="studio-door-lantern">
        <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} material={materials.iron}>
          <cylinderGeometry args={[0.016, 0.016, 0.22, 5]} />
        </mesh>
        <mesh position={[0, 0.06, 0.2]} material={materials.iron}>
          <boxGeometry args={[0.16, 0.04, 0.16]} />
        </mesh>
        <mesh position={[0, -0.04, 0.2]} material={materials.glassWarm}>
          <boxGeometry args={[0.12, 0.17, 0.12]} />
        </mesh>
        <mesh position={[0, -0.15, 0.2]} material={materials.iron}>
          <coneGeometry args={[0.11, 0.1, 4]} />
        </mesh>
      </group>
      <group position={[-27.4, 2.22, 10.84]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.woodDark}>
          <cylinderGeometry args={[0.22, 0.22, 0.035, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.025]} material={materials.gold}>
          <torusGeometry args={[0.15, 0.012, 4, 18]} />
        </mesh>
        <mesh position={[0, 0, 0.035]} material={materials.creamBloom}>
          <circleGeometry args={[0.1, 12]} />
        </mesh>
      </group>

      {/* Climbing roses. */}
      <primitive object={exterior.leaves} />
      <primitive object={exterior.blooms} />

      {/* Chimney on the north slope. */}
      <group position={[-31.55, 0, 13.32]} name="studio-chimney">
        <mesh position={[0, 3.42, 0]} material={materials.stone} castShadow>
          <boxGeometry args={[0.5, 1.2, 0.5]} />
        </mesh>
        <mesh position={[0, 4.05, 0]} material={materials.stoneLight} castShadow>
          <boxGeometry args={[0.62, 0.1, 0.62]} />
        </mesh>
        <mesh position={[0, 4.17, 0]} material={materials.terracotta} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 0.2, 8]} />
        </mesh>
      </group>

      {/* Cobbled apron at the door. */}
      <mesh position={[-27.4, 0.025, 10.34]} material={materials.stoneShade} receiveShadow>
        <boxGeometry args={[1.5, 0.05, 0.5]} />
      </mesh>
    </group>
  );
}
