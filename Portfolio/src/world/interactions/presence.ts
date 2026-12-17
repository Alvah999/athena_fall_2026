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

/** Garden: rises through the cottage window, folds before the book closes. */
export function gardenPresence(progress: number): number {
  const rise = smoothstep(0.68, 0.74, progress);
  const fall = 1 - smoothstep(0.88, 0.94, progress);
  return clamp(rise * fall);
}

/** Studio / cottage interior props: present inside the cottage window. */
export function studioPresence(progress: number): number {
  const rise = smoothstep(0.72, 0.8, progress);
  const fall = 1 - smoothstep(0.88, 0.94, progress);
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
