import Link from "next/link";
import CoverBook from "@/components/cover/CoverBook";

export default function HomePage() {
  return (
    <section className="container cover">
      <div className="cover-copy">
        <p className="cover-kicker hand">Beyond the Sketchbook</p>
        <h1>A small guide, a lavender book, and the work inside.</h1>
        <p className="cover-intro">
          KHUSLEN&apos;s portfolio opens as a sketchbook. Mini K peeks out of
          the cover, turns the pages and lands on a project index with the
          evidence attached. The first walkthrough is MEMENTOS OS, a
          Project / Task / Person prototype shown with sample data.
        </p>
        <div className="cover-actions">
          <Link className="btn btn-primary" href="/sketchbook">
            Open the sketchbook →
          </Link>
          <Link className="btn btn-secondary" href="/work">
            View project index
          </Link>
        </div>
        <p className="cover-footnote">
          Prototype for review. Public release is a separate step. Live
          project links were checked on 8 December 2026; placeholder assets
          and demo data are labelled.{" "}
          <Link href="/work/mementos-os">Read the MEMENTOS case study</Link>.
        </p>
      </div>
      <CoverBook />
    </section>
  );
}
