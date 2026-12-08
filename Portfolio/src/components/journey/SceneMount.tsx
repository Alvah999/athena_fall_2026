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
import type { MementosTab } from "@/lib/mementos";
import type { ProgressRef } from "@/types/journey";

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
  activeTab: MementosTab;
  disabled?: boolean;
};

export default function SceneMount({
  progressRef,
  activeTab,
  disabled = false,
}: Props) {
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    setWebgl(supportsWebGL());
  }, []);

  if (disabled) return <SceneFallback reason="reduced" />;
  if (webgl === null) {
    return (
      <div className="scene-skeleton" data-testid="scene-loading">
        <div>
          <span />
          <p className="hand">Opening the sketchbook…</p>
        </div>
      </div>
    );
  }
  if (!webgl) return <SceneFallback reason="webgl" />;

  return (
    <SceneErrorBoundary fallback={<SceneFallback reason="error" />}>
      <SketchbookCanvas progressRef={progressRef} activeTab={activeTab} />
    </SceneErrorBoundary>
  );
}
