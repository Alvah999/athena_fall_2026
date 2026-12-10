"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { WorldPoi } from "@/world/interactions/registry";

type Props = {
  poi: WorldPoi;
  onClose(): void;
};

const ACCENTS: Record<WorldPoi["kind"], string> = {
  hobby: "#7f9b66",
  studio: "#9370a8",
};

/**
 * The focus card for a hobby-garden or cottage object.
 *
 * It shares the landmark card's parchment language and the same non-modal
 * dialog contract: the parent owns scroll locking and focus restoration, this
 * component only owns Escape handling and initial focus, and there is
 * deliberately no keyboard trap. The page behind stays reachable, so the
 * dialog is labelled but deliberately not marked aria-modal. Copy comes
 * exclusively from the catalogue-safe `HOBBY_POI_CONTENT`; no personal facts
 * are rendered.
 */
export default function PoiPanel({ poi, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = `poi-panel-title-${poi.id}`;
  const accentStyle = {
    "--focus-accent": ACCENTS[poi.kind],
  } as CSSProperties;

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [poi.id]);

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
      <div className="focus-panel-scrim" aria-hidden="true" onClick={onClose} />

      <section
        className="focus-panel poi-panel"
        role="dialog"
        aria-labelledby={titleId}
        style={accentStyle}
        data-testid="poi-panel"
        data-poi={poi.id}
      >
        <span className="focus-panel-accent" aria-hidden="true" />

        <header className="focus-panel-head">
          <div className="focus-panel-heading">
            <p className="focus-panel-kicker">
              {poi.kind === "hobby"
                ? "In the garden"
                : "In the inventor's cottage"}
            </p>
            <h2 id={titleId}>{poi.label}</h2>
            <p className="focus-panel-subtitle">{poi.accessibleLabel}</p>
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
          <p className="focus-panel-reaction">{poi.reaction}</p>

          <section className="focus-panel-section">
            <h3>What is here</h3>
            <p>{poi.description}</p>
          </section>

          <section className="focus-panel-section">
            <h3>You could</h3>
            <p>{poi.verb}.</p>
          </section>

          <p className="focus-panel-evidence-note">
            A set-piece of the sketchbook, written from what is visible in the
            scene. Nothing here is biography or project evidence.
          </p>
        </div>
      </section>
    </div>
  );
}
