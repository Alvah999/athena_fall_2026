import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="wordmark" aria-label="KHUSLEN home">
          KHUSLEN<span className="wordmark-dot">.</span>
        </Link>
      </div>
    </header>
  );
}
