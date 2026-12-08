import ProjectCard from "@/components/work/ProjectCard";
import { PROJECTS } from "@/data/projects";

export default function ProjectIndex() {
  return (
    <>
      <p className="index-note">
        Each entry says how it can be checked. Live links were opened and
        returned HTTP 200 on 8 December 2026; demo data, placeholder assets
        and restricted work are labelled on the card.
      </p>
      <ol className="project-list">
        {PROJECTS.map((project, index) => (
          <ProjectCard
            key={project.slug}
            project={project}
            index={index}
          />
        ))}
      </ol>
    </>
  );
}
