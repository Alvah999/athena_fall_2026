"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";

type Props = { progressRef: ProgressRef };

const PAGE_Y = 0.235;
const PALETTE = [
  "#5e448a",
  "#7a5ca8",
  "#9a82c4",
  "#c9b6e4",
  "#efe2cf",
  "#f6eddc",
  "#8d76b5",
];

const hero = (n: number) => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

type Building = {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  roof: string;
  delay: number;
  chimney: boolean;
};

type Tree = { x: number; z: number; delay: number; scale: number };
type Person = { x: number; z: number; color: string; phase: number };

const COLUMNS = [-1.46, -0.94, -0.16, 0.42, 0.98, 1.46];
const ROWS = [-0.9, -0.44, 0.28, 0.72];
const SKIPPED = new Set(["2:-0.44", "3:0.72"]);

function buildCity() {
  const buildings: Building[] = [];
  let index = 0;

  for (const z of ROWS) {
    for (const x of COLUMNS) {
      const column = COLUMNS.indexOf(x);
      if (SKIPPED.has(`${column}:${z}`)) continue;

      const width = 0.24 + hero(index + 1) * 0.17;
      const depth = 0.23 + hero(index + 2) * 0.16;
      const height =
        0.18 + hero(index + 3) * 0.5 + (hero(index + 9) > 0.82 ? 0.35 : 0);
      const color = PALETTE[Math.floor(hero(index + 5) * PALETTE.length)];
      const roofColor = hero(index + 6) > 0.45 ? "#47306e" : "#d9cbed";

      buildings.push({
        x,
        z,
        width,
        depth,
        height,
        color,
        roof: roofColor,
        delay:
          0.06 +
          Math.abs(x) * 0.12 +
          (z + 1) * 0.08 +
          hero(index + 8) * 0.16,
        chimney: height > 0.55 && hero(index + 10) > 0.45,
      });
      index += 1;
    }
  }

  return buildings;
}

const TREES: Tree[] = [
  { x: -1.68, z: 0.96, delay: 0.1, scale: 1 },
  { x: 1.7, z: 0.96, delay: 0.18, scale: 1.15 },
  { x: -1.7, z: -1.04, delay: 0.24, scale: 0.9 },
  { x: 1.68, z: -1.04, delay: 0.3, scale: 1.05 },
  { x: 0.72, z: 0.94, delay: 0.38, scale: 0.8 },
  { x: -0.72, z: -1.02, delay: 0.44, scale: 0.95 },
];

const PEOPLE: Person[] = [
  { x: 0.08, z: 0.96, color: "#5e448a", phase: 0.1 },
  { x: 0.2, z: 0.9, color: "#a36b8a", phase: 1.8 },
  { x: -1.15, z: -0.02, color: "#4b6f78", phase: 3.1 },
  { x: 1.22, z: -0.05, color: "#7a5ca8", phase: 4.6 },
];

