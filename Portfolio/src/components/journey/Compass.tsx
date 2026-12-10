"use client";

import type { Chapter } from "@/data/journey";
import type { Landmark, LandmarkId } from "@/data/landmarks";

type Props = {
  progress: number;
  chapters: Chapter[];
  landmarks?: Landmark[];
  activeId?: LandmarkId | null;
};

/**
 * Server and browser Math.cos/Math.sin can differ in the last floating-point
 * digit, which React serializes into different SVG attributes and reports as a
 * hydration mismatch. Three decimals are far below anything visible inside a
 * 100-unit viewBox while being deterministic across engines.
 */
const round = (value: number) => Number(value.toFixed(3));

/**
 * The diegetic compass: a brass-and-cream dial whose needle traces the
 * journey, whose ticks mark every chapter and whose dots hold the bearings of
 * the seven landmarks. Purely presentational, with a text label.
 */
export default function Compass({
  progress,
  chapters,
  landmarks = [],
  activeId = null,
}: Props) {
  const safeProgress = Math.min(1, Math.max(0, progress));
  const percent = Math.round(safeProgress * 100);
  const angle = safeProgress * 360;
  const active = landmarks.find((landmark) => landmark.id === activeId);

  return (
    <div
      className="compass"
      role="img"
      aria-label={`Journey progress: ${percent} percent${
        active ? `. Focused landmark: ${active.name}` : ""
      }`}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <radialGradient id="compass-face-glow" cx="42%" cy="34%" r="72%">
            <stop offset="0%" stopColor="#fdf4e2" />
            <stop offset="62%" stopColor="#f4e5c8" />
            <stop offset="100%" stopColor="#e7d1aa" />
          </radialGradient>
          <linearGradient id="compass-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2bf75" />
            <stop offset="45%" stopColor="#c9973f" />
            <stop offset="100%" stopColor="#9b6f2e" />
          </linearGradient>
        </defs>

        <circle
          className="compass-face"
          cx="50"
          cy="50"
          r="45"
          fill="url(#compass-face-glow)"
        />
        <circle
          className="compass-gold-ring"
          cx="50"
          cy="50"
          r="41.5"
          stroke="url(#compass-brass)"
        />
        <circle className="compass-inner-ring" cx="50" cy="50" r="34" />
        <circle className="compass-ring" cx="50" cy="50" r="27" />

        <g className="compass-rose">
          <path d="M50 20 L52 48 L50 50 L48 48 Z" />
          <path d="M50 80 L48 52 L50 50 L52 52 Z" />
          <path d="M20 50 L48 48 L50 50 L48 52 Z" />
          <path d="M80 50 L52 52 L50 50 L52 48 Z" />
        </g>

        {chapters.map((chapter) => {
          const tick = (-90 + chapter.threshold * 360) * (Math.PI / 180);
          const x1 = round(50 + Math.cos(tick) * 37);
          const y1 = round(50 + Math.sin(tick) * 37);
          const x2 = round(50 + Math.cos(tick) * 41);
          const y2 = round(50 + Math.sin(tick) * 41);
          return (
            <line
              key={chapter.id}
              className="compass-tick"
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
            />
          );
        })}

        {landmarks.map((landmark) => {
          const bearing = Math.atan2(
            landmark.position[1],
            landmark.position[0],
          );
          const x = round(50 + Math.cos(bearing) * 30.5);
          const y = round(50 + Math.sin(bearing) * 30.5);
          const isActive = landmark.id === activeId;
          return (
            <circle
              key={landmark.id}
              className={
                isActive
                  ? "compass-landmark compass-landmark-active"
                  : "compass-landmark"
              }
              cx={x}
              cy={y}
              r={isActive ? 2.8 : 1.9}
              style={{ fill: landmark.accent }}
            />
          );
        })}

        <g
          className="compass-needle"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <path
            className="compass-needle-north"
            d="M50 15 L54 50 L50 56 L46 50 Z"
          />
          <path
            className="compass-needle-tail"
            d="M50 85 L47.4 54 L50 52 L52.6 54 Z"
          />
        </g>
        <circle className="compass-pin" cx="50" cy="50" r="3.1" />

        <g className="compass-cardinals" aria-hidden="true">
          <text x="50" y="10.5">
            N
          </text>
          <text x="91" y="53">
            E
          </text>
          <text x="50" y="96.5">
            S
          </text>
          <text x="9" y="53">
            W
          </text>
        </g>
      </svg>
    </div>
  );
}
