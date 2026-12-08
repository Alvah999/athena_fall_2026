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
  applicationName: "Beyond the Sketchbook",
  authors: [{ name: "KHUSLEN" }],
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const plain = await readPlainMode();

  return (
    <html lang="en" data-plain={plain ? "true" : undefined}>
      <body>
        <a className="visually-hidden" href="#main">
          Skip to content
        </a>
        <SiteHeader plain={plain} />
        {plain ? (
          <p className="plain-banner" role="status">
            Plain version is on. Motion, the 3D scene and the scroll journey
            are paused; project links and the MEMENTOS walkthrough still work.
          </p>
        ) : null}
        <main id="main">{children}</main>
        <SiteFooter plain={plain} />
      </body>
    </html>
  );
}
