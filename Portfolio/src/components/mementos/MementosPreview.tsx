import { MEMENTOS_VIEWS } from "@/data/mementos";
import type { MementosTab } from "@/lib/mementos";

type Props = { tab: MementosTab };

export default function MementosPreview({ tab }: Props) {
  const view = MEMENTOS_VIEWS[tab];
  const preview = view.preview;

  return (
    <div
      className="preview-window"
      role="img"
      aria-label={`Coded MEMENTOS mock-up of the ${view.label} view for one assignment, ${preview.projectName}`}
    >
      <div className="preview-chrome" aria-hidden="true">
        <span />
        <span />
        <span />
        <em>MEMENTOS OS · {view.label.toLowerCase()}</em>
      </div>
      <div className="preview-app" aria-hidden="true">
        <div className="preview-sidebar">
          <span className="side-logo" />
          <span className="side-item" />
          <span className="side-item short" />
          <span className="side-item" />
          <span className="side-item short" />
        </div>
        <div className="preview-main">
          <div className="preview-search">Search projects, tasks, people…</div>

          {tab === "project" && (
            <div className="preview-cards">
              {preview.cards.map((card) => (
                <div className="preview-card" key={card.name}>
                  <strong>{card.name}</strong>
                  <span className="bar" />
                  <span className="bar short" />
                  <span className="pill">{card.tag}</span>
                </div>
              ))}
            </div>
          )}

          {tab === "task" && (
            <div className="preview-task">
              <h4>{preview.taskTitle}</h4>
              <span>
                {preview.taskProject} · {preview.taskDue}
              </span>
              {preview.taskSteps.map((step) => (
                <div className="task-row" key={step.label}>
                  <span className={`check${step.done ? " done" : ""}`} />
                  <span>{step.label}</span>
                </div>
              ))}
            </div>
          )}

          {tab === "person" && (
            <div className="preview-person">
              <div className="preview-person-top">
                <span className="avatar">{preview.personInitials}</span>
                <div className="meta">
                  <h4>{preview.personName}</h4>
                  <span>{preview.personRole}</span>
                </div>
              </div>
              <span>{preview.personNote}</span>
              <div className="task-row">
                <span className="check done" />
                <span>{preview.projectName}</span>
              </div>
              <div className="task-row">
                <span className="check" />
                <span>{preview.taskTitle}</span>
              </div>
            </div>
          )}

          {tab === "project" && (
            <div className="preview-task">
              <h4>{preview.projectName}</h4>
              <span>
                {preview.projectCode} · {preview.projectStatus}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
