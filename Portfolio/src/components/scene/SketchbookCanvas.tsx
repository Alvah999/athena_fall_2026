"use client";

import { Canvas } from "@react-three/fiber";
import JourneyScene from "@/components/scene/JourneyScene";
import type { MementosTab } from "@/lib/mementos";
import type { ProgressRef } from "@/types/journey";

type Props = {
  progressRef: ProgressRef;
  activeTab: MementosTab;
};

export default function SketchbookCanvas({
  progressRef,
  activeTab,
}: Props) {
  return (
    <div className="scene-canvas" data-testid="scene-canvas">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.3, 6.5], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.setClearAlpha(0);
        }}
      >
        <JourneyScene progressRef={progressRef} activeTab={activeTab} />
      </Canvas>
    </div>
  );
}
