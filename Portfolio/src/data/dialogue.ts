/**
 * Scroll-driven conversation script for Mini KHUSLEN.
 *
 * Lines are narrative flavour only. Project facts still come exclusively from
 * `projects.ts` via landmark/catalog lookups — never invent bio, contact or
 * education here. Idle beats fire only when scroll has settled.
 */

import type { HobbyPoiId } from "@/data/hobbies";
import type { LandmarkId } from "@/data/landmarks";

export type DialogueGesture = "none" | "lookback" | "wave" | "tap";

export type DialogueReply = {
  id: string;
  label: string;
  /** Her follow-up after the visitor taps a reply. */
  herResponse: string;
};

export type DialogueBeat = {
  id: string;
  from: number;
  to: number;
  line: string;
  replies?: DialogueReply[];
  gesture?: DialogueGesture;
  kind: "story" | "landmark" | "poi" | "idle";
  landmarkId?: LandmarkId;
  poiId?: HobbyPoiId;
  /** Only considered while the visitor has stopped scrolling. */
  requiresIdle?: boolean;
  /** Higher wins when windows overlap. */
  priority: number;
};

export type DialogueContext = {
  progress: number;
  scrollStopped: boolean;
  selectedPoi: HobbyPoiId | null;
  /** Beats the visitor dismissed or finished via reply. */
  dismissed: ReadonlySet<string>;
  /** Active visitor reply within the current beat, if any. */
  replyId: string | null;
  /** Capture mode: never show idle-only chatter. */
  capture?: boolean;
};

export type ResolvedDialogue = {
  beat: DialogueBeat;
  text: string;
  replies: DialogueReply[];
  gesture: DialogueGesture;
  /** True when showing a follow-up after a visitor reply. */
  isFollowUp: boolean;
};

export const DIALOGUE_BEATS: DialogueBeat[] = [
  // —— Story spine ——
  {
    id: "bedroom-notice",
    from: 0.02,
    to: 0.078,
    line: "…You're staring at my desk. Rude.",
    kind: "story",
    gesture: "none",
    priority: 10,
    replies: [
      {
        id: "sorry",
        label: "Sorry — it looked inviting.",
        herResponse: "Hmph. Fine. Keep scrolling.",
      },
      {
        id: "curious",
        label: "What's in the book?",
        herResponse: "Wouldn't you like to know.",
      },
    ],
  },
  {
    id: "opening-greeting",
    from: 0.085,
    to: 0.175,
    line: "Oh. You're here.",
    kind: "story",
    gesture: "lookback",
    priority: 20,
    replies: [
      {
        id: "hi",
        label: "Hi!",
        herResponse: "Don't get used to it.",
      },
      {
        id: "wave-back",
        label: "I knocked… sort of.",
        herResponse: "The cover doesn't have a doorbell. Come on.",
      },
    ],
  },
  {
    id: "descent-follow",
    from: 0.185,
    to: 0.34,
    line: "Well? Follow me.",
    kind: "story",
    gesture: "lookback",
    priority: 20,
    replies: [
      {
        id: "lead",
        label: "Lead the way.",
        herResponse: "Obviously. Try to keep up.",
      },
      {
        id: "kingdom",
        label: "Is this your whole kingdom?",
        herResponse: "It's a village. Don't inflate my ego.",
      },
    ],
  },
  {
    id: "garden-aside",
    from: 0.655,
    to: 0.775,
    line: "I do have a life outside coding, you know.",
    kind: "story",
    gesture: "none",
    priority: 25,
    replies: [
      {
        id: "believe",
        label: "I believe you.",
        herResponse: "Good. The bees are better company anyway.",
      },
      {
        id: "prove",
        label: "Prove it.",
        herResponse: "Chess. Books. Music. Pick one — carefully.",
      },
    ],
  },
  {
    id: "studio-warning",
    from: 0.785,
    to: 0.855,
    line: "Don't touch anything.",
    kind: "story",
    gesture: "tap",
    priority: 25,
    replies: [
      {
        id: "hands-off",
        label: "Hands off. Got it.",
        herResponse: "…You can look. Briefly.",
      },
      {
        id: "tempted",
        label: "What if I poke the globe?",
        herResponse: "Then I will pretend I don't know you.",
      },
    ],
  },
  {
    id: "campfire-farewell",
    from: 0.855,
    to: 0.915,
    line: "Sit by the fire a second. Or don't. Not that I care.",
    kind: "story",
    gesture: "wave",
    priority: 30,
    replies: [
      {
        id: "sit",
        label: "I'll sit.",
        herResponse: "Come back sometime. Not that I care.",
      },
      {
        id: "stand",
        label: "I'll stand, thanks.",
        herResponse: "Suit yourself. The book still closes either way.",
      },
    ],
  },
  {
    id: "closing-wave",
    from: 0.918,
    to: 0.965,
    line: "Come back sometime. Not that I care.",
    kind: "story",
    gesture: "wave",
    priority: 28,
  },

  // —— Landmark intros (catalog-safe; invite clicking the building) ——
  {
    id: "lm-mementos",
    from: 0.35,
    to: 0.43,
    line: "Guild HQ — MEMENTOS OS. One assignment, three views. Tap the hall if you insist on details.",
    kind: "landmark",
    landmarkId: "mementos",
    gesture: "lookback",
    priority: 40,
    replies: [
      {
        id: "open",
        label: "Tell me more.",
        herResponse: "Open the hall. I'm not repeating myself.",
      },
    ],
  },
  {
    id: "lm-shops",
    from: 0.44,
    to: 0.51,
    line: "Shop row: Унана, LOUVE, FORMA. Clothes, beauty, coffee. Pick a door — I won't hold your hand.",
    kind: "landmark",
    landmarkId: "unana",
    gesture: "none",
    priority: 40,
    replies: [
      {
        id: "browse",
        label: "Which one's your favourite?",
        herResponse: "I'm not answering that. Try them yourself.",
      },
    ],
  },
  {
    id: "lm-lane",
    from: 0.515,
    to: 0.62,
    line: "Upper lane: MONAD's maps, SOLARIS's stars, and a horse that likes me. Coincidence.",
    kind: "landmark",
    landmarkId: "solaris",
    gesture: "lookback",
    priority: 40,
    replies: [
      {
        id: "horse",
        label: "The horse likes you?",
        herResponse: "…Allegedly. Don't make it weird.",
      },
    ],
  },

  // —— Idle reactions (scroll stopped) ——
  {
    id: "idle-tour",
    from: 0.3,
    to: 0.64,
    line: "Hello? The street doesn't walk itself.",
    kind: "idle",
    requiresIdle: true,
    gesture: "lookback",
    priority: 15,
    replies: [
      {
        id: "coming",
        label: "Coming!",
        herResponse: "Took you long enough.",
      },
    ],
  },
  {
    id: "idle-garden",
    from: 0.65,
    to: 0.78,
    line: "The bees are more patient than I am.",
    kind: "idle",
    requiresIdle: true,
    gesture: "tap",
    priority: 15,
  },
  {
    id: "idle-fire",
    from: 0.84,
    to: 0.91,
    line: "…Still here? Fine. The fire's nice.",
    kind: "idle",
    requiresIdle: true,
    gesture: "lookback",
    priority: 18,
  },
];

