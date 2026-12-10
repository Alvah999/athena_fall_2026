"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type { Landmark, LandmarkId } from "@/data/landmarks";
import type { HobbyPoiId } from "@/data/hobbies";
import type { WorldPoi } from "@/world/interactions/registry";

type Props = {
  landmarks: Landmark[];
  activeId?: LandmarkId | null;
  onSelect(id: LandmarkId): void;
  /**
   * Hobby-garden and cottage objects. These are the DOM alternative to the
   * in-world hotspots, so every interactive object is reachable without the
   * mouse or the 3D scene.
   */
  pois?: readonly WorldPoi[];
  activePoiId?: HobbyPoiId | null;
  onSelectPoi?: (id: HobbyPoiId) => void;
};

/**
 * A compact index of every village landmark and object. It opens as a
 * parchment popover, moves focus to the selected (or first) place, supports
 * arrow/Home/End navigation, closes on Escape or an outside pointer, and never
 * traps focus. Landmark rows open their project; object rows open a focus card.
 */
export default function PlacesMenu({
  landmarks,
  activeId,
  onSelect,
  pois = [],
  activePoiId = null,
  onSelectPoi,
}: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>(
        "[data-place-item]",
      ) ?? [],
    );
    const selected = items.find(
      (item) => item.dataset.placeId === activeId,
    );
    (selected ?? items[0])?.focus({ preventScroll: true });
  }, [open, activeId]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handlePanelKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>(
        "[data-place-item]",
      ) ?? [],
    );
    if (items.length === 0) return;

    const current = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    let next = -1;

    if (event.key === "ArrowDown") {
      next = current < 0 ? 0 : (current + 1) % items.length;
    } else if (event.key === "ArrowUp") {
      next = current <= 0 ? items.length - 1 : current - 1;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = items.length - 1;
    }

    if (next >= 0) {
      event.preventDefault();
      items[next]?.focus();
    }
  }

  if (landmarks.length === 0) return null;

  return (
    <div className="places-menu" ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className="places-menu-trigger"
        aria-expanded={open}
        aria-controls="places-menu-panel"
        aria-label="Places — open a landmark project or a village object"
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">⌖</span>
        <span className="places-menu-label">Places</span>
      </button>

      {open ? (
        <div
          ref={panelRef}
          id="places-menu-panel"
          className="places-menu-panel"
          role="group"
          aria-label="Places in the village"
          onKeyDown={handlePanelKeyDown}
        >
          <p className="places-menu-heading">
            Choose a place to open its project
          </p>
          <ul className="places-menu-list">
            {landmarks.map((landmark) => {
              const active = landmark.id === activeId;
              return (
                <li key={landmark.id}>
                  <button
                    type="button"
                    data-place-item
                    data-place-id={landmark.id}
                    className="places-menu-item"
                    aria-current={active ? "true" : undefined}
                    aria-label={`Open ${landmark.name} project`}
                    onClick={() => {
                      onSelect(landmark.id);
                      setOpen(false);
                    }}
                  >
                    <span
                      className="places-menu-dot"
                      style={{ background: landmark.accent }}
                      aria-hidden="true"
                    />
                    <span className="places-menu-text">
                      <span className="places-menu-short">
                        {landmark.shortName}
                      </span>
                      <span className="places-menu-full">
                        {landmark.name}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {onSelectPoi && pois.length > 0 ? (
            <>
              <p className="places-menu-heading places-menu-heading-sub">
                Garden and cottage
              </p>
              <ul className="places-menu-list">
                {pois.map((poi) => {
                  const active = poi.id === activePoiId;
                  return (
                    <li key={poi.id}>
                      <button
                        type="button"
                        data-place-item
                        data-place-id={poi.id}
                        className="places-menu-item"
                        aria-current={active ? "true" : undefined}
                        aria-label={`Focus ${poi.accessibleLabel}`}
                        onClick={() => {
                          onSelectPoi(poi.id);
                          setOpen(false);
                        }}
                      >
                        <span
                          className="places-menu-dot"
                          style={{
                            background:
                              poi.kind === "hobby" ? "#7f9b66" : "#9370a8",
                          }}
                          aria-hidden="true"
                        />
                        <span className="places-menu-text">
                          <span className="places-menu-short">{poi.label}</span>
                          <span className="places-menu-full">
                            {poi.kind === "hobby"
                              ? "In the garden"
                              : "In the cottage"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
