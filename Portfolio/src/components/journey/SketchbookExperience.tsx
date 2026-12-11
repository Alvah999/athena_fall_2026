"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PoiPanel from "@/components/journey/PoiPanel";
import ReturnToVillage from "@/components/journey/ReturnToVillage";
import JourneyHud from "@/components/journey/JourneyHud";
import SceneMount from "@/components/journey/SceneMount";
import SpeechBubble from "@/components/journey/SpeechBubble";
import StaticJourney from "@/components/journey/StaticJourney";
import { CHAPTERS, chapterIndexForProgress } from "@/data/journey";
import { LANDMARKS, type LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import { getPoi, WORLD_POIS } from "@/world/interactions/registry";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getProject, isExternalHref } from "@/lib/catalog";
import { clamp, damp } from "@/lib/motion";
import { saveJourneySnapshot } from "@/lib/session";
import type { QualityTier } from "@/world/config";

type Props = {
  plain: boolean;
};

type LaunchDeparture = {
  projectName: string;
  scrollY: number;
};

const ENDPOINT_EPSILON = 0.0008;

function readQuality(): QualityTier {
  const value = new URLSearchParams(window.location.search).get("quality");
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }
  return window.innerWidth < 720 ? "medium" : "high";
}

export default function SketchbookExperience({ plain }: Props) {
  const reduced = usePrefersReducedMotion();
  const [chapterIndex, setChapterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [quality, setQuality] = useState<QualityTier>("high");
  const [capture, setCapture] = useState(false);
  const [launchDeparture, setLaunchDeparture] =
    useState<LaunchDeparture | null>(null);
  const [selectedPoi, setSelectedPoi] = useState<HobbyPoiId | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const lastChapterRef = useRef(0);
  const progressPaintRef = useRef(0);
  const focusLockRef = useRef<{
    scrollY: number;
    overflow: string;
    gutter: string;
  } | null>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);

  const poi = useMemo(
    () => (selectedPoi ? getPoi(selectedPoi) : null),
    [selectedPoi],
  );

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const total = Math.max(1, track.offsetHeight - window.innerHeight);
    const scrolled = -track.getBoundingClientRect().top;
    const next = clamp(scrolled / total);
    targetRef.current =
      next <= ENDPOINT_EPSILON
        ? 0
        : next >= 1 - ENDPOINT_EPSILON
          ? 1
          : next;
  }, []);

  useEffect(() => {
    setQuality(readQuality());
    setCapture(
      new URLSearchParams(window.location.search).get("capture") === "1",
    );
  }, []);

  useEffect(() => {
    if (plain || reduced) return;

    measure();
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const target = targetRef.current;
      let next = damp(currentRef.current, target, 8, delta);
      if (Math.abs(next - target) < 0.0002) next = target;
      currentRef.current = next;

      if (stageRef.current) {
        stageRef.current.dataset.progress = next.toFixed(4);
      }

      const index = chapterIndexForProgress(target);
      if (index !== lastChapterRef.current) {
        lastChapterRef.current = index;
        setChapterIndex(index);
      }

      if (Math.abs(next - progressPaintRef.current) > 0.004) {
        progressPaintRef.current = next;
        setProgress(next);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure, plain, reduced]);

  // Capture mode: settle the world at an exact progress for screenshots.
  useEffect(() => {
    if (!capture) return;
    window.__journeySetProgress = (value: number) => {
      const next = clamp(value);
      targetRef.current = next;
      currentRef.current = next;
      progressPaintRef.current = next;
      if (stageRef.current) {
        stageRef.current.dataset.progress = next.toFixed(4);
      }
      const index = chapterIndexForProgress(next);
      lastChapterRef.current = index;
      setChapterIndex(index);
      setProgress(next);
    };
    return () => {
      delete window.__journeySetProgress;
    };
  }, [capture]);

  const scrollToProgress = useCallback(
    (value: number) => {
      const track = trackRef.current;
      if (!track) return;
      const top = track.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(0, track.offsetHeight - window.innerHeight);
      window.scrollTo({
        // Round up: Chrome truncates fractional scroll offsets, so a chapter
        // threshold of .52 landed at .5199 and fell back to the previous
        // chapter (375x839). Ceil keeps the scroll at or past the threshold.
        top: Math.ceil(top + total * clamp(value)),
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [reduced],
  );

  const jumpToChapter = useCallback(
    (index: number) => {
      const chapter = CHAPTERS[index];
      if (chapter) scrollToProgress(chapter.threshold);
    },
    [scrollToProgress],
  );

  /**
   * Pinning: `html{overflow:hidden}` stops the page scrolling while a card is
   * open, but in Chrome it also collapses the sticky stage back to the
   * document origin, which slides the whole world behind the scrim and leaves
   * a blank page. While the lock is held the stage is pinned with `fixed`
   * instead of `sticky`; closing restores the stylesheet value exactly.
   */
  const pinStage = useCallback((pinned: boolean) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (pinned) {
      stage.style.position = "fixed";
      stage.style.top = "0";
      stage.style.right = "0";
      stage.style.bottom = "0";
      stage.style.left = "0";
    } else {
      stage.style.removeProperty("position");
      stage.style.removeProperty("top");
      stage.style.removeProperty("right");
      stage.style.removeProperty("bottom");
      stage.style.removeProperty("left");
    }
  }, []);

  /**
   * Object focus is a modal pause, not a waypoint: opening a garden or cottage
   * object snapshots the exact scroll position, locks document scroll so the
   * world behind the card cannot drift, and remembers where keyboard focus came
   * from. Landmark rows launch the project directly, so this lock is used only
   * by the hobby/studio object cards.
   */
  const beginFocusLock = useCallback(() => {
    if (focusLockRef.current) return;
    const active = document.activeElement;
    focusReturnRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    const root = document.documentElement;
    focusLockRef.current = {
      scrollY: window.scrollY,
      overflow: root.style.overflow,
      gutter: root.style.scrollbarGutter,
    };
    root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    pinStage(true);
  }, [pinStage]);

  /**
   * Landmarks are project doors. A live project opens in its own tab through
   * a real anchor click (so no WindowProxy or iframe is involved); the
   * departure position is written to the session snapshot first. No path
   * touches the scroll position, camera, chapter or POI selection: the village
   * waits exactly where it was left.
   */
  const launchProject = useCallback((id: LandmarkId) => {
    const landmarkEntry = LANDMARKS.find((entry) => entry.id === id);
    if (!landmarkEntry) return;
    const project = getProject(landmarkEntry.slug);
    if (!project) return;

    saveJourneySnapshot({
      scrollY: window.scrollY,
      progress: currentRef.current,
    });

    const live = project.links.find(
      (link) => link.kind === "live" && isExternalHref(link.href),
    );
    if (!live) return;

    const anchor = document.createElement("a");
    anchor.href = live.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.hidden = true;
    anchor.setAttribute("aria-hidden", "true");
    anchor.tabIndex = -1;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setLaunchDeparture({
      projectName: project.title,
      scrollY: window.scrollY,
    });
  }, []);

  const openPoiFocus = useCallback(
    (id: HobbyPoiId) => {
      beginFocusLock();
      setSelectedPoi(id);
    },
    [beginFocusLock],
  );

  /** Closing restores the exact snapshot and returns focus to its origin. */
  const closeFocus = useCallback(() => {
    setSelectedPoi(null);
    const lock = focusLockRef.current;
    if (!lock) return;
    focusLockRef.current = null;
    pinStage(false);
    document.documentElement.style.overflow = lock.overflow;
    document.documentElement.style.scrollbarGutter = lock.gutter;
    window.scrollTo(0, lock.scrollY);
    measure();
    requestAnimationFrame(() => {
      const remembered = focusReturnRef.current;
      focusReturnRef.current = null;
      const target =
        remembered && remembered.isConnected
          ? remembered
          : document.querySelector<HTMLButtonElement>(".places-menu-trigger");
      target?.focus({ preventScroll: true });
    });
  }, [measure, pinStage]);

  const replay = useCallback(() => {
    const lock = focusLockRef.current;
    if (lock) {
      focusLockRef.current = null;
      pinStage(false);
      document.documentElement.style.overflow = lock.overflow;
      document.documentElement.style.scrollbarGutter = lock.gutter;
    }
    setSelectedPoi(null);
    // A stale departure would otherwise offer to scroll back to the end of
    // the journey after replay has returned the book to its opening.
    setLaunchDeparture(null);
    scrollToProgress(0);
  }, [pinStage, scrollToProgress]);

  const focusPlacesTrigger = useCallback(() => {
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(".places-menu-trigger")
        ?.focus({ preventScroll: true });
    });
  }, []);

  /**
   * The return chip hands control back without a reload: jump straight to the
   * saved departure offset (bypassing the stylesheet's smooth scrolling so the
   * position is exact), let the experience re-measure, then drop the chip and
   * land focus on the Places control that opened it.
   */
  const returnToVillage = useCallback(() => {
    const departure = launchDeparture;
    if (!departure) return;
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, departure.scrollY);
    root.style.scrollBehavior = previousBehavior;
    measure();
    setLaunchDeparture(null);
    focusPlacesTrigger();
  }, [focusPlacesTrigger, launchDeparture, measure]);

  const dismissLaunchNotice = useCallback(() => {
    setLaunchDeparture(null);
    focusPlacesTrigger();
  }, [focusPlacesTrigger]);

  const scene = useMemo(
    () => (
      <SceneMount
        progressRef={currentRef}
        quality={quality}
        focus={null}
        selected={null}
        onSelect={launchProject}
        selectedPoi={selectedPoi}
        onPoiFocus={openPoiFocus}
        capture={capture}
      />
    ),
    [capture, launchProject, openPoiFocus, quality, selectedPoi],
  );

  if (plain || reduced) {
    return (
      <StaticJourney
        heading="The story, with the motion turned down."
        notice={
          plain
            ? "The written version is on. The 3D scene, scroll journey and animation are paused; every chapter and project door still works."
            : "Reduced motion is on. The 3D scene and scroll animation are paused; the written story is below."
        }
      />
    );
  }

  return (
    <>
      <h1 className="visually-hidden">KHUSLEN&apos;S KINGDOM</h1>

      <noscript>
        {/* Without JS the canvas-based journey cannot run, so hide the track,
            restore the global header that the full-bleed rule suppresses, and
            reveal the server-rendered written journey below it. */}
        <style>{`.journey{display:none !important}.site-header{display:block !important}.nojs-static{display:block !important}`}</style>
      </noscript>

      <div className="journey" ref={trackRef}>
        <div
          className="journey-stage"
          ref={stageRef}
          data-testid="journey-stage"
          data-progress="0"
        >
          <div className="scene-layer" aria-hidden="true">
            {scene}
          </div>

          {/* Outside the aria-hidden scene: a live conversation must stay
              readable and focusable. It follows the character through the
              opening, the fall and every chapter. */}
          <SpeechBubble capture={capture} />

          <JourneyHud
            chapters={CHAPTERS}
            chapterIndex={chapterIndex}
            progress={progress}
            onJump={jumpToChapter}
            onReplay={replay}
            landmarks={LANDMARKS}
            onSelectLandmark={launchProject}
            onClearLandmark={closeFocus}
            pois={WORLD_POIS}
            selectedPoiId={selectedPoi}
            onSelectPoi={openPoiFocus}
          />

          {launchDeparture ? (
            <ReturnToVillage
              projectName={launchDeparture.projectName}
              onReturn={returnToVillage}
              onDismiss={dismissLaunchNotice}
            />
          ) : null}
        </div>
      </div>

      {/* With JavaScript disabled React still server-renders this, and the
          noscript stylesheet above reveals it. It is display:none otherwise,
          so it never duplicates the live journey. */}
      <div className="nojs-static">
        <StaticJourney
          heading="The written story."
          notice="JavaScript is off. The animated journey cannot run, so the chapters and project doors are here in words."
        />
      </div>

      {poi ? <PoiPanel poi={poi} onClose={closeFocus} /> : null}
    </>
  );
}
