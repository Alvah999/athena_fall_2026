import SketchbookExperience from "@/components/journey/SketchbookExperience";
import { readPlainMode } from "@/lib/preferences";

export default async function HomePage() {
  const plain = await readPlainMode();

  return <SketchbookExperience plain={plain} />;
}
