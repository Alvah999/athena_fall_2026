export type EvidenceStatus =
  | "live-verified"
  | "source-only"
  | "local-build-only"
  | "wireframe-only";

export type ProjectLinkKind = "live" | "source" | "case-study";

export type ProjectLink = {
  kind: ProjectLinkKind;
  href: string;
  label: string;
  /** ISO date the destination was last checked, when applicable. */
  verifiedAt?: string;
  external?: boolean;
};

export type Project = {
  slug: string;
  title: string;
  subtitle: string;
  purpose: string;
  contribution: string;
  status: string;
  evidence: EvidenceStatus;
  technologies: string[];
  links: ProjectLink[];
  accent: string;
  plateMark: string;
  confidentiality?: string;
  notes?: string;
};
