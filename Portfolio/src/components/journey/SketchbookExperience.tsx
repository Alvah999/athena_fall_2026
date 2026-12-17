"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChaptersStatic from "@/components/journey/ChaptersStatic";
import PoiPanel from "@/components/journey/PoiPanel";
import ReturnToVillage from "@/components/journey/ReturnToVillage";
import JourneyHud from "@/components/journey/JourneyHud";
import SceneMount from "@/components/journey/SceneMount";
import MementosSection from "@/components/mementos/MementosSection";
import { getLandmark, LANDMARKS, type LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import { getPoi, WORLD_POIS } from "@/world/interactions/registry";
import { resolveDialogue } from "@/data/dialogue";
import {
  CHAPTERS,
  adjacentThreshold,
  chapterIndexForProgress,
} from "@/data/journey";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getProject, isExternalHref } from "@/lib/catalog";
import { MEMENTOS_HASH } from "@/lib/constants";
import type { MementosTab } from "@/lib/mementos";
import { clamp, damp } from "@/lib/motion";
import {
  readJourneySnapshot,
  saveJourneySnapshot,
} from "@/lib/session";
import type { ActiveDialogue } from "@/types/journey";
import type { QualityTier } from "@/world/config";

type Props = {
  initialTab: MementosTab;
  plain: boolean;
};

type LaunchDeparture = {
  projectName: string;
  scrollY: number;
};

const ENDPOINT_EPSILON = 0.0008;
/** Seconds of settled scroll before idle dialogue / glance can fire. */
const IDLE_COOLDOWN_SEC = 1.85;

function readQuality(): QualityTier {
  const value = new URLSearchParams(window.location.search).get("quality");
  if (value === "low" || value === "medium" || value === "high") {
    return value;
  }
  return window.innerWidth < 720 ? "medium" : "high";
}

