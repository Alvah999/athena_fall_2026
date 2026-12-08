import Link from "next/link";
import PlainModeToggle from "@/components/site/PlainModeToggle";

type Props = { plain: boolean };

export default function SiteHeader({ plain }: Props) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="wordmark" aria-label="KHUSLEN home">
          KHUSLEN<span className="wordmark-dot">.</span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary">
          <Link href="/work">Work</Link>
          <Link href="/sketchbook">Sketchbook</Link>
          <PlainModeToggle plain={plain} />
        </nav>

        <details className="mobile-menu">
          <summary aria-label="Open menu">Menu</summary>
          <nav aria-label="Mobile">
            <Link href="/work">Work</Link>
            <Link href="/sketchbook">Sketchbook</Link>
            <PlainModeToggle plain={plain} />
          </nav>
        </details>
      </div>
    </header>
  );
}
