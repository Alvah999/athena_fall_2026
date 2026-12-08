import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found container">
      <div>
        <p className="kicker">404 · a torn page</p>
        <h1>This page is not in the sketchbook.</h1>
        <p>
          The cover, the project index and the MEMENTOS walkthrough are still
          here.
        </p>
        <div className="cover-actions" style={{ justifyContent: "center" }}>
          <Link className="btn btn-primary" href="/sketchbook">
            Back to the sketchbook →
          </Link>
          <Link className="btn btn-secondary" href="/work">
            View project index
          </Link>
        </div>
      </div>
    </section>
  );
}
