"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { BUBBLE_COPY, NAME_COPY } from "@/content/copy";
import { CHAPTERS, chapterIndexForProgress } from "@/data/journey";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { clamp, smoothstep } from "@/lib/motion";
import {
  projectWorldPoint,
  type StagePoint,
} from "@/world/camera/projection";
import { sampleCharacter } from "@/world/character/characterPath";
import { BOOK } from "@/world/config";
import { ROOM } from "@/world/room/roomConfig";

/**
 * Mini KHUSLEN's speech bubble. There is one bubble for the whole story:
 *
 * - In the bedroom it is anchored to her seated head and carries the optional
 *   name conversation.
 * - Once the kingdom is on screen (p >= .215) it is anchored to her walking
 *   head, read from the same character path the 3D guide follows, and speaks
 *   the current chapter's line. The old fixed dialogue card is gone.
 *
 * The bubble lives beside `.scene-layer` rather than inside it: the canvas is
 * `aria-hidden`, and a live conversation must stay readable and focusable. It
 * never writes scroll progress; it only reads the stage's per-frame
 * `data-progress`, which the experience loop already publishes.
 *
 * The name is optional, session-only and forgotten when the tab closes. A
 * visitor who skips it is simply called Visitor.
 */

const NAME_KEY = "kh_name_v1";

/** Seated head: hips on the book edge plus the model's neck offset. */
const HEAD: readonly [number, number, number] = [
  ROOM.seatX,
  ROOM.seatHipY + 0.72,
  ROOM.seatZ,
];

/** The opening conversation dissolves as she stands and the page opens. */
const FADE_START = 0.075;
const FADE_END = 0.1;
const OPENING_HIDE = 0.105;

/** Chapter speech returns once the dive has handed over to the tour camera. */
const JOURNEY_SHOW = 0.2;
const JOURNEY_FADE = 0.22;

/** Head height above the kingdom ground, matching the camera's aim. */
const JOURNEY_HEAD_Y = BOOK.villageY + 1.62;

const TYPE_INTERVAL_MS = 42;
const TYPE_STEP = 2;
const MAX_NAME = 40;

const MARGIN = 16;
const GAP = 16;

type Placement = "above" | "right" | "left" | "below";

type Box = { w: number; h: number };

/**
 * Places the bubble near the anchor without covering the face, entrances or
 * signs. In the village tour, side placement is preferred so façade holds stay
 * readable; the opening bedroom still prefers above. Narrow screens fall below
 * rather than squeezing under the HUD.
 */
function placeBubble(
  anchor: StagePoint,
  box: Box,
  bubble: Box,
  safeTop: number,
  preferSide: boolean,
): { x: number; y: number; placement: Placement } {
  const ax = anchor.x * box.w;
  const ay = anchor.y * box.h;
  const bw = bubble.w;
  const bh = bubble.h;
  const maxX = Math.max(MARGIN, box.w - bw - MARGIN);
  const clampX = (x: number) => clamp(x, MARGIN, maxX);

  const trySide = (): { x: number; y: number; placement: Placement } | null => {
    if (box.w < 640) return null;
    // Prefer the roomier horizontal side so façades stay clear.
    const roomRight = box.w - (ax + GAP);
    const roomLeft = ax - GAP;
    if (roomRight >= roomLeft && ax + GAP + 12 + bw <= box.w - MARGIN) {
      return {
        x: ax + GAP + 12,
        y: clamp(ay - bh * 0.65, safeTop, box.h - bh - MARGIN),
        placement: "right",
      };
    }
    if (ax - GAP - 12 - bw >= MARGIN) {
      return {
        x: ax - GAP - 12 - bw,
        y: clamp(ay - bh * 0.65, safeTop, box.h - bh - MARGIN),
        placement: "left",
      };
    }
    return null;
  };

  if (preferSide) {
    const side = trySide();
    if (side) return side;
    // Elevated village shots put the head low in frame; "above" then covers
    // façades — fall to below before covering signs/entrances.
    const belowY = ay + GAP + 16;
    if (belowY + bh <= box.h - MARGIN) {
      return { x: clampX(ax - bw / 2), y: belowY, placement: "below" };
    }
  }

  // Keep a clear gap above the head so the face is never under the card.
  const aboveY = ay - bh - GAP - 10;
  if (aboveY >= safeTop) {
    return { x: clampX(ax - bw / 2), y: aboveY, placement: "above" };
  }

  if (!preferSide) {
    const side = trySide();
    if (side) return side;
  }

  const belowY = ay + GAP + 12;
  if (belowY + bh <= box.h - MARGIN) {
    return { x: clampX(ax - bw / 2), y: belowY, placement: "below" };
  }

  // Last resort: keep it on screen beside/above the head.
  return {
    x: clampX(ax - bw / 2),
    y: clamp(aboveY, 12, box.h - bh - MARGIN),
    placement: "above",
  };
}

