/**
 * Owner-approved profile facts for the KHUSLEN.exe desktop.
 *
 * Only facts the owner supplied are recorded here. No invented percentages,
 * durations, certifications, contact details or photographs. Work items are
 * derived from the public subset of `src/data/projects.ts`; AKA OS and Virtual
 * Gallery are excluded by construction.
 */

import { PROJECTS } from "@/data/projects";

export type ProfileFact = {
  label: string;
  value: string;
};

export const PROFILE = {
  name: "KHUSLEN",
  education: [
    { label: "Degree", value: "Bachelor's degree in Network Engineering" },
    { label: "Chinese", value: "HSK 5" },
  ] satisfies ProfileFact[],
  roles: ["English teacher", "Freelancer"],
  /** What she says she has built, in the owner's own summary. */
  built: [
    "E-commerce sites",
    "Business management systems",
    "Interactive educational experiences",
    "3D websites",
    "Software automation",
  ],
  /** Tools evidenced by the owner's summary and the public project catalog. */
  skills: [
    "JavaScript",
    "Python",
    "Node.js",
    "React",
    "Next.js",
    "TypeScript",
    "Three.js",
    "React Three Fiber",
    "HTML",
    "CSS",
    "Tailwind CSS",
    "Vite",
  ],
  /** Every claim in the Work tab comes from here, never from invented copy. */
  work: PROJECTS.filter(
    (project) =>
      project.slug !== "aka-os" &&
      project.slug !== "virtual-gallery" &&
      // Round 3 removes MEMENTOS from the public kingdom entirely, so its
      // retired case-study link is never presented in the study desktop.
      project.slug !== "mementos-os" &&
      !project.confidentiality,
  ),
} as const;
