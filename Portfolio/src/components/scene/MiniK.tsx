"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import type { MementosTab } from "@/lib/mementos";
import { clamp, mix, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";

type Props = {
  progressRef: ProgressRef;
  activeTab: MementosTab;
};

export default function MiniK({ progressRef, activeTab }: Props) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftEye = useRef<THREE.Group>(null);
  const rightEye = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = clamp(progressRef.current, 0, 1);
    const rise = smoothstep(0.03, 0.24, p);
    const dance =
      smoothstep(0.26, 0.34, p) * (1 - smoothstep(0.44, 0.54, p));
    const land = smoothstep(0.8, 0.96, p);

    if (root.current) {
      const bob =
        Math.sin(t * 1.7) * 0.03 +
        Math.abs(Math.sin(t * 6.2)) * 0.07 * dance;
      root.current.position.y = mix(-0.55, 0.2, rise) + bob;
      root.current.position.x =
        Math.sin(t * 0.8) * 0.02 + land * 0.95;
      root.current.position.z =
        mix(-0.1, 0.5, rise) - smoothstep(0.62, 0.9, p) * 0.35;
      root.current.rotation.y =
        mix(0, -0.12, rise) +
        (activeTab === "person" ? 0.32 : activeTab === "task" ? 0.08 : -0.2) *
          land;
      root.current.rotation.z =
        Math.sin(t * 7.2) * 0.16 * dance + Math.sin(t * 1.1) * 0.02;
      const scale = mix(0.86, 1, rise) * (1 - land * 0.04);
      root.current.scale.setScalar(scale);
    }

    if (head.current) {
      head.current.rotation.y = mix(
        0,
        activeTab === "person" ? 0.34 : activeTab === "task" ? -0.16 : 0.1,
        land,
      );
      head.current.rotation.z =
        Math.sin(t * 2.1) * 0.05 + Math.sin(t * 8) * 0.05 * dance;
    }

    if (rightArm.current) {
      rightArm.current.rotation.z =
        0.15 + Math.sin(t * 8.4) * 0.55 * dance + 1.15 * land;
    }
    if (leftArm.current) {
      leftArm.current.rotation.z =
        -0.15 - Math.sin(t * 8.4 + 0.6) * 0.55 * dance - 0.1 * land;
    }

    const blinkPhase = t % 3.7;
    const blink =
      1 - 0.88 * Math.max(0, 1 - Math.abs(blinkPhase - 3.56) / 0.085);
    if (leftEye.current) leftEye.current.scale.y = blink;
    if (rightEye.current) rightEye.current.scale.y = blink;
  });

  return (
    <group ref={root} position={[0, -0.55, 0]}>
      <mesh position={[-0.14, 0.14, 0]}>
        <capsuleGeometry args={[0.075, 0.2, 6, 12]} />
        <meshStandardMaterial color="#efe6fb" roughness={0.9} />
      </mesh>
      <mesh position={[0.14, 0.14, 0]}>
        <capsuleGeometry args={[0.075, 0.2, 6, 12]} />
        <meshStandardMaterial color="#efe6fb" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.46, 0]}>
        <capsuleGeometry args={[0.28, 0.36, 8, 20]} />
        <meshStandardMaterial color="#f7f1ff" roughness={0.85} />
      </mesh>

      <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.235, 0.052, 10, 26]} />
        <meshStandardMaterial color="#5e448a" roughness={0.7} />
      </mesh>
      <mesh position={[0.24, 0.52, 0.12]} rotation={[0.2, 0, 0.45]}>
        <boxGeometry args={[0.11, 0.36, 0.035]} />
        <meshStandardMaterial color="#5e448a" roughness={0.7} />
      </mesh>

      <group ref={leftArm} position={[-0.32, 0.62, 0]}>
        <mesh position={[0, -0.18, 0]}>
          <capsuleGeometry args={[0.065, 0.24, 6, 12]} />
          <meshStandardMaterial color="#f4ecff" roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.32, 0.62, 0]}>
        <mesh position={[0, -0.18, 0]}>
          <capsuleGeometry args={[0.065, 0.24, 6, 12]} />
          <meshStandardMaterial color="#f4ecff" roughness={0.9} />
        </mesh>
      </group>

      <group ref={head} position={[0, 1.08, 0]}>
        <mesh>
          <sphereGeometry args={[0.46, 32, 32]} />
          <meshStandardMaterial color="#fbf7ff" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.46, -0.02]} rotation={[0.06, 0, -0.12]}>
          <coneGeometry args={[0.075, 0.22, 12]} />
          <meshStandardMaterial color="#5e448a" roughness={0.65} />
        </mesh>

        <group ref={leftEye} position={[-0.16, 0.06, 0.4]}>
          <mesh scale={[1, 1.28, 0.55]}>
            <sphereGeometry args={[0.105, 20, 20]} />
            <meshStandardMaterial color="#fffdfd" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.01, 0.055]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial color="#201a30" roughness={0.5} />
          </mesh>
        </group>
        <group ref={rightEye} position={[0.16, 0.06, 0.4]}>
          <mesh scale={[1, 1.28, 0.55]}>
            <sphereGeometry args={[0.105, 20, 20]} />
            <meshStandardMaterial color="#fffdfd" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.01, 0.055]}>
            <sphereGeometry args={[0.052, 16, 16]} />
            <meshStandardMaterial color="#201a30" roughness={0.5} />
          </mesh>
        </group>

        <mesh position={[-0.28, -0.08, 0.35]} scale={[1, 0.65, 0.4]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#d9b8d8" transparent opacity={0.75} />
        </mesh>
        <mesh position={[0.28, -0.08, 0.35]} scale={[1, 0.65, 0.4]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#d9b8d8" transparent opacity={0.75} />
        </mesh>

        <mesh position={[0, -0.05, 0.43]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.09, 0.012, 8, 20, Math.PI]} />
          <meshBasicMaterial color="#201a30" />
        </mesh>
      </group>
    </group>
  );
}
