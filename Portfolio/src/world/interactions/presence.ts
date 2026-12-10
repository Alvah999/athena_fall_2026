/**
 * Pure presence curves and the shared fold-down hook for the two content
 * set-pieces. Structural visibility is a function of scroll progress only;
 * there is no clock-driven geometry and no scene swap.
 */

import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import type * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";

/** Garden: grown by p=.65, folded away as the closing shot begins. */
export function gardenPresence(progress: number): number {
  const rise = smoothstep(0.565, 0.65, progress);
  const fall = 1 - smoothstep(0.895, 0.94, progress);
  return clamp(rise * fall);
}

/** Studio: fully present by p=.78, folded away with the garden. */
export function studioPresence(progress: number): number {
  const rise = smoothstep(0.69, 0.775, progress);
  const fall = 1 - smoothstep(0.9, 0.945, progress);
  return clamp(rise * fall);
}

/**
 * Folds the group vertically exactly like the village buildings: the model
 * grows out of the page and collapses back into it. Nothing is mounted or
 * unmounted, keeping the one-coordinate-space contract intact.
 */
export function useProgressPresence(
  group: RefObject<THREE.Group | null>,
  progressRef: ProgressRef,
  presence: (progress: number) => number,
): void {
  useFrame(() => {
    const value = presence(progressRef.current);
    const node = group.current;
    if (!node) return;
    node.visible = value > 0.004;
    node.scale.y = Math.max(0.0001, value);
  });
}