function inWindow(progress: number, from: number, to: number): boolean {
  return progress >= from && progress < to;
}

/**
 * Pure resolver: highest-priority eligible beat wins. Follow-up text replaces
 * the line when a reply is active for that beat.
 */
export function resolveDialogue(ctx: DialogueContext): ResolvedDialogue | null {
  const { progress, scrollStopped, dismissed, replyId, capture } = ctx;

  let best: DialogueBeat | null = null;
  for (const beat of DIALOGUE_BEATS) {
    if (dismissed.has(beat.id)) continue;
    if (!inWindow(progress, beat.from, beat.to)) continue;
    if (beat.requiresIdle) {
      if (capture || !scrollStopped) continue;
    }
    if (!best || beat.priority > best.priority) best = beat;
  }

  if (!best) return null;

  const reply = best.replies?.find((entry) => entry.id === replyId) ?? null;
  return {
    beat: best,
    text: reply ? reply.herResponse : best.line,
    replies: reply ? [] : (best.replies ?? []),
    gesture: best.gesture ?? "none",
    isFollowUp: Boolean(reply),
  };
}

/** Landmark reaction lines reused when a Places launch happens mid-tour. */
export function landmarkLaunchLine(id: LandmarkId): string {
  switch (id) {
    case "mementos":
      return "Guild business. Try not to break the prototype.";
    case "unana":
      return "Lavender and tiny coats. Don't wrinkle anything.";
    case "louve":
      return "Rose and bergamot. Behave.";
    case "forma":
      return "Coffee. I'm not buying.";
    case "monad":
      return "Maps upside-down first — then you fix them.";
    case "solaris":
      return "Count the brass rings if you must.";
    case "talyn":
      return "She's friendly. You're on notice.";
    default:
      return "Fine. Go look.";
  }
}
