import type { Metadata } from "next";
import SketchbookExperience from "@/components/journey/SketchbookExperience";
import { parseMementosTab } from "@/lib/mementos";
import { readPlainMode } from "@/lib/preferences";

export const metadata: Metadata = {
  title: "Sketchbook",
  description:
    "The scroll-driven sketchbook opening: Mini K rises from the cover, follows a plum thread and lands on the project index and MEMENTOS OS walkthrough.",
};

type Props = {
  searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function SketchbookPage({ searchParams }: Props) {
  const params = await searchParams;
  const initialTab = parseMementosTab(params.tab);
  const plain = await readPlainMode();

  return (
    <SketchbookExperience initialTab={initialTab} plain={plain} />
  );
}
