import SketchbookExperience from "@/components/journey/SketchbookExperience";
import { parseMementosTab } from "@/lib/mementos";
import { readPlainMode } from "@/lib/preferences";

type Props = {
  searchParams: Promise<{ tab?: string | string[] }>;
};

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const initialTab = parseMementosTab(params.tab);
  const plain = await readPlainMode();

  return <SketchbookExperience initialTab={initialTab} plain={plain} />;
}
