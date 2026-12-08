import Link from "next/link";
import EvidenceBadge from "@/components/work/EvidenceBadge";
import { isExternalHref } from "@/lib/catalog";
import type { Project } from "@/types/catalog";

type Props = {
  project: Project;
  index: number;
};

export default function ProjectCard({ project, index }: Props) {
  const number = String(index + 1).padStart(2, "0");

  return (
    <li className="project-card">
      <p className="project-num" aria-hidden="true">
        {number}
      </p>

      <div>
        <h2 className="project-title">{project.title}</h2>
        <p className="project-subtitle">{project.subtitle}</p>
        <p className="project-purpose">{project.purpose}</p>

        <ul className="tech-chips" aria-label="Technologies">
          {project.technologies.map((technology) => (
            <li className="chip" key={technology}>
              {technology}
            </li>
          ))}
        </ul>

        <div className="project-links">
          {project.links.length === 0 ? (
            <span className="project-note">
              Not publicly released. This build stays local during
              prototype review.
            </span>
          ) : (
            project.links.map((link) =>
              isExternalHref(link.href) ? (
                <a
                  className="project-link"
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label} ↗
                </a>
              ) : (
                <Link className="project-link" key={link.href} href={link.href}>
                  {link.label} →
                </Link>
              ),
            )
          )}
        </div>

        {project.confidentiality ? (
          <p className="project-note">{project.confidentiality}</p>
        ) : null}

        {project.notes ? (
          <p className="project-note">{project.notes}</p>
        ) : null}
      </div>

      <div className="project-side">
        <div
          className="project-plate"
          style={{ backgroundColor: project.accent }}
          aria-hidden="true"
        >
          {project.plateMark}
        </div>
        <EvidenceBadge evidence={project.evidence} />
      </div>
    </li>
  );
}
