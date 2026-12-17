"use client";

import { createPortal } from "react-dom";
import ChapterJump from "@/components/journey/ChapterJump";
import Compass from "@/components/journey/Compass";
import DialogueCard from "@/components/journey/DialogueCard";
import JourneyControls from "@/components/journey/JourneyControls";
import PlacesMenu from "@/components/journey/PlacesMenu";
import SpeechBubbleOverlay from "@/components/journey/SpeechBubbleOverlay";
import type { Chapter } from "@/data/journey";
import {
  LANDMARKS,
  type Landmark,
  type LandmarkId,
} from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { ActiveDialogue } from "@/types/journey";
import type { WorldPoi } from "@/world/interactions/registry";

type Props = {
  chapters: Chapter[];
  chapterIndex: number;
  progress: number;
  atStart: boolean;
  atEnd: boolean;
  plain: boolean;
  onJump: (index: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onReplay: () => void;
  /**
   * Focus integration. The experience owns `selected`; the menu only renders
   * when it can actually select a landmark, so there is never a dead control.
   */
  landmarks?: Landmark[];
  selectedId?: LandmarkId | null;
  onSelectLandmark?: (id: LandmarkId) => void;
  onClearLandmark?: () => void;
  /** Garden and cottage objects, the DOM alternative to the 3D hotspots. */
  pois?: readonly WorldPoi[];
  selectedPoiId?: HobbyPoiId | null;
  onSelectPoi?: (id: HobbyPoiId) => void;
  /** Live conversation (mirrored for a11y; world bubble is primary). */
  dialogue?: ActiveDialogue | null;
  onDialogueReply?: (replyId: string) => void;
};

/**
 * The persistent overlay. It never covers the centre of the frame, where the
 * world lives; the card, compass and controls sit in the margins.
 */
export default function JourneyHud({
  chapters,
  chapterIndex,
  progress,
  atStart,
  atEnd,
  onJump,
  onPrevious,
  onNext,
  onReplay,
  landmarks = LANDMARKS,
  selectedId = null,
  onSelectLandmark,
  onClearLandmark,
  pois = [],
  selectedPoiId = null,
  onSelectPoi,
  dialogue = null,
  onDialogueReply,
}: Props) {
  const chapter = chapters[chapterIndex];
  const focused = selectedId
    ? landmarks.find((landmark) => landmark.id === selectedId)
    : undefined;
  const focusedPoi = selectedPoiId
    ? pois.find((poi) => poi.id === selectedPoiId)
    : undefined;
  const voiceInWorld = Boolean(dialogue?.text);

  /*
   * The focus chip must stay clickable while the focus card's scrim owns the
   * viewport. It cannot do that inside .journey-hud, because that element's
   * z-index creates a stacking context below .focus-panel-layer. Rendering the
   * chip through a portal to <body> lifts it above the scrim (and above the
   * mobile focus layer) without touching the no-focus-trap contract. The chip
   * only exists after a landmark/object is selected, which is always after
   * hydration, so there is no server render to mismatch.
   */
  const focusChip =
    (focused || focusedPoi) && onClearLandmark ? (
      <p className="journey-focus-chip">
        <span className="journey-focus-pill">
          <span
            className="journey-focus-swatch"
            style={{
              background: focused
                ? focused.accent
                : focusedPoi?.kind === "hobby"
                  ? "#7f9b66"
                  : "#9370a8",
            }}
            aria-hidden="true"
          />
          <span>
            Focus card: {focused ? focused.shortName : focusedPoi?.label}
          </span>
          <button
            type="button"
            className="journey-focus-close"
            onClick={onClearLandmark}
            aria-label="Close the focus card"
          >
            <span aria-hidden="true">×</span>
          </button>
        </span>
      </p>
    ) : null;

  return (
    <div className="journey-hud">
      <div className="journey-top">
        <p className="hand journey-wordmark">Beyond the Sketchbook</p>
        <div className="journey-tools">
          <ChapterJump
            chapters={chapters}
            activeIndex={chapterIndex}
            onJump={onJump}
          />
          {onSelectLandmark ? (
            <PlacesMenu
              landmarks={landmarks}
              activeId={selectedId}
              onSelect={onSelectLandmark}
              pois={pois}
              activePoiId={selectedPoiId}
              onSelectPoi={onSelectPoi}
            />
          ) : null}
          <Compass
            progress={progress}
            chapters={chapters}
            landmarks={landmarks}
            activeId={selectedId}
          />
        </div>
      </div>

      {focusChip ? createPortal(
        <div className="journey-focus-chip-layer">{focusChip}</div>,
        document.body,
      ) : null}

      <SpeechBubbleOverlay
        dialogue={dialogue}
        progress={progress}
        onReply={onDialogueReply}
      />

      <div className="journey-lower">
        <DialogueCard chapter={chapter} voiceInWorld={voiceInWorld} />
        <p className="visually-hidden" aria-live="polite">
          {dialogue?.text
            ? `Mini KHUSLEN says: ${dialogue.text}`
            : `${chapter.kicker}. ${chapter.title}`}
        </p>
      </div>

      <div className="journey-bottom">
        <span className="scroll-cue desktop-only">
          Scroll to turn the page
          <span className="chevron" aria-hidden="true">
            ↓
          </span>
        </span>
        <JourneyControls
          atStart={atStart}
          atEnd={atEnd}
          onPrevious={onPrevious}
          onNext={onNext}
          onReplay={onReplay}
        />
        <a className="skip-link" href="#mementos">
          Skip to MEMENTOS ↓
        </a>
      </div>
    </div>
  );
}
