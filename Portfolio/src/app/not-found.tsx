import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found container">
      <div>
        <p className="kicker">404 · a torn page</p>
        <h1>This page is not in the sketchbook.</h1>
        <p>The kingdom is still here.</p>
        <div className="cover-actions" style={{ justifyContent: "center" }}>
          <Link className="btn btn-primary" href="/">
            Back to the sketchbook →
          </Link>
        </div>
      </div>
    </section>
  );
}
