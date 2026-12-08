import type { Metadata } from "next";
import MementosPreview from "@/components/mementos/MementosPreview";
import BackToJourney from "@/components/work/BackToJourney";
import { parseMementosTab } from "@/lib/mementos";

export const metadata: Metadata = {
  title: "MEMENTOS OS case study",
  description:
    "A prototype walkthrough of one assignment moving through Project, Task and Person views. Sample data; KHUSLEN is the sole developer.",
};

type Props = {
  searchParams: Promise<{ from?: string | string[] }>;
};

export default async function MementosCaseStudyPage({
  searchParams,
}: Props) {
  const params = await searchParams;
  const returnTab = parseMementosTab(params.from);

  return (
    <article className="case-study narrow">
      <BackToJourney tab={returnTab} />

      <p className="case-kicker">Case study 01 · prototype</p>
      <h1>MEMENTOS OS</h1>
      <p className="case-lede">
        One assignment, three views. A Project / Task / Person workspace
        prototype where the brief, its steps and its owner are the same record
        seen from different angles — not three copies that drift apart.
      </p>

      <div className="case-panel">
        <span>
          <strong>Role:</strong> product concept, interface design and
          prototype build by KHUSLEN, sole developer.
        </span>
        <span>
          <strong>UI/UX contribution:</strong>{" "}
          <span className="pending">
            name to be confirmed (placeholder)
          </span>
          .
        </span>
        <span>
          <strong>Status:</strong> coded walkthrough inside this portfolio.
          Sample data only; no accounts, live workspaces or personal records.
        </span>
        <span>
          <strong>Built with:</strong> React, Next.js, TypeScript and CSS.
        </span>
      </div>

      <figure className="case-figure">
        <MementosPreview tab="project" />
        <figcaption>
          Coded preview of the Project view. The same sample assignment
          (&ldquo;Field Notes: Night Market&rdquo;, FN-014) appears in the Task
          and Person views. Not a screenshot of a production system.
        </figcaption>
      </figure>

      <section className="case-section">
        <h2>The problem</h2>
        <p>
          Small teams often keep the brief in one tool, the checklist in a
          second and the owner in a third. Each copy has to be updated, and
          the versions quietly diverge. MEMENTOS OS starts from one
          assignment record and gives it three presentations.
        </p>
      </section>

      <section className="case-section">
        <h2>The three-view model</h2>
        <ol className="case-flow">
          <li>
            <strong>Project</strong> holds the brief, status and owner. It is
            the source of truth.
          </li>
          <li>
            <strong>Task</strong> reads the same record and adds the checklist
            and due date. Completing a step updates shared progress.
          </li>
          <li>
            <strong>Person</strong> groups the assignment under KHUSLEN and
            answers what that person is carrying, without inventing a second
            task list.
          </li>
        </ol>
      </section>

      <section className="case-section">
        <h2>What is real in the prototype</h2>
        <ul>
          <li>
            The synchronized preview and captions on the sketchbook page are
            built components, not static images.
          </li>
          <li>
            Tab state is reflected in the URL (<code>?tab=task</code>), with
            arrow-key navigation and a no-JS link fallback.
          </li>
          <li>
            The companion&apos;s gaze follows the active view when the
            sketchbook landing is reached with motion enabled.
          </li>
          <li>
            Returning from this case study restores the walkthrough tab and
            scroll position within a 30-minute session window.
          </li>
        </ul>
      </section>

      <section className="case-section">
        <h2>What is deliberately not claimed</h2>
        <ul>
          <li>No live database, authentication or persistence.</li>
          <li>
            No real projects or personal records. Every name, date and status
            is sample content.
          </li>
          <li>
            No claim that the UI/UX contribution was made by KHUSLEN. That
            credit remains a labelled placeholder until the name is supplied.
          </li>
          <li>
            No public product release. This is a review prototype, separate
            from any later launch.
          </li>
        </ul>
      </section>

      <section className="case-section">
        <h2>Next</h2>
        <p>
          The walkthrough continues in the sketchbook. Turning pages there
          moves between Project, Task and Person while the same assignment
          stays on screen.
        </p>
        <BackToJourney tab={returnTab} />
      </section>
    </article>
  );
}
