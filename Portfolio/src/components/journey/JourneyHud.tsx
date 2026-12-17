"use client";

import { createPortal } from "react-dom";
import ChapterJump from "@/components/journey/ChapterJump";
import PlacesMenu from "@/components/journey/PlacesMenu";
import SoundControl from "@/components/journey/SoundControl";
import { HUD_COPY } from "@/content/copy";
import type { Chapter } from "@/data/journey";
import {
  LANDMARKS,
  type Landmark,
  type LandmarkId,
} from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { WorldPoi } from "@/world/interactions/registry";

type Props = {
  chapters: Chapter[];
  chapterIndex: number;
  progress: number;
  onJump: (index: number) => void;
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
};

/** Replay appears only once the fold-close / farewell beat begins. */
const REPLAY_SHOW = 0.95;
/** Scroll hint fades after the visitor starts turning the page. */
const SCROLL_CUE_FADE = 0.04;

/**
 * The persistent overlay. It never covers the centre of the frame, where the
 * world lives; narration is spoken by the character bubble. Chrome is title,
 * Chapters, Places, sound, a fading scroll cue, and Replay only at the ending.
 */
export default function JourneyHud({
  chapters,
  chapterIndex,
  progress,
  onJump,
  onReplay,
  landmarks = LANDMARKS,
  selectedId = null,
  onSelectLandmark,
  onClearLandmark,
  pois = [],
  selectedPoiId = null,
  onSelectPoi,
}: Props) {
  const chapter = chapters[chapterIndex];
  const focused = selectedId
    ? landmarks.find((landmark) => landmark.id === selectedId)
    : undefined;
  const focusedPoi = selectedPoiId
    ? pois.find((poi) => poi.id === selectedPoiId)
    : undefined;
  const showReplay = progress >= REPLAY_SHOW;
  const scrollCueOpacity = Math.max(
    0,
    1 - progress / SCROLL_CUE_FADE,
  );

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
        <p className="hand journey-wordmark">{HUD_COPY.wordmark}</p>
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
          <SoundControl />
        </div>
      </div>

      {focusChip ? createPortal(
        <div className="journey-focus-chip-layer">{focusChip}</div>,
        document.body,
      ) : null}

      <div className="journey-lower">
        <p className="visually-hidden" aria-live="polite">
          {chapter.kicker}. {chapter.title}
        </p>
      </div>

      <div className="journey-bottom">
        {scrollCueOpacity > 0.02 ? (
          <span
            className="scroll-cue desktop-only"
            style={{ opacity: scrollCueOpacity }}
            aria-hidden={scrollCueOpacity < 0.5 ? true : undefined}
          >
            Scroll to turn the page
            <span className="chevron" aria-hidden="true">
              ↓
            </span>
          </span>
        ) : (
          <span />
        )}
        {showReplay ? (
          <button
            type="button"
            className="btn journey-replay"
            onClick={onReplay}
          >
            {HUD_COPY.replay}
          </button>
        ) : null}
      </div>
    </div>
  );
}
