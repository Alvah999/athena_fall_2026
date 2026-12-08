"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import ChaptersStatic from "@/components/journey/ChaptersStatic";
import SceneMount from "@/components/journey/SceneMount";
import MementosSection from "@/components/mementos/MementosSection";
import { CHAPTERS, chapterIndexForProgress } from "@/data/chapters";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { MEMENTOS_HASH } from "@/lib/constants";
import type { MementosTab } from "@/lib/mementos";
import { clamp, damp } from "@/lib/motion";
import {
  readJourneySnapshot,
  saveJourneySnapshot,
} from "@/lib/session";

type Props = {
  initialTab: MementosTab;
  plain: boolean;
};

export default function SketchbookExperience({ initialTab, plain }: Props) {
  const reduced = usePrefersReducedMotion();
  const [activeTab, setActiveTab] = useState<MementosTab>(initialTab);
  const [chapterIndex, setChapterIndex] = useState(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const lastChapterRef = useRef(0);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const total = Math.max(1, track.offsetHeight - window.innerHeight);
    const scrolled = -track.getBoundingClientRect().top;
    targetRef.current = clamp(scrolled / total);
  }, []);

  useEffect(() => {
    if (plain || reduced) return;

    measure();
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      currentRef.current = damp(currentRef.current, targetRef.current, 8, delta);
      if (stageRef.current) {
        stageRef.current.dataset.progress =
          currentRef.current.toFixed(4);
      }
      const index = chapterIndexForProgress(targetRef.current);
      if (index !== lastChapterRef.current) {
        lastChapterRef.current = index;
        setChapterIndex(index);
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

  function enterJourney() {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const total = Math.max(0, track.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: top + total * 0.94,
      behavior: reduced ? "auto" : "smooth",
    });
  }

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
            Beyond the Sketchbook follows Mini K, a small guide drawn from a
            lavender sketchbook, from the cover to the project index. This is
            the text version of that opening sequence.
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

  const chapter = CHAPTERS[chapterIndex];

  return (
    <>
      <h1 className="visually-hidden">The sketchbook</h1>

      <noscript>
        <style>{`.journey{display:none !important}`}</style>
      </noscript>

      <div className="journey" ref={trackRef}>
        <div
          className="journey-stage"
          ref={stageRef}
          data-testid="journey-stage"
          data-progress="0"
        >
          <div className="scene-layer" aria-hidden="true">
            <SceneMount progressRef={currentRef} activeTab={activeTab} />
          </div>

          <div className="journey-hud">
            <div className="journey-top">
              <p className="hand">Mini K · your small guide</p>
              <div className="dots" aria-hidden="true">
                {CHAPTERS.map((item, index) => (
                  <span
                    key={item.id}
                    className="dot"
                    data-on={index === chapterIndex}
                  />
                ))}
              </div>
            </div>

            <div className="chapter-copy" data-testid="chapter-copy">
              <p className="chapter-kicker">{chapter.kicker}</p>
              <h2>{chapter.title}</h2>
              <p>{chapter.body}</p>
            </div>

            <div className="journey-bottom">
              <span className="scroll-cue desktop-only">
                Scroll to turn the page
                <span className="chevron" aria-hidden="true">
                  ↓
                </span>
              </span>
              <button
                type="button"
                className="btn btn-primary mobile-only"
                onClick={enterJourney}
              >
                Enter →
              </button>
              <a className="skip-link" href="#mementos">
                Skip to MEMENTOS ↓
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="chapters-notes">
        <div className="container">
          <p className="kicker">The story, in words</p>
          <h2>Six small chapters.</h2>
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
