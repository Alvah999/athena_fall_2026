import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner container">
        <span>KHUSLEN&apos;S KINGDOM · a sketchbook made world · prototype</span>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/">Sketchbook</Link>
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
          2026.
        </p>
      </div>
    </footer>
  );
}
