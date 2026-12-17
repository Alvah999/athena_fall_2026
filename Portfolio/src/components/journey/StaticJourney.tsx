import ChaptersStatic from "@/components/journey/ChaptersStatic";
import { LANDMARKS } from "@/data/landmarks";
import { getProject, isExternalHref } from "@/lib/catalog";

/** The public link for a landmark, if the catalog has a live site. */
function liveHrefFor(slug: string): string | null {
  const project = getProject(slug);
  if (!project) return null;
  const live = project.links.find(
    (link) => link.kind === "live" && isExternalHref(link.href),
  );
  return live?.href ?? null;
}

type Props = {
  heading: string;
  notice: string;
};

/**
 * The written journey. It is the honest rendering when the animated one cannot
 * run: reduced motion, or JavaScript disabled. It uses only server-safe data,
 * so it can be rendered inside the no-JS fallback without hydration.
 */
export default function StaticJourney({ heading, notice }: Props) {
  return (
    <section className="static-journey container">
      <p className="kicker">The sketchbook</p>
      <h1>{heading}</h1>
      <p className="notice">{notice}</p>
      <p>
        KHUSLEN&apos;S KINGDOM follows Mini KHUSLEN, a small guide drawn from a
        lavender sketchbook, from the cover through her kingdom.
      </p>
      <ChaptersStatic />
      <div className="cover-actions">
        <ul className="static-project-doors">
          {LANDMARKS.map((landmark) => {
            const href = liveHrefFor(landmark.slug);
            return (
              <li key={landmark.id}>
                {href ? (
                  <a
                    className="btn btn-secondary"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {landmark.name} ↗
                  </a>
                ) : (
                  <span className="btn btn-secondary" aria-disabled="true">
                    {landmark.name}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
