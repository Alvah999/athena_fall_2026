import type { Metadata } from "next";
import ProjectIndex from "@/components/work/ProjectIndex";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Nine project entries with live demos, source links and evidence labels. External destinations were checked on 8 December 2026.",
};

export default function WorkPage() {
  return (
    <>
      <section className="page-head container">
        <p className="kicker">Project index</p>
        <h1>Work, with the evidence attached.</h1>
        <p>
          Nine projects, ordered from most to least publicly verifiable.
          Every card names what can be checked, what is demo-only and what
          stays private. A live link is not a claim of production use.
        </p>
      </section>
      <div className="container">
        <ProjectIndex />
      </div>
    </>
  );
}
