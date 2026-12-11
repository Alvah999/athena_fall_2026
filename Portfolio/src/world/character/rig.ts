/**
 * Shared Mini KHUSLEN rig construction.
 *
 * Both the kingdom guide (`MiniKhuslenGlb`) and the bedroom opening
 * (`BedroomAvatar`) mount the same Blender-authored GLB. Each mount owns a
 * SkeletonUtils clone plus its own mixer, so the cached GLTF source is never
 * mutated by a mounted avatar. Nothing here is a scene component; this module
 * only prepares one rig.
 */

import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { VILLAGE } from "@/world/config";

export const MODEL_URL = "/models/mini-khuslen.glb";

export type Rig = {
  scene: THREE.Object3D;
  scale: number;
  offsetY: number;
  /** Hip height above the rig root in world units, after scaling. */
  hipHeight: number;
  mixer: THREE.AnimationMixer;
  idle: THREE.AnimationAction;
  walk: THREE.AnimationAction;
  wave: THREE.AnimationAction;
  lookback: THREE.AnimationAction;
};

export type GltfScene = {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
};

/** Normalized name lookup: glTF loaders sanitize dots/spaces differently. */
export function findBone(
  root: THREE.Object3D,
  name: string,
): THREE.Object3D | null {
  const wanted = name.replace(/[\s._-]/g, "").toLowerCase();
  let found: THREE.Object3D | null = null;
  root.traverse((child) => {
    if (found) return;
    const normalized = child.name.replace(/[\s._-]/g, "").toLowerCase();
    if (normalized === wanted) found = child;
  });
  return found;
}

/**
 * Clone once per GLTF so every mount owns its skeleton and mixer. The cached
 * GLTF source is shared and must never be mutated by a mounted avatar.
 */
export function buildRig(gltf: GltfScene): Rig {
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

  const hips = findBone(scene, "hips");
  const hipHeight = hips ? offsetY + hips.position.y * scale : 0.69 * scale;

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

  return { scene, scale, offsetY, hipHeight, mixer, idle, walk, wave, lookback };
}
