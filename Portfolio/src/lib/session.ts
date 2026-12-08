import {
  SNAPSHOT_KEY,
  SNAPSHOT_MAX_AGE_MS,
} from "@/lib/constants";
import { isMementosTab, type MementosTab } from "@/lib/mementos";

export type JourneySnapshot = {
  tab: MementosTab;
  scrollY: number;
  progress: number;
  savedAt: number;
};

export function saveJourneySnapshot(
  input: Omit<JourneySnapshot, "savedAt">,
): void {
  if (typeof window === "undefined") return;
  try {
    const snapshot: JourneySnapshot = { ...input, savedAt: Date.now() };
    window.sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
}

export function readJourneySnapshot(): JourneySnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Partial<JourneySnapshot>;
    if (!isMementosTab(candidate.tab)) return null;
    if (typeof candidate.savedAt !== "number") return null;
    if (Date.now() - candidate.savedAt > SNAPSHOT_MAX_AGE_MS) return null;
    return {
      tab: candidate.tab,
      scrollY:
        typeof candidate.scrollY === "number" ? candidate.scrollY : 0,
      progress:
        typeof candidate.progress === "number" ? candidate.progress : 0,
      savedAt: candidate.savedAt,
    };
  } catch {
    return null;
  }
}
