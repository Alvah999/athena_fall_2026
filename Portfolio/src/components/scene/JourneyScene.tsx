"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import MiniK from "@/components/scene/MiniK";
import type { MementosTab } from "@/lib/mementos";
import { clamp, damp, mix, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";

type Props = {
  progressRef: ProgressRef;
  activeTab: MementosTab;
};

function CameraRig({ progressRef }: { progressRef: ProgressRef }) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = clamp(progressRef.current, 0, 1);
    const through = smoothstep(0.55, 0.82, p);
    const settle = smoothstep(0.84, 1, p);

    const targetZ = mix(6.5, 4.3, through) + settle * 1.15;
    const targetY = mix(1.3, 1.05, through) + Math.sin(p * Math.PI) * 0.1;
    const targetX = Math.sin(p * Math.PI * 0.8) * 0.35;

    camera.position.x = damp(camera.position.x, targetX, 3.2, dt);
    camera.position.y = damp(camera.position.y, targetY, 3.2, dt);
    camera.position.z = damp(camera.position.z, targetZ, 3.2, dt);
    camera.lookAt(0, mix(0.15, 0.55, through), 0);
  });

  return null;
}

export default function JourneyScene({ progressRef, activeTab }: Props) {
  const book = useRef<THREE.Group>(null);
  const cover = useRef<THREE.Group>(null);
  const leftDoor = useRef<THREE.Group>(null);
  const rightDoor = useRef<THREE.Group>(null);
  const lintel = useRef<THREE.Group>(null);
  const stars = useRef<THREE.Points>(null);
  const threadTip = useRef<THREE.Mesh>(null);

  const thread = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 90; i += 1) {
      const t = i / 90;
      points.push(
        new THREE.Vector3(
          -1.45 + t * 2.9,
          0.18 + Math.sin(t * Math.PI) * 0.82,
          0.85 + Math.cos(t * Math.PI * 1.4) * 0.22,
        ),
      );
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    geometry.setDrawRange(0, 0);
    const material = new THREE.LineBasicMaterial({
      color: "#5e448a",
      transparent: true,
      opacity: 0.9,
    });
    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    return line;
  }, []);

  const starGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(72 * 3);
    const rand = (n: number) => {
      const value = Math.sin(n) * 43758.5453;
      return value - Math.floor(value);
    };
    for (let i = 0; i < 72; i += 1) {
      positions[i * 3] = (rand(i + 1) - 0.5) * 7;
      positions[i * 3 + 1] = rand(i * 2 + 3) * 3.6 - 0.5;
      positions[i * 3 + 2] = (rand(i * 3 + 5) - 0.5) * 4;
    }
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3),
    );
    return geometry;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = clamp(progressRef.current, 0, 1);
    const open = smoothstep(0.1, 0.3, p);
    const door =
      smoothstep(0.6, 0.82, p) * (1 - smoothstep(0.9, 1, p));

    if (book.current) {
      book.current.position.y = -0.06 + Math.sin(t * 0.9) * 0.025;
      book.current.rotation.y = -0.18 + Math.sin(t * 0.35) * 0.04;
      book.current.rotation.x = 0.16;
    }

    if (cover.current) {
      cover.current.rotation.z =
        open * 2.08 + smoothstep(0.62, 0.86, p) * 0.22;
    }

    const raiseDoor = (ref: RefObject<THREE.Group | null>) => {
      const group = ref.current;
      if (!group) return;
      group.visible = door > 0.01;
      group.scale.y = Math.max(0.001, door);
      group.position.y = mix(0.1, 1.02, door);
    };
    raiseDoor(leftDoor);
    raiseDoor(rightDoor);
    if (leftDoor.current) leftDoor.current.rotation.y = mix(-0.9, 0.06, door);
    if (rightDoor.current) rightDoor.current.rotation.y = mix(0.9, -0.06, door);

    if (lintel.current) {
      lintel.current.visible = door > 0.02;
      lintel.current.scale.x = Math.max(0.001, door);
      lintel.current.position.y = mix(1.5, 2.02, door);
      lintel.current.position.z = 0.24;
    }

    const count = Math.max(2, Math.floor(clamp(p * 1.05, 0, 1) * 90));
    thread.geometry.setDrawRange(0, count);

    if (threadTip.current) {
      const points = (thread.geometry as THREE.BufferGeometry).attributes
        .position as THREE.BufferAttribute;
      const index = Math.min(points.count - 1, count);
      threadTip.current.position.set(
        points.getX(index),
        points.getY(index),
        points.getZ(index),
      );
      threadTip.current.visible = p > 0.04;
    }

    if (stars.current) {
      stars.current.rotation.y = t * 0.04;
      stars.current.rotation.x = Math.sin(t * 0.1) * 0.05;
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight
        position={[3.5, 6, 4.5]}
        intensity={1.25}
        color="#fff8ef"
      />
      <pointLight position={[-4, 2.5, -2]} intensity={14} color="#b79be0" />

      <CameraRig progressRef={progressRef} />

      <group ref={book}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[3.7, 0.12, 2.6]} />
          <meshStandardMaterial color="#47306e" roughness={0.72} />
        </mesh>
        <mesh position={[0.02, 0.11, 0]}>
          <boxGeometry args={[3.5, 0.1, 2.42]} />
          <meshStandardMaterial color="#fbf8fe" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.05, 0.16, 2.46]} />
          <meshStandardMaterial color="#d9cbed" roughness={0.9} />
        </mesh>

        <group ref={cover} position={[-1.78, 0.19, 0]}>
          <mesh position={[1.78, 0, 0]}>
            <boxGeometry args={[3.56, 0.07, 2.52]} />
            <meshStandardMaterial color="#5e448a" roughness={0.68} />
          </mesh>
          <mesh position={[1.78, 0.05, 0]}>
            <boxGeometry args={[3.2, 0.01, 2.1]} />
            <meshStandardMaterial color="#6c529b" roughness={0.8} />
          </mesh>
        </group>

        <group ref={leftDoor} position={[-1.02, 0.1, 0.28]}>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.09, 2, 1.15]} />
            <meshStandardMaterial color="#5e448a" roughness={0.55} />
          </mesh>
        </group>
        <group ref={rightDoor} position={[1.02, 0.1, 0.28]}>
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.09, 2, 1.15]} />
            <meshStandardMaterial color="#5e448a" roughness={0.55} />
          </mesh>
        </group>
        <group ref={lintel} position={[0, 1.5, 0.24]}>
          <mesh>
            <boxGeometry args={[2.13, 0.1, 1.15]} />
            <meshStandardMaterial color="#5e448a" roughness={0.55} />
          </mesh>
        </group>

        <mesh
          position={[0, 0.13, -0.35]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[1.05, 40]} />
          <meshBasicMaterial color="#8d76b5" transparent opacity={0.12} />
        </mesh>
      </group>

      <primitive object={thread} />
      <mesh ref={threadTip} position={[0, 0, 0]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#5e448a" />
      </mesh>

      <points ref={stars} geometry={starGeometry}>
        <pointsMaterial
          color="#8d76b5"
          size={0.045}
          sizeAttenuation
          transparent
          opacity={0.65}
        />
      </points>

      <MiniK progressRef={progressRef} activeTab={activeTab} />
    </>
  );
}
