"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import WorldScene from "@/world/WorldScene";
import type { Landmark, LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { ActiveDialogue, ProgressRef } from "@/types/journey";
import { CAMERA, QUALITY_SETTINGS, type QualityTier } from "@/world/config";

/**
 * Read-only renderer telemetry for performance evidence. It never changes the
 * scene: once a second it copies `gl.info` and a rolling frame count to
 * `window.__journeyStats` for the QA probe.
 */
function RendererDiagnostics() {
  const gl = useThree((state) => state.gl);
  const windowStart = useRef(0);
  const frames = useRef(0);

  useFrame(() => {
    const now = performance.now();
    if (windowStart.current === 0) windowStart.current = now;
    frames.current += 1;
    const elapsed = now - windowStart.current;
    if (elapsed < 1000) return;
    const info = gl.info;
    window.__journeyStats = {
      fps: Math.round((frames.current * 1000) / elapsed),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      updatedAt: new Date().toISOString(),
    };
    frames.current = 0;
    windowStart.current = now;
  });

  return null;
}

type Props = {
  progressRef: ProgressRef;
  quality: QualityTier;
  focus: Landmark | null;
  selected?: LandmarkId | null;
  onSelect?: (id: LandmarkId) => void;
  selectedPoi?: HobbyPoiId | null;
  onPoiFocus?: (id: HobbyPoiId) => void;
  capture?: boolean;
  dialogue?: ActiveDialogue | null;
  onDialogueReply?: (replyId: string) => void;
  hideDialogueReplies?: boolean;
};

/**
 * One persistent, fullscreen WebGL canvas. It is never unmounted between
 * chapters: scroll progress is the only input the world needs.
 */
export default function SketchbookCanvas({
  progressRef,
  quality,
  focus,
  selected,
  onSelect,
  selectedPoi,
  onPoiFocus,
  capture = false,
  dialogue = null,
  onDialogueReply,
  hideDialogueReplies = false,
}: Props) {
  const settings = QUALITY_SETTINGS[quality];

  return (
    <div className="scene-canvas" data-testid="scene-canvas">
      <Canvas
        dpr={capture ? 1 : [1, settings.dpr]}
        shadows={settings.shadows}
        camera={{
          position: [27, 22, 40],
          fov: CAMERA.fov,
          near: CAMERA.near,
          far: CAMERA.far,
        }}
        gl={{
          antialias: quality !== "low",
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
        }}
      >
        <RendererDiagnostics />
        <WorldScene
          progressRef={progressRef}
          quality={quality}
          focus={focus}
          selected={selected}
          onSelect={onSelect}
          selectedPoi={selectedPoi}
          onPoiFocus={onPoiFocus}
          parallax={!capture && quality !== "low"}
          animateAmbient={!capture && quality !== "low"}
          dialogue={dialogue}
          onDialogueReply={onDialogueReply}
          // Replies live in the HUD for reliable touch/keyboard; the world
          // bubble is voice-only so it never steals the centre of the frame.
          hideDialogueReplies={true}
        />
      </Canvas>
    </div>
  );
}
