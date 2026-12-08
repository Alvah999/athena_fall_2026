export const MEMENTOS_TABS = ["project", "task", "person"] as const;

export type MementosTab = (typeof MEMENTOS_TABS)[number];

export function isMementosTab(value: unknown): value is MementosTab {
  return (
    typeof value === "string" &&
    (MEMENTOS_TABS as readonly string[]).includes(value)
  );
}

export function parseMementosTab(
  value: string | string[] | undefined,
): MementosTab {
  const first = Array.isArray(value) ? value[0] : value;
  return isMementosTab(first) ? first : "project";
}

export const MEMENTOS_TAB_LABELS: Record<MementosTab, string> = {
  project: "Project",
  task: "Task",
  person: "Person",
};
