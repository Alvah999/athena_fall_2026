import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { SITE } from "@/lib/constants";
import { readPlainMode } from "@/lib/preferences";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: SITE.title,
    template: "%s — KHUSLEN",
  },
  description: SITE.description,
  applicationName: "KHUSLEN'S KINGDOM",
  authors: [{ name: "KHUSLEN" }],
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const plain = await readPlainMode();

  // The pre-paint script below sets data-motion before hydration to match the
  // user's media query. The server cannot know that preference, so it emits
  // the same default the script falls back to and lets React skip the
  // attribute diff for this element.
  return (
    <html
      lang="en"
      data-plain={plain ? "true" : undefined}
      data-motion="full"
      suppressHydrationWarning
    >
      <body>
        {/*
          Runs before hydration/paint so CSS and the 3D shell agree on motion
          preference from the very first frame. Keep the payload static.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var q=window.matchMedia('(prefers-reduced-motion: reduce)');document.documentElement.dataset.motion=q.matches?'reduced':'full';}catch(e){document.documentElement.dataset.motion='full';}})();",
          }}
        />
        <a className="visually-hidden" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        {plain ? (
          <div className="plain-banner">
            <p role="status">
              The motion-free version is on. The 3D scene and scroll journey
              are paused; every chapter and project door still works.
            </p>
          </div>
        ) : null}
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
