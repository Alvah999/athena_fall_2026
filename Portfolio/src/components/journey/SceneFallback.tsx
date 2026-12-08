type Props = {
  reason?: "webgl" | "reduced" | "error";
};

const COPY: Record<NonNullable<Props["reason"]>, string> = {
  webgl:
    "Your browser cannot show WebGL right now. Mini K is fine with the flat sketch — the rest of the story and all project links still work.",
  reduced:
    "Reduced motion is on, so the 3D journey is paused. Here is the flat sketch instead, with every chapter written out below.",
  error:
    "The 3D scene could not start. The flat sketch is standing in, and the written chapters and project links are still available.",
};

export default function SceneFallback({ reason = "webgl" }: Props) {
  return (
    <div className="scene-fallback" data-testid="scene-fallback">
      <div>
        <div className="fallback-book" aria-hidden="true">
          <div className="fallback-eyes">
            <span />
            <span />
          </div>
        </div>
        <p>{COPY[reason]}</p>
      </div>
    </div>
  );
}