export default function SketchbookExperience({ initialTab, plain }: Props) {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const [activeTab, setActiveTab] = useState<MementosTab>(initialTab);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [quality, setQuality] = useState<QualityTier>("high");
  const [capture, setCapture] = useState(false);
  const [launchDeparture, setLaunchDeparture] =
    useState<LaunchDeparture | null>(null);
  const [selectedPoi, setSelectedPoi] = useState<HobbyPoiId | null>(null);
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const lastChapterRef = useRef(0);
  const progressPaintRef = useRef(0);
  const focusLockRef = useRef<{
    /** Pre-lock scroll; restored on close once overflow is released. */
    scrollY: number;
    /** Reachable scroll while overflow:hidden (may clamp a few px on mobile). */
    holdY: number;
    overflow: string;
    gutter: string;
  } | null>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);
  const focusScrollGuardRef = useRef<(() => void) | null>(null);
  const idleTimerRef = useRef(0);
  const scrollStoppedRef = useRef(false);
  const dismissedBeatsRef = useRef<Set<string>>(new Set());
  const replyIdRef = useRef<string | null>(null);
  const dialogueBeatRef = useRef<string | null>(null);
  const dialoguePaintRef = useRef("");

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

      // Always publish exact endpoints so HUD atStart/atEnd match the snapped
      // stage progress (a 0.004 paint threshold alone can leave React state at
      // ~0.005 while data-progress is already 0).
      if (
        Math.abs(next - progressPaintRef.current) > 0.004 ||
        next <= ENDPOINT_EPSILON ||
        next >= 1 - ENDPOINT_EPSILON
      ) {
        progressPaintRef.current = next;
        setProgress(next);
      }

      // Idle detection: progress settled and scroll target not moving.
      const settled = Math.abs(next - target) < 0.0008;
      if (!settled) {
        idleTimerRef.current = 0;
        scrollStoppedRef.current = false;
      } else {
        idleTimerRef.current += delta;
        if (
          idleTimerRef.current >= IDLE_COOLDOWN_SEC &&
          !scrollStoppedRef.current
        ) {
          scrollStoppedRef.current = true;
        }
      }

      const resolved = resolveDialogue({
        progress: next,
        scrollStopped: scrollStoppedRef.current,
        selectedPoi,
        dismissed: dismissedBeatsRef.current,
        replyId: replyIdRef.current,
        capture,
      });

      if (resolved) {
        if (dialogueBeatRef.current !== resolved.beat.id) {
          dialogueBeatRef.current = resolved.beat.id;
          // Drop a reply that belonged to the previous window.
          if (
            replyIdRef.current &&
            !resolved.beat.replies?.some((r) => r.id === replyIdRef.current)
          ) {
            replyIdRef.current = null;
          }
        }
        const key = `${resolved.beat.id}|${resolved.text}|${resolved.replies.map((r) => r.id).join(",")}`;
        if (key !== dialoguePaintRef.current) {
          dialoguePaintRef.current = key;
          setDialogue({
            beatId: resolved.beat.id,
            text: resolved.text,
            replies: resolved.replies,
            gesture: resolved.gesture,
            isFollowUp: resolved.isFollowUp,
          });
        }
      } else if (dialoguePaintRef.current !== "") {
        dialoguePaintRef.current = "";
        dialogueBeatRef.current = null;
        replyIdRef.current = null;
        setDialogue(null);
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
  }, [capture, measure, plain, reduced, selectedPoi]);

  useEffect(() => {
    if (window.location.hash !== MEMENTOS_HASH) return;
    const snapshot = readJourneySnapshot();
    if (!snapshot || snapshot.scrollY <= 0) return;

    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        window.scrollTo(0, snapshot.scrollY);
        measure();
      });
    });

    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [measure]);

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

  const goAdjacent = useCallback(
    (direction: 1 | -1) => {
      scrollToProgress(adjacentThreshold(targetRef.current, direction));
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
      // Explicit px size (not inset:0 alone): scrollbar-gutter:stable shrinks the
      // fixed containing block on Windows Chrome, which failed the focus pin
      // contract (stage.right 1425 vs innerWidth 1440).
      stage.style.position = "fixed";
      stage.style.top = "0";
      stage.style.left = "0";
      stage.style.right = "auto";
      stage.style.bottom = "auto";
      stage.style.width = `${window.innerWidth}px`;
      stage.style.height = `${window.innerHeight}px`;
    } else {
      stage.style.removeProperty("position");
      stage.style.removeProperty("top");
      stage.style.removeProperty("right");
      stage.style.removeProperty("bottom");
      stage.style.removeProperty("left");
      stage.style.removeProperty("width");
      stage.style.removeProperty("height");
    }
  }, []);

  /**
   * Object focus is a modal pause, not a waypoint: opening a garden or cottage
   * object snapshots the exact scroll position, locks document scroll so the
   * world behind the card cannot drift, and remembers where keyboard focus came
   * from. Landmark rows no longer open focus cards; they launch the project, so
   * this lock is used only by the hobby/studio object cards.
   */
  const beginFocusLock = useCallback(() => {
    if (focusLockRef.current) return;
    const active = document.activeElement;
    focusReturnRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    const root = document.documentElement;
    const lockedY = window.scrollY;
    focusLockRef.current = {
      scrollY: lockedY,
      holdY: lockedY,
      overflow: root.style.overflow,
      gutter: root.style.scrollbarGutter,
    };
    root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    pinStage(true);
    // Re-measure after overflow/gutter: mobile Chromium may clamp scrollY by a
    // few pixels while locked. Hold the clamped value; restore the original on
    // close once overflow is released and the full range is reachable again.
    window.scrollTo(0, lockedY);
    if (focusLockRef.current) {
      focusLockRef.current.holdY = window.scrollY;
    }
    const hold = () => {
      if (!focusLockRef.current) return;
      if (window.scrollY !== focusLockRef.current.holdY) {
        window.scrollTo(0, focusLockRef.current.holdY);
      }
    };
    const blockWheel = (event: WheelEvent) => {
      event.preventDefault();
      hold();
    };
    window.addEventListener("scroll", hold, { passive: true });
    window.addEventListener("wheel", blockWheel, { passive: false });
    focusScrollGuardRef.current = () => {
      window.removeEventListener("scroll", hold);
      window.removeEventListener("wheel", blockWheel);
    };
  }, [pinStage]);

  /**
   * Landmarks are project doors, not focus cards. A live project opens in its
   * own tab through a real anchor click (so no WindowProxy or iframe is
   * involved); the departure position is written to the session snapshot
   * first. MEMENTOS OS has no live site, so its catalogued case study opens in
   * this tab. Neither path touches the scroll position, camera, chapter or POI
   * selection: the village waits exactly where it was left.
   */
  const launchProject = useCallback(
    (id: LandmarkId) => {
      const landmarkEntry = getLandmark(id);
      if (!landmarkEntry) return;
      const project = getProject(landmarkEntry.slug);
      if (!project) return;

      saveJourneySnapshot({
        tab: activeTab,
        scrollY: window.scrollY,
        progress: currentRef.current,
      });

      const live = project.links.find(
        (link) => link.kind === "live" && isExternalHref(link.href),
      );
      if (live) {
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
        return;
      }

      const caseStudy = project.links.find(
        (link) => link.kind === "case-study" && !isExternalHref(link.href),
      );
      if (caseStudy) {
        router.push(`${caseStudy.href}?from=${activeTab}`);
      }
    },
    [activeTab, router],
  );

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
    focusScrollGuardRef.current?.();
    focusScrollGuardRef.current = null;
    pinStage(false);
    document.documentElement.style.overflow = lock.overflow;
    document.documentElement.style.scrollbarGutter = lock.gutter;
    // Double rAF: wait until the sticky stage is back before restoring Y so
    // mobile Chromium does not clamp to the locked (shorter) scroll range.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo(0, lock.scrollY);
        measure();
        const remembered = focusReturnRef.current;
        focusReturnRef.current = null;
        const target =
          remembered && remembered.isConnected
            ? remembered
            : document.querySelector<HTMLButtonElement>(".places-menu-trigger");
        target?.focus({ preventScroll: true });
      });
    });
  }, [measure, pinStage]);

  const onDialogueReply = useCallback((replyId: string) => {
    replyIdRef.current = replyId;
    // Force a paint on the next frame; the loop will resolve follow-up text.
    dialoguePaintRef.current = "";
  }, []);

  const replay = useCallback(() => {
    const lock = focusLockRef.current;
    if (lock) {
      focusLockRef.current = null;
      focusScrollGuardRef.current?.();
      focusScrollGuardRef.current = null;
      pinStage(false);
      document.documentElement.style.overflow = lock.overflow;
      document.documentElement.style.scrollbarGutter = lock.gutter;
    }
    setSelectedPoi(null);
    // A stale departure would otherwise offer to scroll back to the end of
    // the journey after replay has returned the book to its opening.
    setLaunchDeparture(null);
    dismissedBeatsRef.current = new Set();
    replyIdRef.current = null;
    dialogueBeatRef.current = null;
    dialoguePaintRef.current = "";
    setDialogue(null);
    scrollStoppedRef.current = false;
    idleTimerRef.current = 0;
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

  const handleTabChange = useCallback((tab: MementosTab) => {
    setActiveTab(tab);
    saveJourneySnapshot({
      tab,
      scrollY: window.scrollY,
      progress: currentRef.current,
    });
    window.history.replaceState(
      null,
      "",
      `/sketchbook?tab=${tab}${MEMENTOS_HASH}`,
    );
  }, []);

  const handleCaseStudyClick = useCallback(() => {
    saveJourneySnapshot({
      tab: activeTab,
      scrollY: window.scrollY,
      progress: currentRef.current,
    });
  }, [activeTab]);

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
        dialogue={dialogue}
        onDialogueReply={onDialogueReply}
        hideDialogueReplies
      />
    ),
    [
      capture,
      dialogue,
      launchProject,
      onDialogueReply,
      openPoiFocus,
      quality,
      selectedPoi,
    ],
  );

  if (plain || reduced) {
    return (
      <>
        <section className="static-journey container">
          <p className="kicker">The sketchbook</p>
          <h1>The story, with the motion turned down.</h1>
          <p className="notice">
            {plain
              ? "Plain version is on. The 3D scene, scroll journey and animation are paused; every chapter and project link still works."
              : "Reduced motion is on. The 3D scene and scroll animation are paused; the written story is below."}
          </p>
          <p>
            Beyond the Sketchbook follows Mini KHUSLEN, a small guide drawn
            from a lavender sketchbook, from the cover to the project index.
            This is the text version of that opening sequence.
          </p>
          <ChaptersStatic />
          <div className="cover-actions">
            <Link className="btn btn-primary" href="/work">
              View projects →
            </Link>
            <a className="btn btn-secondary" href="#mementos">
              Jump to MEMENTOS →
            </a>
          </div>
        </section>
        <MementosSection
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onCaseStudyClick={handleCaseStudyClick}
        />
      </>
    );
  }

  return (
    <>
      <h1 className="visually-hidden">The sketchbook</h1>

      <noscript>
        {/* Without JS the canvas-based journey cannot run, so hide the track and
            restore the global header that the full-bleed rule suppresses. */}
        <style>{`.journey{display:none !important}.site-header{display:block !important}`}</style>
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

          <JourneyHud
            chapters={CHAPTERS}
            chapterIndex={chapterIndex}
            progress={progress}
            atStart={progress <= ENDPOINT_EPSILON}
            atEnd={progress >= 1 - ENDPOINT_EPSILON}
            plain={plain}
            onJump={jumpToChapter}
            onPrevious={() => goAdjacent(-1)}
            onNext={() => goAdjacent(1)}
            onReplay={replay}
            landmarks={LANDMARKS}
            onSelectLandmark={launchProject}
            onClearLandmark={closeFocus}
            pois={WORLD_POIS}
            selectedPoiId={selectedPoi}
            onSelectPoi={openPoiFocus}
            dialogue={dialogue}
            onDialogueReply={onDialogueReply}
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

      {poi ? <PoiPanel poi={poi} onClose={closeFocus} /> : null}

      <div className="chapters-notes">
        <div className="container">
          <p className="kicker">The story, in words</p>
          <h2>Ten small chapters.</h2>
          <p>
            The same sequence, readable without the 3D scene. When you are
            ready to leave the book, the project index is one click away.
          </p>
          <ChaptersStatic />
        </div>
      </div>

      <MementosSection
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onCaseStudyClick={handleCaseStudyClick}
      />
    </>
  );
}
