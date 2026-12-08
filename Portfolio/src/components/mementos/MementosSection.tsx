"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent } from "react";
import MementosPreview from "@/components/mementos/MementosPreview";
import { MEMENTOS_VIEWS } from "@/data/mementos";
import {
  MEMENTOS_TABS,
  MEMENTOS_TAB_LABELS,
  type MementosTab,
} from "@/lib/mementos";

type Props = {
  activeTab: MementosTab;
  onTabChange: (tab: MementosTab) => void;
  onCaseStudyClick?: () => void;
};

export default function MementosSection({
  activeTab,
  onTabChange,
  onCaseStudyClick,
}: Props) {
  const tabRefs = useRef<Record<MementosTab, HTMLAnchorElement | null>>({
    project: null,
    task: null,
    person: null,
  });

  function select(tab: MementosTab, moveFocus = false) {
    onTabChange(tab);
    if (moveFocus) {
      requestAnimationFrame(() => tabRefs.current[tab]?.focus());
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = MEMENTOS_TABS.indexOf(activeTab);
    let next = current;

    if (event.key === "ArrowRight") next = (current + 1) % MEMENTOS_TABS.length;
    else if (event.key === "ArrowLeft")
      next = (current - 1 + MEMENTOS_TABS.length) % MEMENTOS_TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = MEMENTOS_TABS.length - 1;
    else return;

    event.preventDefault();
    select(MEMENTOS_TABS[next], true);
  }

  return (
    <section
      className="mementos"
      id="mementos"
      aria-labelledby="mementos-heading"
    >
      <div className="container mementos-grid">
        <p className="index-ribbon" aria-hidden="true">
          Index
        </p>
        <div>
          <div className="mementos-head">
            <p className="kicker">Case study 01 · prototype</p>
            <h2 id="mementos-heading">MEMENTOS OS</h2>
            <p className="hand">one assignment, three views</p>
          </div>

          <div
            className="mementos-tabs"
            role="tablist"
            aria-label="MEMENTOS views"
            onKeyDown={handleKeyDown}
          >
            {MEMENTOS_TABS.map((tab) => (
              <a
                key={tab}
                ref={(node) => {
                  tabRefs.current[tab] = node;
                }}
                id={`tab-${tab}`}
                className="tab"
                role="tab"
                href={`?tab=${tab}#mementos`}
                aria-selected={activeTab === tab}
                aria-controls={`panel-${tab}`}
                tabIndex={activeTab === tab ? 0 : -1}
                onClick={(event) => {
                  event.preventDefault();
                  select(tab);
                }}
              >
                {MEMENTOS_TAB_LABELS[tab]}
              </a>
            ))}
          </div>

          <div className="mementos-body">
            {MEMENTOS_TABS.map((tab) => {
              const view = MEMENTOS_VIEWS[tab];
              return (
                <div
                  key={tab}
                  className="mementos-panel"
                  id={`panel-${tab}`}
                  role="tabpanel"
                  aria-labelledby={`tab-${tab}`}
                  hidden={activeTab !== tab}
                  tabIndex={0}
                >
                  <MementosPreview tab={tab} />
                  <div className="caption-card" aria-live="polite">
                    <p className="kicker">{view.kicker}</p>
                    <h3>{view.caption.title}</h3>
                    <p>{view.caption.body}</p>
                    <div className="caption-meta">
                      <span>
                        <strong>{view.caption.detail}</strong>
                      </span>
                      <span>{view.body}</span>
                    </div>
                    <Link
                      href={`/work/mementos-os?from=${activeTab}`}
                      className="btn btn-secondary btn-small"
                      onClick={onCaseStudyClick}
                    >
                      Read case study →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="credits">
            <p>
              <strong>MEMENTOS OS prototype</strong> — concept, interface and
              build by KHUSLEN, sole developer.
            </p>
            <p>
              UI/UX contribution:{" "}
              <span className="pending">
                name to be confirmed (placeholder)
              </span>
              .
            </p>
            <p className="fine">
              Sample workspace data only. No live accounts, real projects or
              personal records are shown.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
