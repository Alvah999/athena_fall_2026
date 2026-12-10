"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Landmark } from "@/data/landmarks";
import {
  EVIDENCE_LABELS,
  EVIDENCE_NOTES,
  getProject,
  isExternalHref,
} from "@/lib/catalog";
import type { Project } from "@/types/catalog";

type Props = {
  landmark: Landmark;
  project?: Project;
  onClose(): void;
};

/** A single gold botanical flourish, mirrored into the four panel corners. */
function BotanicalCorner({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5 59C5 37 17 17 47 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M17 43C8.5 36 10 26 20 21c4 9.5 3 17-3 22Z"
        fill="currentColor"
        opacity="0.5"
      />
      <path
        d="M29 27c-3.8-8.4 1.2-16 11.8-17.6C42 18.3 38 25 29 27Z"
        fill="currentColor"
        opacity="0.42"
      />
      <path
        d="M11 51c8.6-1.9 15 .6 17.7 9.1-8.5 1.5-15.2-1-17.7-9.1Z"
        fill="currentColor"
        opacity="0.34"
      />
      <circle cx="47" cy="7" r="1.7" fill="currentColor" opacity="0.75" />
    </svg>
  );
}

/**
 * The focus card for a village landmark.
 *
 * Only canonical catalog fields are rendered: title, subtitle, purpose,
 * contribution, status, evidence, technologies, approved links and notes.
 * The component owns its Escape handling and initial focus only; the parent
 * owns scroll locking and focus restoration, and there is deliberately no
 * keyboard trap. Because the page behind stays reachable by Tab and the panel
 * does not make it inert, this is a non-modal dialog: role="dialog" plus the
 * labelled heading, but no aria-modal="true".
 */
export default function FocusPanel({ landmark, project, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const entry = project ?? getProject(landmark.slug);
  const titleId = `focus-panel-title-${landmark.id}`;
  const bodyId = `focus-panel-reaction-${landmark.id}`;
  const accentStyle = {
    "--focus-accent": landmark.accent,
  } as CSSProperties;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [landmark.id]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="focus-panel-layer">
      <div
        className="focus-panel-scrim"
        aria-hidden="true"
        onClick={onClose}
      />

      <section
        className="focus-panel"
        role="dialog"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        style={accentStyle}
        data-testid="focus-panel"
        data-landmark={landmark.id}
      >
        <span className="focus-panel-accent" aria-hidden="true" />
        <BotanicalCorner className="focus-botanical focus-botanical-tl" />
        <BotanicalCorner className="focus-botanical focus-botanical-tr" />
        <BotanicalCorner className="focus-botanical focus-botanical-bl" />
        <BotanicalCorner className="focus-botanical focus-botanical-br" />

        <header className="focus-panel-head">
          <div className="focus-panel-heading">
            <p className="focus-panel-kicker">
              Village landmark · {landmark.shortName}
            </p>
            <h2 id={titleId}>{entry?.title ?? landmark.name}</h2>
            {entry?.subtitle ? (
              <p className="focus-panel-subtitle">{entry.subtitle}</p>
            ) : (
              <p className="focus-panel-subtitle">
                {landmark.shortName} in the village
              </p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="focus-panel-close"
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
            <span>Back to the path</span>
          </button>
        </header>

        <div className="focus-panel-body">
          <p className="focus-panel-reaction" id={bodyId}>
            {landmark.reaction}
          </p>

          {entry ? (
            <>
              <div className="focus-panel-meta">
                <span className="focus-panel-status">{entry.status}</span>
                <span
                  className="focus-panel-evidence"
                  data-evidence={entry.evidence}
                >
                  {EVIDENCE_LABELS[entry.evidence]}
                </span>
              </div>
              <p className="focus-panel-evidence-note">
                {EVIDENCE_NOTES[entry.evidence]}
              </p>

              <section className="focus-panel-section">
                <h3>The project</h3>
                <p>{entry.purpose}</p>
              </section>

              <section className="focus-panel-section">
                <h3>What I did</h3>
                <p>{entry.contribution}</p>
              </section>

              <section className="focus-panel-section">
                <h3>Made with</h3>
                <ul className="focus-panel-tech">
                  {entry.technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
              </section>

              {entry.links.length > 0 ? (
                <section className="focus-panel-section">
                  <h3>Elsewhere</h3>
                  <ul className="focus-panel-links">
                    {entry.links.map((link) => {
                      const external =
                        link.external ?? isExternalHref(link.href);
                      return (
                        <li key={`${link.kind}-${link.href}`}>
                          {external ? (
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {link.label}
                              <span aria-hidden="true"> ↗</span>
                              <span className="visually-hidden">
                                {" "}
                                (opens in a new tab)
                              </span>
                            </a>
                          ) : (
                            /*
                             * The one internal catalog link is MEMENTOS OS's
                             * case study at /work/mementos-os, which exists in
                             * this app. Catalog links stay the only source.
                             */
                            <Link href={link.href}>
                              {link.label}
                              <span aria-hidden="true"> →</span>
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}

              {entry.notes ? (
                <section className="focus-panel-section focus-panel-note">
                  <h3>Good to know</h3>
                  <p>{entry.notes}</p>
                </section>
              ) : null}

              {entry.confidentiality ? (
                <section className="focus-panel-section focus-panel-note">
                  <h3>Confidentiality</h3>
                  <p>{entry.confidentiality}</p>
                </section>
              ) : null}
            </>
          ) : (
            <p className="focus-panel-empty">
              No catalog entry is published for this landmark yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
