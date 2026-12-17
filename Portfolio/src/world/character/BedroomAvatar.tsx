"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { clamp, smoothstep } from "@/lib/motion";
import type { ProgressRef } from "@/types/journey";
import { bedroomAvatarAt, jumpAt } from "@/world/timeline";
import { MODEL_URL, buildRig, findBone } from "@/world/character/rig";
import { ROOM } from "@/world/room/roomConfig";

/**
 * The bedroom mount of the exact Blender avatar. She sits on the edge of the
 * lavender book with her legs hanging over the desk, waves to the visitor, then
 * leaps as the cover opens and dives into the page.
 *
 * This is a second independent `buildRig` mount (its own SkeletonUtils clone
 * and mixer), so it shares geometry/materials with the kingdom avatar but no
 * bone or animation state. The seated pose is authored here, after
 * `mixer.update`, as additive-free bone overrides — the GLB has no `sit` clip.
 *
 * Visibility is driven by `bedroomAvatarAt(p)` and a root-scale taper rather
 * than material opacity, because the GLB materials are shared with the kingdom
 * mount and must never be faded globally.
 */

/** Seated pose: thighs swing forward over the desk edge, shins hang down. */
const SEAT_THIGH = -1.5;
const SEAT_SHIN = 1.5;
/** Yaw toward the opening two-shot (model forward is +Z). */
const SEAT_YAW = 0.5;
/** Raised-arm frame of the wave clip, reused for still captures. */
const WAVE_STILL_TIME = 0.78;
/** The book has finished opening; she stops rising and starts to plunge. */
const DIVE_START = 0.132;
const DIVE_END = 0.172;

/** She waves hello during the close two-shot, then lowers her arm. */
function waveAt(p: number): number {
  return smoothstep(0.028, 0.05, p) * (1 - smoothstep(0.082, 0.104, p));
}

type Bone = THREE.Object3D | null;

function GlbModel({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  const gltf = useGLTF(MODEL_URL);
  const rig = useMemo(() => buildRig(gltf), [gltf]);
  const root = useRef<THREE.Group>(null);

  const bones = useMemo(() => {
    const find = (name: string): Bone => findBone(rig.scene, name);
    return {
      thighL: find("thigh.L"),
      thighR: find("thigh.R"),
      shinL: find("shin.L"),
      shinR: find("shin.R"),
    };
  }, [rig]);

  useFrame((state, delta) => {
    const p = progressRef.current;
    const presence = bedroomAvatarAt(p);
    const jump = jumpAt(p);
    // Dive into the page on the way in; undo on fold-close so she sits again.
    const dive =
      smoothstep(DIVE_START, DIVE_END, p) *
      (1 - smoothstep(0.95, 0.995, p));
    const wave = waveAt(p);

    // Clip weights first, then pose overrides: the mixer writes bone rotations
    // every update, so anything set before it would be overwritten.
    rig.idle.setEffectiveWeight(1 - wave);
    rig.walk.setEffectiveWeight(0);
    rig.lookback.setEffectiveWeight(0);
    rig.wave.setEffectiveWeight(wave);

    if (animateAmbient) {
      rig.mixer.update(delta);
    } else {
      rig.idle.time = rig.idle.getClip().duration * 0.3;
      rig.wave.time = Math.min(WAVE_STILL_TIME, rig.wave.getClip().duration);
      rig.mixer.update(0);
    }

    // Seated legs swing while she waits, tuck up during the leap, then
    // straighten as she falls into the page. Deterministic in capture mode.
    const swing = animateAmbient
      ? Math.sin(state.clock.elapsedTime * 2.4) * 0.14 * (1 - dive)
      : 0.084 * (1 - dive);
    const thigh = THREE.MathUtils.lerp(
      SEAT_THIGH - 0.2 * jump - swing,
      -0.35,
      dive,
    );
    const shin = THREE.MathUtils.lerp(
      SEAT_SHIN + 0.3 * jump + swing * 0.5,
      0.2,
      dive,
    );
    if (bones.thighL) bones.thighL.rotation.x = thigh;
    if (bones.thighR) bones.thighR.rotation.x = thigh;
    if (bones.shinL) bones.shinL.rotation.x = shin;
    if (bones.shinR) bones.shinR.rotation.x = shin;

    if (!root.current) return;
    root.current.visible = presence > 0.012;
    // Taper over the last quarter of her presence window so she shrinks into
    // the particles instead of popping off under the desk.
    const taper = clamp(presence / 0.25);
    root.current.scale.setScalar(
      Math.max(0.0001, (1 - dive * 0.3) * taper),
    );
    root.current.position.set(
      ROOM.seatX + (0 - ROOM.seatX) * dive * 0.6,
      ROOM.seatHipY - rig.hipHeight + jump * 0.62 - dive * 1.7,
      ROOM.seatZ - dive * 0.45,
    );
    root.current.rotation.y = SEAT_YAW;
  });

  return (
    <group
      ref={root}
      position={[ROOM.seatX, ROOM.seatHipY - rig.hipHeight, ROOM.seatZ]}
      rotation={[0, SEAT_YAW, 0]}
    >
      <group
        position={[0, rig.offsetY, 0]}
        scale={[rig.scale, rig.scale, rig.scale]}
      >
        <primitive object={rig.scene} />
      </group>
    </group>
  );
}

type BoundaryProps = { children: ReactNode; fallback: ReactNode };

class GlbErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * No procedural substitute here: Round 3 locks the exact avatar, so a failed
 * load hides only this mount (the room, book and particles still play).
 */
export default function BedroomAvatar({
  progressRef,
  animateAmbient = true,
}: {
  progressRef: ProgressRef;
  animateAmbient?: boolean;
}) {
  return (
    <GlbErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <GlbModel
          progressRef={progressRef}
          animateAmbient={animateAmbient}
        />
      </Suspense>
    </GlbErrorBoundary>
  );
}