export default function SpeechBubble({ capture }: { capture: boolean }) {
  const reduced = usePrefersReducedMotion();
  const instant = capture || reduced;

  const [typed, setTyped] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);
  const [openingDismissed, setOpeningDismissed] = useState(false);
  const [journey, setJourney] = useState(false);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [dismissedChapter, setDismissedChapter] = useState<number | null>(null);
  const [input, setInput] = useState("");

  const layerRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  /** Cached layout, refreshed by a ResizeObserver instead of per frame. */
  const boxRef = useRef<Box>({ w: 0, h: 0 });
  const bubbleBox = useRef<Box>({ w: 0, h: 0 });
  const safeTop = useRef(96);

  const chapter = CHAPTERS[chapterIndex];
  const speaker = journey
    ? (chapter?.speaker ?? BUBBLE_COPY.speaker)
    : BUBBLE_COPY.speaker;

  const primary = journey
    ? (chapter?.dialogue ?? chapter?.title ?? "")
    : reply ?? (returning ? BUBBLE_COPY.welcomeBack : BUBBLE_COPY.greeting);
  const typedDone = instant || typed.length >= primary.length;
  const showForm =
    !journey && !openingDismissed && !returning && reply === null && typedDone;

  // A returning visitor in this tab is remembered, never re-asked.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(NAME_KEY)) setReturning(true);
    } catch {
      // Storage may be unavailable (private mode); the journey is unaffected.
    }
  }, []);

  // Typewriter. Capture and reduced motion show the full sentence at once so
  // screenshots and motion-sensitive visitors never wait on it.
  useEffect(() => {
    if (instant) {
      setTyped(primary);
      return;
    }
    setTyped("");
    let index = 0;
    const id = window.setInterval(() => {
      index = Math.min(primary.length, index + TYPE_STEP);
      setTyped(primary.slice(0, index));
      if (index >= primary.length) window.clearInterval(id);
    }, TYPE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [instant, primary]);

  const measure = useCallback(() => {
    const stage = layerRef.current?.parentElement;
    if (!stage) return;
    boxRef.current = { w: stage.clientWidth, h: stage.clientHeight };
    const top = stage.querySelector<HTMLElement>(".journey-top");
    // The HUD clusters are left and right of the top bar; the bubble may pass
    // between them, so this is a floor for side/below placements, not a wall.
    safeTop.current = top
      ? Math.max(80, top.offsetTop + top.offsetHeight + 10)
      : 96;
    const bubble = bubbleRef.current;
    if (bubble) {
      bubbleBox.current = { w: bubble.offsetWidth, h: bubble.offsetHeight };
    }
  }, []);

  useEffect(() => {
    const stage = layerRef.current?.parentElement;
    const bubble = bubbleRef.current;
    if (!stage || !bubble) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(bubble);
    const top = stage.querySelector<HTMLElement>(".journey-top");
    if (top) observer.observe(top);
    return () => observer.disconnect();
  }, [measure]);

  // Anchor the bubble to the rendered camera, not to a guessed layout. Reading
  // the stage attribute keeps this out of React's render path entirely.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const layer = layerRef.current;
      const bubble = bubbleRef.current;
      const stage = layer?.parentElement;
      if (!layer || !bubble || !stage) return;

      const p = Number.parseFloat(stage.dataset.progress ?? "0");
      const inJourney = p >= JOURNEY_SHOW;

      // Only two low-frequency React updates: which mode we are in and which
      // chapter is speaking. Everything else is written straight to style.
      if (inJourney !== journey) setJourney(inJourney);
      if (inJourney) {
        const nextChapter = chapterIndexForProgress(p);
        if (nextChapter !== chapterIndex) setChapterIndex(nextChapter);
      }

      if (!inJourney && p >= OPENING_HIDE) {
        layer.style.visibility = "hidden";
        layer.style.opacity = "0";
        return;
      }

      if (!inJourney && openingDismissed) {
        layer.style.visibility = "hidden";
        layer.style.opacity = "0";
        return;
      }

      if (inJourney && dismissedChapter === chapterIndex) {
        layer.style.visibility = "hidden";
        layer.style.opacity = "0";
        return;
      }

      const opacity = inJourney
        ? smoothstep(JOURNEY_SHOW, JOURNEY_FADE, p)
        : 1 - smoothstep(FADE_START, FADE_END, p);
      if (opacity <= 0.01) {
        layer.style.visibility = "hidden";
        layer.style.opacity = "0";
        return;
      }

      const box = boxRef.current;
      const size = bubbleBox.current;
      if (box.w <= 0 || box.h <= 0 || size.w <= 0) return;

      let world: readonly [number, number, number];
      if (inJourney) {
        const path = sampleCharacter(p);
        world = [path.x, JOURNEY_HEAD_Y, path.z];
      } else {
        world = HEAD;
      }

      const anchor = projectWorldPoint(world, p, box.w, box.h);
      if (!anchor) {
        layer.style.visibility = "hidden";
        layer.style.opacity = "0";
        return;
      }

      layer.style.visibility = "visible";
      layer.style.opacity = opacity.toFixed(3);

      // Prefer side placement once the kingdom tour is framing buildings so
      // the bubble does not cover faces, entrances or shop signs.
      const preferSide = inJourney && p >= 0.25 && p < 0.85;
      const { x, y, placement } = placeBubble(
        anchor,
        box,
        size,
        safeTop.current,
        preferSide,
      );
      bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      bubble.dataset.placement = placement;
      bubble.style.setProperty(
        "--tail-x",
        `${clamp(anchor.x * box.w - x, 20, Math.max(20, size.w - 20)).toFixed(1)}px`,
      );
      bubble.style.setProperty(
        "--tail-y",
        `${clamp(anchor.y * box.h - y, 20, Math.max(20, size.h - 20)).toFixed(1)}px`,
      );
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [chapterIndex, dismissedChapter, journey, openingDismissed]);

  const dismiss = useCallback(() => {
    const focusInside = Boolean(bubbleRef.current?.contains(document.activeElement));
    if (journey) {
      setDismissedChapter(chapterIndex);
    } else {
      setOpeningDismissed(true);
    }
    if (focusInside) {
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>(".chapter-jump > summary")
          ?.focus({ preventScroll: true });
      });
    }
  }, [chapterIndex, journey]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    dismiss();
  };

  const finish = useCallback((message: string) => {
    setReply(message);
    // The submit button unmounts with the form; keep keyboard position on the
    // bubble's own close control rather than dropping focus to the document.
    requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = input.trim().slice(0, MAX_NAME);
    if (!name) {
      finish(BUBBLE_COPY.nameSkipped);
      return;
    }
    try {
      window.sessionStorage.setItem(NAME_KEY, name);
    } catch {
      // Still greeted by name this visit; just not remembered.
    }
    finish(BUBBLE_COPY.nameAccepted(name));
  };

  return (
    <div
      className="speech-layer"
      ref={layerRef}
      data-mode={journey ? "journey" : "opening"}
      data-dismissed={
        openingDismissed && !journey ? "true" : undefined
      }
    >
      <div
        className="speech-bubble"
        ref={bubbleRef}
        data-placement="above"
        role="group"
        aria-label={speaker}
        onKeyDown={handleKeyDown}
      >
        <span className="speech-tail" aria-hidden="true" />
        <div className="speech-head">
          <p className="speech-speaker">{speaker}</p>
          <button
            ref={closeRef}
            type="button"
            className="speech-close"
            onClick={dismiss}
            aria-label={BUBBLE_COPY.dismiss}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <p className="speech-line" aria-hidden="true">
          {typed}
          {!typedDone ? <span className="speech-caret" /> : null}
        </p>

        {showForm ? (
          <div className="speech-ask">
            <p className="speech-question" aria-hidden="true">
              {BUBBLE_COPY.askName}
            </p>
            <form className="speech-form" onSubmit={handleSubmit}>
              <label className="speech-label" htmlFor="speech-name">
                {NAME_COPY.label}
              </label>
              <input
                id="speech-name"
                className="speech-input"
                name="visitor-name"
                type="text"
                value={input}
                maxLength={MAX_NAME}
                placeholder={NAME_COPY.placeholder}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setInput(event.target.value)}
              />
              <div className="speech-actions">
                <button type="submit" className="speech-submit">
                  {NAME_COPY.submit}
                </button>
                <button
                  type="button"
                  className="speech-skip"
                  onClick={() => finish(BUBBLE_COPY.nameSkipped)}
                >
                  {NAME_COPY.skip}
                </button>
              </div>
              <p className="speech-hint">{NAME_COPY.hint}</p>
            </form>
          </div>
        ) : null}

        <p className="visually-hidden" aria-live="polite">
          {primary}
        </p>
      </div>
    </div>
  );
}
