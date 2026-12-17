"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { Landmark } from "@/data/landmarks";
import { clamp, damp, mix, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { sampleCamera } from "@/world/camera/cameraPath";
import {
  portraitWeight,
  responsivePose,
  viewPose,
} from "@/world/camera/portrait";

/** A world-space focus pose supplied by the interaction layer (e.g. a POI). */
export type FocusTarget = {
  position: [number, number, number];
  target: [number, number, number];
};

type Props = {
  progressRef: ProgressRef;
  focus: Landmark | null;
  /**
   * Optional POI focus pose, already in world space (villageY included).
   * Mutually exclusive with `focus`; when present it blends exactly like a
   * landmark focus, without touching scroll progress.
   */
  poiFocus?: FocusTarget | null;
  /**
   * Presence curve of the set-piece that owns the selected POI (0..1 at the
   * current progress). The camera only turns toward the POI while its
   * set-piece exists; the focus card itself is unaffected.
   */
  poiPresence?: ((p: number) => number) | null;
  /** Pointer parallax; off for reduced motion, capture and fallback modes. */
  parallax?: boolean;
};

function mixVec(
  out: THREE.Vector3,
  a: [number, number, number],
  b: [number, number, number],
  amount: number,
): void {
  out.set(
    mix(a[0], b[0], amount),
    mix(a[1], b[1], amount),
    mix(a[2], b[2], amount),
  );
}

/**
 * Applies the authored camera pose. Structural motion is a pure read of
 * progress; the only damping here is for focus transitions and restrained
 * pointer parallax. Progress itself is damped exactly once, in the
 * experience layer.
 */
export default function CameraDirector({
  progressRef,
  focus,
  poiFocus = null,
  poiPresence = null,
  parallax = false,
}: Props) {
  const { camera, pointer, size } = useThree();
  const position = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const focusBlend = useRef(0);
  // Last active focus pose, retained while the blend unwinds. Holds the
  // landmark or POI pose (mutually exclusive in the experience).
  const activeFocus = useRef<FocusTarget | null>(null);
  const previousFocus = useRef<Landmark | null>(null);
  const previousPoi = useRef<FocusTarget | null>(null);
  const pointerX = useRef(0);
  const pointerY = useRef(0);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const p = progressRef.current;
    const pose = sampleCamera(p);

    // Portrait screens: a pull back along the view ray plus a wider field of
    // view, both authored per progress so the descent and the tour are
    // composed rather than uniformly extrapolated. Desktop is untouched.
    const aspect = size.width / Math.max(1, size.height);
    const portrait = portraitWeight(aspect);
    const view = viewPose(pose, p, aspect);

    // Focus: landmark focus and POI focus share one blend and one remembered
    // pose. Keep the last pose while the blend unwinds, otherwise clearing the
    // prop would snap straight back to the path pose. If both are ever set in
    // the same frame, the landmark pose wins; the experience only ever opens
    // one at a time, so switching normally passes through an unwound frame.
    const poi = poiFocus;
    const landmarkChanged = focus !== null && focus !== previousFocus.current;
    const poiChanged = poi !== null && poi !== previousPoi.current;
    if (poiChanged) activeFocus.current = poi;
    if (landmarkChanged) activeFocus.current = focus.focus;
    if (!landmarkChanged && !poiChanged) {
      if (focus && !poi) activeFocus.current = focus.focus;
      else if (poi && !focus) activeFocus.current = poi;
      // Both or neither: retain the remembered pose so the blend can unwind.
    }
    previousFocus.current = focus;
    previousPoi.current = poi;

    // Only let a focus pose move the camera during the project tour, while
    // the village is actually present. The focus card may still open over the
    // bedroom or cottage beats, but the camera stays on its pure-p pose there
    // instead of swinging to a retracted landmark and going dark.
    const focusPresence =
      smoothstep(0.22, 0.26, p) * (1 - smoothstep(0.58, 0.62, p));
    // A POI additionally only exists while its set-piece has grown: selecting
    // the daybed at p=.35 or from the menu at p=0 must not swing the camera to
    // an object that is not in the scene yet. The card still opens.
    const poiAvailability = poi && poiPresence ? clamp(poiPresence(p)) : 1;
    const focusTarget = clamp(focusPresence * poiAvailability);
    focusBlend.current = damp(
      focusBlend.current,
      focusTarget > 0.001 ? focusTarget : 0,
      5,
      delta,
    );
    if (focusBlend.current < 0.0005) focusBlend.current = 0;

    const activePose = activeFocus.current;
    const focusPose = activePose
      ? responsivePose(
          {
            position: activePose.position,
            target: activePose.target,
            fov: pose.fov,
          },
          1 + portrait * 0.65,
          portrait * 14,
        )
      : null;

    if (focusPose && focusBlend.current > 0) {
      mixVec(position.current, view.position, focusPose.position, focusBlend.current);
      mixVec(target.current, view.target, focusPose.target, focusBlend.current);
    } else {
      mixVec(position.current, view.position, view.position, 0);
      mixVec(target.current, view.target, view.target, 0);
    }

    const nearEndpoint = p <= 0.0005 || p >= 0.9995;
    const parallaxAllowed =
      parallax &&
      !focus &&
      !poi &&
      focusBlend.current === 0 &&
      !nearEndpoint &&
      p > 0.28 &&
      p < 0.58;
    const wantedX = parallaxAllowed ? pointer.x : 0;
    const wantedY = parallaxAllowed ? pointer.y : 0;
    pointerX.current = damp(pointerX.current, wantedX, 4, delta);
    pointerY.current = damp(pointerY.current, wantedY, 4, delta);
    if (Math.abs(pointerX.current) < 0.0002) pointerX.current = 0;
    if (Math.abs(pointerY.current) < 0.0002) pointerY.current = 0;
    // A small, damped drift only. Zero at endpoints and whenever a landmark
    // is focused (or unwinding), and never active in capture mode.
    position.current.x += pointerX.current * 0.55;
    position.current.y += pointerY.current * 0.22;
    target.current.x += pointerX.current * 0.25;

    camera.position.copy(position.current);
    camera.lookAt(target.current);

    const wantedFov = focusPose
      ? mix(view.fov, focusPose.fov, focusBlend.current)
      : view.fov;
    const perspective = camera as THREE.PerspectiveCamera;
    if (Math.abs(perspective.fov - wantedFov) > 0.01) {
      perspective.fov = wantedFov;
      perspective.updateProjectionMatrix();
    }
  });

  return null;
}
