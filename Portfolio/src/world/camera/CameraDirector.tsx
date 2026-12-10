"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { Landmark } from "@/data/landmarks";
import { clamp, damp, mix, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { sampleCamera, type CameraPose } from "@/world/camera/cameraPath";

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
 * Widen and pull the pose back along its own view ray for portrait screens.
 * The authored path stays untouched on desktop (portrait weight 0), and the
 * target keeps the subject composition, so only the field of view grows.
 */
function responsivePose(
  pose: CameraPose,
  pull: number,
  fovAdd: number,
): CameraPose {
  if (pull === 1 && fovAdd === 0) return pose;
  const [tx, ty, tz] = pose.target;
  return {
    position: [
      tx + (pose.position[0] - tx) * pull,
      ty + (pose.position[1] - ty) * pull,
      tz + (pose.position[2] - tz) * pull,
    ],
    target: pose.target,
    fov: pose.fov + fovAdd,
  };
}

/**
 * Portrait adjustment keyed by progress: a pull factor along the view ray and
 * an additive field-of-view widening, authored for a fully portrait frame
 * (weight 1). p=0 and p=1 share one row so the rendered endpoints stay
 * identical on every aspect ratio. The pull eases well back through the
 * opening descent — at the aerial the portrait camera would otherwise sit
 * ~120 units out and be washed out by fog — and collapses around the shop row
 * so it cannot retreat inside the guild hall or café.
 */
const PORTRAIT_KEYS: Array<[number, number, number]> = [
  // p, pull, fovAdd
  [0, 1.62, 28],
  [0.06, 1.62, 30],
  [0.1, 1.55, 32],
  [0.15, 1.32, 38],
  [0.18, 1.14, 48],
  [0.21, 1.24, 40],
  [0.25, 1.3, 32],
  [0.3, 1.42, 26],
  [0.35, 1.55, 20],
  [0.42, 1.25, 20],
  [0.45, 1.06, 20],
  [0.5, 1.06, 20],
  [0.55, 1.1, 20],
  [0.6, 1.38, 22],
  // Garden reveal: the pull must stay near 1.0 so the camera does not back
  // into the MONAD roof; the wider fov carries both garden and studio instead.
  [0.62, 1.1, 30],
  [0.64, 1.0, 40],
  [0.65, 1.05, 40],
  [0.72, 1.2, 40],
  [0.78, 1.35, 32],
  [0.84, 1.5, 20],
  [0.9, 1.45, 20],
  [0.95, 1.55, 24],
  [1, 1.62, 28],
];

function portraitAdjust(p: number): { pull: number; fovAdd: number } {
  if (p <= PORTRAIT_KEYS[0][0]) {
    const [, pull, fovAdd] = PORTRAIT_KEYS[0];
    return { pull, fovAdd };
  }
  for (let i = 0; i < PORTRAIT_KEYS.length - 1; i += 1) {
    const [p0, pull0, fov0] = PORTRAIT_KEYS[i];
    const [p1, pull1, fov1] = PORTRAIT_KEYS[i + 1];
    if (p <= p1) {
      const local = smoothstep(p0, p1, p);
      return {
        pull: pull0 + (pull1 - pull0) * local,
        fovAdd: fov0 + (fov1 - fov0) * local,
      };
    }
  }
  const last = PORTRAIT_KEYS[PORTRAIT_KEYS.length - 1];
  return { pull: last[1], fovAdd: last[2] };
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
    const portrait = clamp((1.02 - aspect) / 0.5, 0, 1);
    const adjustment = portraitAdjust(p);
    const pull = 1 + portrait * (adjustment.pull - 1);
    const fovAdd = portrait * adjustment.fovAdd;
    const view = responsivePose(pose, pull, fovAdd);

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

    // Only let a focus pose move the camera while the village is actually
    // present. The focus card may still open over the book beats, but the
    // camera stays on its pure-p pose there instead of swinging to a
    // retracted landmark and going dark.
    const focusPresence =
      smoothstep(0.2, 0.24, p) * (1 - smoothstep(0.91, 0.95, p));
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
      p > 0.34 &&
      p < 0.9;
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
