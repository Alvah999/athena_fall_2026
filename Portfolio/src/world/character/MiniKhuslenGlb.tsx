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
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { clamp, damp, smoothstep } from "@/lib/motion";
import { BOOK, VILLAGE } from "@/world/config";
import { characterPresenceAt } from "@/world/timeline";
import {
  PATH_LENGTH,
  characterT,
  sampleCharacter,
} from "@/world/character/characterPath";
import {
  MiniKhuslenProcedural,
  captureWalk,
  storyWaveAt,
  type MiniKhuslenProps,
} from "@/world/character/MiniKhuslen";

const MODEL_URL = "/models/mini-khuslen.glb";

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

type Rig = {
  scene: THREE.Object3D;
  scale: number;
  offsetY: number;
  mixer: THREE.AnimationMixer;
  idle: THREE.AnimationAction;
  walk: THREE.AnimationAction;
  wave: THREE.AnimationAction;
  lookback: THREE.AnimationAction;
};

type GltfScene = {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
};

/**
 * Clone once per GLTF so every mount owns its skeleton and mixer. The cached
 * GLTF source is shared and must never be mutated by a mounted avatar.
 */
function buildRig(gltf: GltfScene): Rig {
  const scene = cloneSkeleton(gltf.scene);
  scene.updateMatrixWorld(true);

  const bounds = new THREE.Box3();
  scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = false;
    if (child instanceof THREE.SkinnedMesh) {
      // Animated limbs can leave the bind-pose bounds; culling stays off.
      child.frustumCulled = false;
    }
    if (!child.geometry) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    const local = child.geometry.boundingBox;
    if (local) bounds.union(local.clone().applyMatrix4(child.matrixWorld));
  });

  const height = bounds.isEmpty() ? 0 : bounds.max.y - bounds.min.y;
  const scale = height > 0.01 ? VILLAGE.characterHeight / height : 1;
  const offsetY = bounds.isEmpty() ? 0 : -bounds.min.y * scale;

  const mixer = new THREE.AnimationMixer(scene);
  const clips = gltf.animations ?? [];
  const byName = (name: string) =>
    clips.find((clip) => clip.name.toLowerCase() === name);
  const idleClip = byName("idle") ?? clips[0];
  const walkClip = byName("walk") ?? clips[1] ?? clips[0];
  const waveClip = byName("wave") ?? clips[2] ?? clips[0];
  const lookbackClip = byName("lookback");
  if (
    lookbackClip &&
    lookbackClip.blendMode !== THREE.AdditiveAnimationBlendMode
  ) {
    // Authored with a neutral first key, so every frame is a delta from the
    // rest of the body. Additive lets the glance layer over idle/walk without
    // competing with their weights. The GLTF cache is shared across mounts, so
    // the blendMode check keeps a remount from converting the clip twice.
    THREE.AnimationUtils.makeClipAdditive(lookbackClip);
  }

  const prepare = (clip: THREE.AnimationClip | undefined) => {
    if (!clip) {
      // Missing clips would leave the bind pose (arms out); let the caller
      // fall back instead of showing a T-pose.
      throw new Error("MiniKhuslen GLB is missing an animation clip");
    }
    const action = mixer.clipAction(clip);
    action.enabled = true;
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.setEffectiveWeight(0);
    action.play();
    return action;
  };

  const idle = prepare(idleClip);
  const walk = prepare(walkClip);
  const wave = prepare(waveClip);
  const lookback = prepare(lookbackClip);
  // play() calls reset(), which clears `paused`; pause AFTER play so the clip
  // holds its authored plateau while the weight follows progress only.
  lookback.paused = true;

  return { scene, scale, offsetY, mixer, idle, walk, wave, lookback };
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
