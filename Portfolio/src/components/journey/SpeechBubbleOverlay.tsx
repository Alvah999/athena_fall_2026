"use client";

import { useEffect, useRef, useState } from "react";
import SpeechBubble from "@/components/journey/SpeechBubble";
import type { ActiveDialogue } from "@/types/journey";
import { sampleCharacter } from "@/world/character/characterPath";
import { characterPresenceAt } from "@/world/timeline";
import { BOOK } from "@/world/config";

type Props = {
  dialogue: ActiveDialogue | null;
  progress: number;
  onReply?: (replyId: string) => void;
};

/**
 * Stage-contained floating bubble. Projects Mini KHUSLEN's path sample into
 * the journey-stage box so the quote tracks her without a drei Html portal
 * (which was expanding document layout and breaking Places/focus metrics).
 */
export default function SpeechBubbleOverlay({
  dialogue,
  progress,
  onReply,
}: Props) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; show: boolean }>({
    x: 50,
    y: 42,
    show: false,
  });

  useEffect(() => {
    if (!dialogue?.text) {
      setPos((prev) => (prev.show ? { ...prev, show: false } : prev));
      return;
    }

    const presence = characterPresenceAt(progress);
    if (presence < 0.08) {
      // Bedroom / early cover: pin above the chapter card, not on an absent guide.
      setPos({ x: 18, y: 58, show: true });
      return;
    }

    const sample = sampleCharacter(progress);
    // Rough stage projection from village XZ into percent of the stage.
    // Tuned for the trailing camera: she reads in the lower-centre third.
    const x = 42 + sample.x * 1.1;
    const y = 48 - (sample.z + BOOK.villageY) * 0.55;
    setPos({
      x: Math.min(78, Math.max(18, x)),
      y: Math.min(62, Math.max(28, y)),
      show: true,
    });
  }, [dialogue?.text, progress]);

  if (!dialogue?.text || !pos.show) return null;

  return (
    <div
      ref={layerRef}
      className="speech-bubble-overlay"
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
      aria-hidden={false}
    >
      <SpeechBubble
        text={dialogue.text}
        replies={dialogue.replies}
        onReply={onReply}
        compact
      />
    </div>
  );
}
