import Link from "next/link";
import type { MementosTab } from "@/lib/mementos";

export default function BackToJourney({
  tab = "project",
}: {
  tab?: MementosTab;
}) {
  return (
    <Link
      className="project-link back-link"
      href={`/sketchbook?tab=${tab}#mementos`}
    >
      ← Back to the sketchbook
    </Link>
  );
}
