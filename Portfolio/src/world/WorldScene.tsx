"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Landmark, LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { ProgressRef } from "@/types/journey";
import {
  BOOK,
  PALETTE,
  QUALITY_SETTINGS,
  type QualityTier,
} from "@/world/config";
import {
  isPoiId,
  focusTargetForPoi,
  getPoi,
} from "@/world/interactions/registry";
import { gardenPresence, studioPresence } from "@/world/interactions/presence";
import { dayPhaseAt, fogLevelAt } from "@/world/timeline";
import { smoothstep } from "@/lib/motion";
import { skyTexture, studyTexture } from "@/world/assets/proceduralTextures";
import Book from "@/world/book/Book";
import Village from "@/world/village/Village";
import MiniKhuslenAvatar from "@/world/character/MiniKhuslenAvatar";
import CameraDirector from "@/world/camera/CameraDirector";
import HobbyGarden from "@/world/hobbies/HobbyGarden";
import Mansion from "@/world/mansion/Mansion";
import MansionPois from "@/world/mansion/MansionPois";
import Terrace from "@/world/mansion/Terrace";
import Campfire from "@/world/ending/Campfire";
import StarField from "@/world/ending/StarField";
import AlpineRange from "@/world/kingdom/AlpineRange";
import Waterfall from "@/world/kingdom/Waterfall";
import FlowerFields from "@/world/kingdom/FlowerFields";
import Wildlife from "@/world/kingdom/Wildlife";
import Bedroom from "@/world/room/Bedroom";
import BedroomAvatar from "@/world/character/BedroomAvatar";
import { AssemblyParticles } from "@/world/effects/MagicParticles";

type Props = {
  progressRef: ProgressRef;
  quality: QualityTier;
  focus: Landmark | null;
  selected?: LandmarkId | null;
  onSelect?: (id: LandmarkId) => void;
  selectedPoi?: HobbyPoiId | null;
  onPoiFocus?: (id: HobbyPoiId) => void;
  parallax?: boolean;
  animateAmbient?: boolean;
};

/**
 * The single world root. One continuous coordinate space holds the desk, the
 * book, the miniature village and the guide; nothing is swapped between beats.
 */
