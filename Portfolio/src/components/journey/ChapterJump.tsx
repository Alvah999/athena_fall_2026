"use client";

import { useRef } from "react";
import type { Chapter } from "@/data/journey";

type Props = {
  chapters: Chapter[];
  activeIndex: number;
  onJump: (index: number) => void;
};

/**
 * Compact chapter index. A native disclosure keeps it keyboard accessible
 * without trapping focus; choosing a chapter scrolls to that beat.
 */
export default function ChapterJump({ chapters, activeIndex, onJump }: Props) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  return (
    <details className="chapter-jump" ref={detailsRef}>
      <summary aria-label="Chapters">
        <span aria-hidden="true">☰</span>
        <span className="chapter-jump-label">Chapters</span>
      </summary>
      <nav aria-label="Journey chapters">
        <ol>
          {chapters.map((chapter, index) => (
            <li key={chapter.id}>
              <button
                type="button"
                aria-current={index === activeIndex ? "step" : undefined}
                onClick={() => {
                  onJump(index);
                  if (detailsRef.current) detailsRef.current.open = false;
                }}
              >
                <span className="chapter-jump-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{chapter.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