export default function City({ progressRef }: Props) {
  const buildings = useMemo(buildCity, []);
  const buildingRefs = useRef<(THREE.Group | null)[]>([]);
  const treeRefs = useRef<(THREE.Group | null)[]>([]);
  const personRefs = useRef<(THREE.Group | null)[]>([]);
  const roadRef = useRef<THREE.Group>(null);
  const crossRoadRef = useRef<THREE.Group>(null);
  const carRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = clamp(progressRef.current, 0, 1);

    for (let i = 0; i < buildings.length; i += 1) {
      const group = buildingRefs.current[i];
      if (!group) continue;
      const building = buildings[i];
      const grow = smoothstep(
        0.2 + building.delay * 0.24,
        0.32 + building.delay * 0.24,
        p,
      );
      group.visible = grow > 0.002;
      group.scale.set(1, Math.max(0.001, grow), 1);
      group.position.y = PAGE_Y + (building.height / 2) * grow;
    }

    const roadGrow = smoothstep(0.18, 0.36, p);
    if (roadRef.current) {
      roadRef.current.scale.set(1, 1, Math.max(0.001, roadGrow));
      roadRef.current.visible = roadGrow > 0.002;
    }
    if (crossRoadRef.current) {
      crossRoadRef.current.scale.set(Math.max(0.001, roadGrow), 1, 1);
      crossRoadRef.current.visible = roadGrow > 0.002;
    }

    for (let i = 0; i < TREES.length; i += 1) {
      const group = treeRefs.current[i];
      if (!group) continue;
      const tree = TREES[i];
      const grow = smoothstep(
        0.34 + tree.delay * 0.2,
        0.44 + tree.delay * 0.2,
        p,
      );
      group.visible = grow > 0.002;
      group.scale.setScalar(Math.max(0.001, grow * tree.scale));
    }

    for (let i = 0; i < PEOPLE.length; i += 1) {
      const group = personRefs.current[i];
      if (!group) continue;
      const person = PEOPLE[i];
      const grow = smoothstep(0.5, 0.62, p);
      group.visible = grow > 0.002;
      group.scale.setScalar(Math.max(0.001, grow));
      group.position.y =
        PAGE_Y + 0.035 + Math.sin(t * 2.4 + person.phase) * 0.008;
    }

    const carsIn = smoothstep(0.58, 0.7, p);
    carRefs.current.forEach((car, index) => {
      if (!car) return;
      car.visible = carsIn > 0.002;
      car.scale.setScalar(Math.max(0.001, carsIn));
      if (index < 2) {
        car.position.z = -1.02 + ((t * 0.14 + index * 0.52) % 1) * 2.04;
        car.rotation.y = index === 0 ? Math.PI : 0;
      } else {
        car.position.x = -1.5 + ((t * 0.11 + 0.25) % 1) * 3;
      }
    });
  });

  return (
    <group>
      <group ref={roadRef} position={[-0.55, PAGE_Y + 0.006, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.3, 0.016, 2.3]} />
          <meshStandardMaterial color="#3f3159" roughness={0.85} />
        </mesh>
        {Array.from({ length: 11 }).map((_, index) => (
          <mesh
            key={index}
            position={[0, 0.011, -1.02 + index * 0.204]}
          >
            <boxGeometry args={[0.022, 0.006, 0.1]} />
            <meshStandardMaterial color="#f6eddc" roughness={0.7} />
          </mesh>
        ))}
      </group>

      <group ref={crossRoadRef} position={[0, PAGE_Y + 0.004, -0.12]}>
        <mesh receiveShadow>
          <boxGeometry args={[3.15, 0.014, 0.24]} />
          <meshStandardMaterial color="#49396a" roughness={0.88} />
        </mesh>
        {Array.from({ length: 13 }).map((_, index) => (
          <mesh
            key={index}
            position={[-1.5 + index * 0.25, 0.01, 0]}
          >
            <boxGeometry args={[0.09, 0.005, 0.014]} />
            <meshStandardMaterial color="#efe2cf" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {buildings.map((building, index) => (
        <group
          key={`${building.x}-${building.z}`}
          ref={(node) => {
            buildingRefs.current[index] = node;
          }}
          position={[building.x, PAGE_Y, building.z]}
          scale={[1, 0.001, 1]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry
              args={[building.width, building.height, building.depth]}
            />
            <meshStandardMaterial
              color={building.color}
              roughness={0.72}
              metalness={0.03}
            />
          </mesh>

          <mesh position={[0, building.height / 2 + 0.012, 0]}>
            <boxGeometry
              args={[building.width + 0.025, 0.024, building.depth + 0.025]}
            />
            <meshStandardMaterial color={building.roof} roughness={0.8} />
          </mesh>

          {[-0.22, 0.22].map((side) => (
            <mesh
              key={side}
              position={[
                building.width * side,
                -building.height * 0.08,
                building.depth / 2 + 0.002,
              ]}
            >
              <boxGeometry
                args={[0.018, building.height * 0.22, 0.006]}
              />
              <meshStandardMaterial
                color="#ffe9b0"
                emissive="#ffd98a"
                emissiveIntensity={0.55}
                roughness={0.5}
              />
            </mesh>
          ))}

          {building.chimney ? (
            <mesh
              position={[
                building.width * 0.24,
                building.height / 2 + 0.1,
                -building.depth * 0.18,
              ]}
              castShadow
            >
              <boxGeometry args={[0.07, 0.16, 0.07]} />
              <meshStandardMaterial color="#5e448a" roughness={0.75} />
            </mesh>
          ) : null}
        </group>
      ))}

      {TREES.map((tree, index) => (
        <group
          key={`${tree.x}-${tree.z}`}
          ref={(node) => {
            treeRefs.current[index] = node;
          }}
          position={[tree.x, PAGE_Y, tree.z]}
          scale={0.001}
        >
          <mesh position={[0, 0.075, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.026, 0.15, 7]} />
            <meshStandardMaterial color="#6b513c" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial color="#87a184" roughness={0.9} />
          </mesh>
          <mesh position={[0.055, 0.14, 0.02]} castShadow>
            <sphereGeometry args={[0.06, 9, 9]} />
            <meshStandardMaterial color="#a3b99b" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {PEOPLE.map((person, index) => (
        <group
          key={`${person.x}-${person.z}`}
          ref={(node) => {
            personRefs.current[index] = node;
          }}
          position={[person.x, PAGE_Y + 0.035, person.z]}
          scale={0.001}
        >
          <mesh position={[0, 0.018, 0]} castShadow>
            <capsuleGeometry args={[0.018, 0.05, 4, 8]} />
            <meshStandardMaterial color={person.color} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.072, 0]}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshStandardMaterial color="#f0dfc8" roughness={0.85} />
          </mesh>
          <mesh position={[0.025, 0.092, 0]}>
            <coneGeometry args={[0.038, 0.025, 10]} />
            <meshStandardMaterial
              color={index % 2 === 0 ? "#5e448a" : "#b06f88"}
              roughness={0.8}
            />
          </mesh>
        </group>
      ))}

      {[0, 1, 2].map((index) => (
        <group
          key={index}
          ref={(node) => {
            carRefs.current[index] = node;
          }}
          position={[
            index < 2 ? -0.55 : -1.4,
            PAGE_Y + 0.055,
            index < 2 ? -0.8 : -0.12,
          ]}
          scale={0.001}
        >
          <mesh castShadow>
            <boxGeometry args={[0.13, 0.045, 0.075]} />
            <meshStandardMaterial
              color={index === 1 ? "#efe2cf" : "#5e448a"}
              roughness={0.55}
              metalness={0.12}
            />
          </mesh>
          <mesh position={[0, 0.035, -0.005]}>
            <boxGeometry args={[0.07, 0.035, 0.062]} />
            <meshStandardMaterial color="#b7a6d6" roughness={0.4} />
          </mesh>
          <mesh position={[-0.067, -0.005, 0.03]}>
            <sphereGeometry args={[0.011, 8, 8]} />
            <meshStandardMaterial
              color="#ffe6a8"
              emissive="#ffd27a"
              emissiveIntensity={1.1}
            />
          </mesh>
          <mesh position={[-0.067, -0.005, -0.03]}>
            <sphereGeometry args={[0.011, 8, 8]} />
            <meshStandardMaterial
              color="#ffe6a8"
              emissive="#ffd27a"
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