export default function WorldScene({
  progressRef,
  quality,
  focus,
  selected,
  onSelect,
  selectedPoi,
  onPoiFocus,
  parallax = false,
  animateAmbient = true,
}: Props) {
  const settings = QUALITY_SETTINGS[quality];
  const { scene, gl } = useThree();

  const sky = useRef<THREE.Mesh>(null);
  const skyMaterial = useRef<THREE.MeshBasicMaterial>(null);
  /** The authored kingdom. Hidden until the bedroom has fully dissolved: the
   *  Round 2 book and village occupy the same columns as the bedroom and would
   *  otherwise intersect its walls. The particle wash covers the swap. */
  const kingdom = useRef<THREE.Group>(null);
  const study = useRef<THREE.Mesh>(null);
  const studyMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const keyLight = useRef<THREE.DirectionalLight>(null);
  const hemiLight = useRef<THREE.HemisphereLight>(null);
  const ambientLight = useRef<THREE.AmbientLight>(null);
  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  const skyMap = useMemo(() => skyTexture(), []);
  const studyMap = useMemo(() => studyTexture(), []);
  const fog = useMemo(
    () => new THREE.Fog(PALETTE.fog, 120, 260),
    [],
  );
  // Day → dusk → night colour keys. Interpolated into reusable colours so the
  // per-frame update allocates nothing.
  const tint = useMemo(
    () => ({
      bgDay: new THREE.Color("#efe0c8"),
      bgDusk: new THREE.Color("#e2b795"),
      bgNight: new THREE.Color("#1d1830"),
      keyDay: new THREE.Color("#ffe6c0"),
      keyNight: new THREE.Color("#9fb0dd"),
      bg: new THREE.Color("#efe0c8"),
      key: new THREE.Color("#ffe6c0"),
    }),
    [],
  );
  // A selected POI only exists inside its set-piece's presence window, so the
  // camera is told which presence curve to respect. Opening a garden object
  // from the Places menu at p=.35 leaves the camera on the path instead of
  // swinging to a set-piece that has not grown yet (a dark silhouette).
  const poiPresence = useMemo(() => {
    if (!selectedPoi) return null;
    const poi = getPoi(selectedPoi);
    if (!poi) return null;
    return poi.kind === "studio" ? studioPresence : gardenPresence;
  }, [selectedPoi]);

  useEffect(() => {
    lightTarget.position.set(-11, 0, 0);
    lightTarget.updateMatrixWorld();
  }, [lightTarget]);

  useEffect(() => {
    scene.fog = fog;
    scene.background = new THREE.Color("#efe0c8");
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = settings.shadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [fog, gl, scene, settings.shadows]);

  useFrame(() => {
    const p = progressRef.current;
    // Kingdom is hidden in the bedroom endpoints and during the final fold.
    const kingdomLevel = fogLevelAt(p);
    if (kingdom.current) kingdom.current.visible = kingdomLevel > 0.004;
    const level = kingdomLevel;
    // Fog stays beyond the village footprint and only closes in to the far
    // hills. Endpoints (level 0) keep 120 / 260 so opening and closing match.
    fog.near = 120 - level * 55;
    fog.far = 260 - level * 35;

    // Morning → dusk → night, then soft return to morning as the book closes.
    const dayPhase = dayPhaseAt(p);
    const night =
      smoothstep(0.86, 0.93, p) * (1 - smoothstep(0.95, 0.995, p));

    tint.bg.copy(tint.bgDay).lerp(tint.bgDusk, dayPhase * 0.55);
    tint.bg.lerp(tint.bgNight, night);
    tint.key.copy(tint.keyDay).lerp(tint.keyNight, night);
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(tint.bg);
    }
    fog.color.copy(tint.bg);
    if (keyLight.current) {
      keyLight.current.color.copy(tint.key);
      keyLight.current.intensity = 2.05 - dayPhase * 0.25 - night * 1.4;
    }
    if (hemiLight.current) hemiLight.current.intensity = 0.62 - night * 0.3;
    if (ambientLight.current) {
      ambientLight.current.intensity = 0.22 - night * 0.07;
    }

    // Painted dome arrives with the kingdom and dissolves for stars / close.
    const skyLevel = level * (1 - night);
    const material = skyMaterial.current;
    if (material) {
      material.opacity = skyLevel;
      material.depthWrite = false;
    }
    if (sky.current) sky.current.visible = skyLevel > 0.003;

    // Soft-focus study sphere tracks the bedroom endpoints only. Fade it out
    // before the kingdom reveal aerial (p≈.15) so the dome does not read as a
    // white slab behind the village.
    const studyOpen = 1 - smoothstep(0.09, 0.145, p);
    const studyClose = smoothstep(0.96, 0.995, p);
    const studyAmount = Math.max(studyOpen, studyClose);
    const studyMat = studyMaterial.current;
    if (studyMat) {
      studyMat.opacity = studyAmount;
      studyMat.depthWrite = false;
    }
    if (study.current) study.current.visible = studyAmount > 0.003;
  });

  return (
    <>
      {/* Warm afternoon key light; one shadow-casting directional light. */}
      <primitive object={lightTarget} />
      <directionalLight
        ref={keyLight}
        position={[-34, 32, 22]}
        target={lightTarget}
        color="#ffe6c0"
        intensity={2.05}
        castShadow={settings.shadows}
        shadow-mapSize-width={settings.shadowMap}
        shadow-mapSize-height={settings.shadowMap}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={30}
        shadow-camera-bottom={-28}
        shadow-camera-near={1}
        shadow-camera-far={95}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />
      <hemisphereLight
        ref={hemiLight}
        args={["#dfe7f4", "#c8ad8a", 0.62]}
      />
      <ambientLight ref={ambientLight} intensity={0.22} color="#fff3e2" />

      {/* Soft-focus study interior, cross-fading to the sky as the camera
          descends into the miniature world. */}
      <mesh ref={study} position={[0, 0, 0]}>
        <sphereGeometry args={[145, 40, 24]} />
        <meshBasicMaterial
          ref={studyMaterial}
          map={studyMap ?? undefined}
          color="#ffffff"
          side={THREE.BackSide}
          transparent
          opacity={1}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Painted sky dome, hidden while the study is visible. */}
      <mesh ref={sky} visible={false} position={[0, 0, 0]}>
        <sphereGeometry args={[150, 40, 24]} />
        <meshBasicMaterial
          ref={skyMaterial}
          map={skyMap ?? undefined}
          color="#ffffff"
          side={THREE.BackSide}
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <CameraDirector
        progressRef={progressRef}
        focus={focus}
        poiFocus={selectedPoi ? focusTargetForPoi(selectedPoi) : null}
        poiPresence={poiPresence}
        parallax={parallax}
      />
      {/* Opening cinematic: real 3D bedroom at human scale (1 unit = 1 m). */}
      <Bedroom
        progressRef={progressRef}
        animateAmbient={animateAmbient}
      />
      <BedroomAvatar
        progressRef={progressRef}
        animateAmbient={animateAmbient}
      />
      <AssemblyParticles
        progressRef={progressRef}
        animateAmbient={animateAmbient}
      />
      <group ref={kingdom} visible={false}>
        <Book progressRef={progressRef} />
        <Village
          progressRef={progressRef}
          quality={quality}
          selected={selected}
          onSelect={onSelect}
        />
        {/* The kingdom set-pieces are authored in village-local space, so they
            share the village group's page-height offset rather than getting a
            scene of their own. Presence is pure progress. */}
        <group position={[0, BOOK.villageY, 0]}>
          <AlpineRange progressRef={progressRef} quality={quality} />
          <Waterfall progressRef={progressRef} />
          <FlowerFields progressRef={progressRef} quality={quality} />
          <Wildlife
            progressRef={progressRef}
            quality={quality}
            animateAmbient={animateAmbient}
          />
          <HobbyGarden
            progressRef={progressRef}
            quality={quality}
            focused={selectedPoi}
            onFocus={(id) => {
              if (isPoiId(id)) onPoiFocus?.(id);
            }}
          />
          <Mansion progressRef={progressRef} quality={quality} />
          <MansionPois
            progressRef={progressRef}
            focused={selectedPoi}
            onFocus={(id) => {
              if (isPoiId(id)) onPoiFocus?.(id);
            }}
          />
          <Terrace progressRef={progressRef} />
          <Campfire
            progressRef={progressRef}
            animateAmbient={animateAmbient}
          />
          <StarField progressRef={progressRef} />
        </group>
        <MiniKhuslenAvatar
          progressRef={progressRef}
          focus={focus}
          animateAmbient={animateAmbient}
        />
      </group>
    </>
  );
}
