import type { EvidenceStatus } from "@/types/catalog";
import { PROJECTS } from "@/data/projects";
import type { Project } from "@/types/catalog";

export const EVIDENCE_LABELS: Record<EvidenceStatus, string> = {
  "live-verified": "Live · verified",
  "source-only": "Source only",
  "local-build-only": "Local build",
  "wireframe-only": "Case study",
};

export const EVIDENCE_NOTES: Record<EvidenceStatus, string> = {
  "live-verified": "Public demo checked and reachable.",
  "source-only": "Public source; no public deployment.",
  "local-build-only": "Runs locally; not publicly released.",
  "wireframe-only": "Documented walkthrough in this portfolio.",
};

export function getProject(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}

/** Internal links use the router; catalog URLs must stay well formed. */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href);
}
