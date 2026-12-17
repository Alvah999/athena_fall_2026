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
import { clamp, damp, smoothstep } from "@/lib/motion";
import { BOOK } from "@/world/config";
import { characterPresenceAt } from "@/world/timeline";
import {
  PATH_LENGTH,
  characterT,
  sampleCharacter,
} from "@/world/character/characterPath";
import { MODEL_URL, buildRig } from "@/world/character/rig";
import {
  MiniKhuslenProcedural,
  captureWalk,
  storyWaveAt,
  type MiniKhuslenProps,
} from "@/world/character/MiniKhuslen";

/** Walk clip was authored against this stride; shared with the procedural bob. */
const STRIDE = 0.42;
/** Raised-arm frame of the wave clip (seconds), used for still captures. */
const WAVE_STILL_TIME = 0.78;
/** Hold frame of the additive look-back clip (seconds), inside its plateau. */
const LOOKBACK_STILL_TIME = 0.75;

/**
 * Over-the-shoulder glance at the visitor during emergence. Deliberately a pure
 * function of progress (no clock), so endpoint parity at p=0/p=1 is untouched
 * and the guided walk (zero at p=.18 and p=.5) is unaffected.
 */
function lookBackAt(p: number): number {
  return smoothstep(0.155, 0.2, p) * (1 - smoothstep(0.3, 0.4, p));
}

function positiveMod(value: number, span: number): number {
  if (!(span > 0)) return 0;
  const wrapped = value % span;
  return wrapped < 0 ? wrapped + span : wrapped;
}

function GlbModel({
  progressRef,
  focus,
  animateAmbient = true,
  dialogue = null,
}: MiniKhuslenProps) {
  const gltf = useGLTF(MODEL_URL);
  const rig = useMemo(() => buildRig(gltf), [gltf]);
  const root = useRef<THREE.Group>(null);
  const walkWeight = useRef(0);
  const lastDistance = useRef(characterT(progressRef.current) * PATH_LENGTH);
  const dialogueRef = useRef(dialogue);
  dialogueRef.current = dialogue;

  // No unmount cleanup: React StrictMode runs effect cleanups right after mount
  // in dev, and `stopAllAction`/`uncacheRoot` would permanently freeze the
  // skeleton at its rest pose. Each mount owns a SkeletonUtils clone, and its
  // geometry/materials are shared with the drei cache, so there is nothing to
  // dispose here without also invalidating future mounts.

  useFrame((_, delta) => {
    const p = progressRef.current;
    const presence = characterPresenceAt(p);
    const sample = sampleCharacter(p);
    const distance = characterT(p) * PATH_LENGTH;

    if (root.current) {
      root.current.visible = presence > 0.012;
      root.current.scale.setScalar(Math.max(presence, 0.0001));
      root.current.position.set(
        sample.x,
        BOOK.villageY - (1 - presence) * 0.9,
        sample.z,
      );
      root.current.rotation.y = sample.heading;
    }

    const gesture = dialogueRef.current?.gesture ?? "none";
    const wave = Math.max(
      storyWaveAt(p, Boolean(focus)),
      gesture === "wave" ? 0.95 : 0,
    );
    const lookBack = Math.max(
      lookBackAt(p),
      gesture === "lookback" ? 0.9 : gesture === "tap" ? 0.4 : 0,
    );

    let walk: number;
    if (animateAmbient) {
      const speed =
        Math.abs(distance - lastDistance.current) / Math.max(delta, 1e-4);
      lastDistance.current = distance;
      // Foot-tap idle: suppress walk so the idle clip reads, glance stays on.
      const walkCap = gesture === "tap" ? 0.15 : 1;
      walkWeight.current = damp(
        walkWeight.current,
        clamp(speed / 2.2) * walkCap,
        7,
        delta,
      );
      walk = walkWeight.current;
      rig.idle.setEffectiveWeight((1 - walk) * (1 - wave));
      rig.walk.setEffectiveWeight(walk * (1 - wave));
      rig.wave.setEffectiveWeight(wave);
      rig.lookback.time = Math.min(
        LOOKBACK_STILL_TIME,
        rig.lookback.getClip().duration,
      );
      rig.lookback.setEffectiveWeight(lookBack);
      rig.mixer.update(delta);
      return;
    }

    // Capture mode: freeze every clip at a deterministic frame so repeated
    // screenshots are identical and do not depend on network/timing.
    lastDistance.current = distance;
    walk = captureWalk(p);
    rig.idle.time = rig.idle.getClip().duration * 0.3;
    rig.walk.time = positiveMod(
      (distance / STRIDE) * Math.PI,
      rig.walk.getClip().duration,
    );
    rig.wave.time = Math.min(
      WAVE_STILL_TIME,
      rig.wave.getClip().duration,
    );
    rig.idle.setEffectiveWeight((1 - walk) * (1 - wave));
    rig.walk.setEffectiveWeight(walk * (1 - wave));
    rig.wave.setEffectiveWeight(wave);
    rig.lookback.time = Math.min(
      LOOKBACK_STILL_TIME,
      rig.lookback.getClip().duration,
    );
    rig.lookback.setEffectiveWeight(lookBack);
    rig.mixer.update(0);
  });

  return (
    <group
      ref={root}
      position={[0, BOOK.villageY, 0]}
      scale={0.0001}
      visible={false}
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
 * Blender-authored Mini KHUSLEN. The procedural stand-in is kept as a load
 * failure fallback so a missing/corrupt GLB never blanks the world.
 */
export default function MiniKhuslenGlb(props: MiniKhuslenProps) {
  return (
    <GlbErrorBoundary fallback={<MiniKhuslenProcedural {...props} />}>
      <Suspense fallback={null}>
        <GlbModel {...props} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
