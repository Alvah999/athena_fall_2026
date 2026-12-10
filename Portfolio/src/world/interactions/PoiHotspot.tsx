"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useState } from "react";
import * as THREE from "three";
import { getPoi, type PoiVec3 } from "@/world/interactions/registry";
import type { HobbyPoiId } from "@/data/hobbies";

type Props = {
  id: HobbyPoiId;
  /** Village-local centre of the interactive volume. */
  position: PoiVec3;
  /** Hit-volume dimensions; keep generous enough for touch and keyboard focus. */
  size: PoiVec3;
  /** Radius of the ground halo, in metres. */
  ringRadius?: number;
  /** Village-local y of the floor beneath the object. */
  ringY?: number;
  focused?: string | null;
  onFocus?: (id: string) => void;
};

/**
 * Invisible (but raycastable) interaction volume plus a warm focus halo.
 * Accessible names live in the registry/data layer; 3D hit targets mirror the
 * same ids so pointer and DOM navigation point at the same content.
 */
export default function PoiHotspot({
  id,
  position,
  size,
  ringRadius = 0.7,
  ringY = 0.035,
  focused,
  onFocus,
}: Props) {
  const poi = getPoi(id);
  const [hovered, setHovered] = useState(false);

  const handleOver = useCallback((event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    if (typeof document !== "undefined") {
      document.body.style.cursor = "pointer";
    }
  }, []);

  const handleOut = useCallback(() => {
    setHovered(false);
    if (typeof document !== "undefined") {
      document.body.style.cursor = "";
    }
  }, []);

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onFocus?.(id);
    },
    [id, onFocus],
  );

  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") {
        document.body.style.cursor = "";
      }
    };
  }, []);

  const active = hovered || focused === id;
  const haloY = ringY - position[1];

  return (
    <group
      position={position}
      name={poi?.label ?? id}
      userData={{
        poiId: id,
        poiKind: poi?.kind,
        label: poi?.label,
        description: poi?.description,
        accessibleLabel: poi?.accessibleLabel,
      }}
    >
      <mesh
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial
          transparent
          opacity={0}
          depthWrite={false}
          colorWrite={false}
        />
      </mesh>

      {active ? (
        <group position={[0, haloY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ringRadius * 0.8, ringRadius, 40]} />
            <meshBasicMaterial
              color="#ffd89a"
              transparent
              opacity={0.7}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
            <circleGeometry args={[ringRadius * 0.8, 32]} />
            <meshBasicMaterial
              color="#ffc978"
              transparent
              opacity={0.1}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, size[1] * 0.5 + 0.18, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshBasicMaterial color="#ffe4b0" toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}
