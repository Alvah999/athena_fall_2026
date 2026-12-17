"use client";

import dynamic from "next/dynamic";
import {
  Component,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import SceneFallback from "@/components/journey/SceneFallback";
import { supportsWebGL } from "@/lib/webgl";
import type { Landmark, LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { ActiveDialogue, ProgressRef } from "@/types/journey";
import type { QualityTier } from "@/world/config";

const SketchbookCanvas = dynamic(
  () => import("@/components/scene/SketchbookCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="scene-skeleton" data-testid="scene-loading">
        <div>
          <span />
          <p className="hand">Sharpening pencils…</p>
        </div>
      </div>
    ),
  },
);

type BoundaryProps = { children: ReactNode; fallback: ReactNode };

class SceneErrorBoundary extends Component<
  BoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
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
  disabled?: boolean;
  dialogue?: ActiveDialogue | null;
  onDialogueReply?: (replyId: string) => void;
  hideDialogueReplies?: boolean;
};

type SceneStatus = "checking" | "ready" | "unsupported";

export default function SceneMount({
  progressRef,
  quality,
  focus,
  selected,
  onSelect,
  selectedPoi,
  onPoiFocus,
  capture = false,
  disabled = false,
  dialogue = null,
  onDialogueReply,
  hideDialogueReplies = false,
}: Props) {
  const [status, setStatus] = useState<SceneStatus>("checking");

  useEffect(() => {
    setStatus(supportsWebGL() ? "ready" : "unsupported");
  }, []);

  if (disabled) return <SceneFallback reason="reduced" />;
  if (status === "checking") {
    return (
      <div className="scene-skeleton" data-testid="scene-loading">
        <div>
          <span />
          <p className="hand">Opening the sketchbook…</p>
        </div>
      </div>
    );
  }
  if (status === "unsupported") return <SceneFallback reason="webgl" />;

  return (
    <SceneErrorBoundary fallback={<SceneFallback reason="error" />}>
      <SketchbookCanvas
        progressRef={progressRef}
        quality={quality}
        focus={focus}
        selected={selected}
        onSelect={onSelect}
        selectedPoi={selectedPoi}
        onPoiFocus={onPoiFocus}
        capture={capture}
        dialogue={dialogue}
        onDialogueReply={onDialogueReply}
        hideDialogueReplies={hideDialogueReplies}
      />
    </SceneErrorBoundary>
  );
}
