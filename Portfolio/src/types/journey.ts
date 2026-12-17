import type { DialogueGesture, DialogueReply } from "@/data/dialogue";
import type { MementosTab } from "@/lib/mementos";

/** Mutable number box shared between the scroll loop and the 3D scene. */
export type ProgressRef = { current: number };

export type JourneyTab = MementosTab;

/** Live conversation payload handed into the 3D guide. */
export type ActiveDialogue = {
  beatId: string;
  text: string;
  replies: DialogueReply[];
  gesture: DialogueGesture;
  isFollowUp: boolean;
};
