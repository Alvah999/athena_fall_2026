import Link from "next/link";

type Props = { plain: boolean };

export default function SiteFooter({ plain }: Props) {
  return (
    <footer className="site-footer">
      <div className="footer-inner container">
        <span>
          KHUSLEN · Beyond the Sketchbook ·{" "}
          {plain ? "plain version" : "prototype"}
        </span>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/work">Work</Link>
          <Link href="/sketchbook">Sketchbook</Link>
          <a
            href="https://github.com/Alvah999"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </nav>
        <p className="footer-note">
          Demo content is labelled. Live project links were checked on 8 Dec
          2026. MEMENTOS OS is a prototype with sample data.
        </p>
      </div>
    </footer>
  );
}
