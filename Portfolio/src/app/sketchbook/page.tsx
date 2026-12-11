import type { Metadata } from "next";
import SketchbookExperience from "@/components/journey/SketchbookExperience";
import { readPlainMode } from "@/lib/preferences";

export const metadata: Metadata = {
  title: "Sketchbook",
  description:
    "KHUSLEN'S KINGDOM: a scroll-driven story that opens in a bedroom, falls through a lavender sketchbook, tours the project buildings and ends at a campfire.",
};

export default async function SketchbookPage() {
  const plain = await readPlainMode();

  return <SketchbookExperience plain={plain} />;
}
