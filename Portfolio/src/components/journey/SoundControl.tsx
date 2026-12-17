"use client";

import { useKingdomAudio } from "@/audio/useKingdomAudio";

/**
 * A single, quiet affordance in the HUD. It owns no audio itself: the hook
 * decides whether the browser can synthesize sound, restores the session
 * preference, and only starts after this explicit press (or a later gesture
 * if the visitor had already enabled sound in this session).
 */
export default function SoundControl() {
  const { supported, enabled, toggle } = useKingdomAudio();

  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={enabled}
      aria-label={enabled ? "Turn sound off" : "Turn sound on"}
      onClick={toggle}
      disabled={!supported}
    >
      {enabled ? (
        <span aria-hidden="true">♪</span>
      ) : (
        <s aria-hidden="true">♪</s>
      )}
    </button>
  );
}
