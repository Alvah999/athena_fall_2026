/**
 * English copy for KHUSLEN'S KINGDOM.
 *
 * Strings live here so a future locale can add a sibling module without
 * touching scene or timeline code. Project sentences paraphrase
 * `src/data/projects.ts` — nothing invents bio, contact or credentials.
 */

export type ChapterCopy = {
  id: string;
  threshold: number;
  kicker: string;
  title: string;
  body: string;
  dialogue?: string;
  speaker?: string;
};

export const CHAPTER_COPY: ChapterCopy[] = [
  {
    id: "bedroom",
    threshold: 0,
    kicker: "Prologue",
    title: "The book on the desk",
    body: "Morning light across a real bedroom. Curtains breathe, dust turns in the air, and a lavender book waits on the desk. A small figure swings her legs on the cover and looks up.",
    dialogue: "Oh, a visitor? I wasn't expecting anyone today.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "into-the-kingdom",
    threshold: 0.08,
    kicker: "The cover opens",
    title: "Come on!",
    body: "She stands, stretches, and jumps into the physically opening book. Magical particles assemble mountains, waterfalls, roofs and flower fields as the bedroom falls away.",
    dialogue: "Come on! The kingdom is just through here.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "descent",
    threshold: 0.15,
    kicker: "Arrival",
    title: "Over the alpine ridge",
    body: "A seamless aerial descent over alpine mountains, waterfalls, forests and flower fields. She lands on the lane and welcomes the visitor into the village.",
    dialogue: "Well? Try to keep up.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "unana",
    threshold: 0.25,
    kicker: "Chapter one",
    title: "Унана",
    body: "A children's fashion storefront in lavender: editorial opening, fabric-inspired layout, variant cart, wishlist and size finder. Checkout is a demonstration and takes no payment.",
    dialogue: "Small clothes, big imagination. The curtain is the door.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "louve",
    threshold: 0.31,
    kicker: "Chapter two",
    title: "LOUVE",
    body: "A luxury beauty storefront in burgundy and rose, with shade selection, guest wishlist and cart, a gift builder and a beauty quiz. Checkout confirms that no real order is placed.",
    dialogue: "Rose petals everywhere. Everything here is allowed to be a little dramatic.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "forma",
    threshold: 0.37,
    kicker: "Chapter three",
    title: "FORMA",
    body: "A one-page coffee shop site for Ulaanbaatar: warm espresso and cream, rounded type, a menu teaser and visit details. Menu and hours are prototype copy until the shop confirms them.",
    dialogue: "Steam on the café door. We can stop for coffee. I won't tell anyone.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "monad",
    threshold: 0.43,
    kicker: "Chapter four",
    title: "MONAD",
    body: "An expedition site for Western Mongolia: a procedurally shaded globe, a stylised Land Cruiser, four seasons, three routes and a twelve-stop map. Itinerary and prices are illustrative.",
    dialogue: "The map unfolds if you ask nicely. Every trip starts as a line.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "solaris",
    threshold: 0.48,
    kicker: "Chapter five",
    title: "SOLARIS",
    body: "An interactive solar system explorer in Mongolian, with orbit and focus controls, planet facts, comparison tools and a quiz. Visual sizes and distances are not to scale.",
    dialogue: "Don't bump the telescope. I like knowing what's out there.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "talyn",
    threshold: 0.54,
    kicker: "Chapter six",
    title: "ТАЛЫН ТУУРАЙ",
    body: "A browser horse-racing milestone: orbit inspection, gait crossfades, skeleton and wireframe views. It is a development candidate, not verified Mongolian anatomy.",
    dialogue: "Stable gates, patient horse. This is the quiet part of the kingdom.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "forest",
    threshold: 0.6,
    kicker: "Detour",
    title: "Forest adventure",
    body: "A running path through butterflies, a wooden bridge, wildlife, a stream and a hidden waterfall. The village roofs fall behind for a moment.",
    dialogue: "Keep up. The path gets prettier when you stop asking questions.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "cottage",
    threshold: 0.7,
    kicker: "Home stretch",
    title: "Cottage and garden",
    body: "A cozy cottage and garden where chess, boxing, dancing, badminton, series, running, reading, music and animals live through her actions — never as a dashboard of invented claims.",
    dialogue: "I do have a life outside coding, you know. Don't touch anything.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "campfire",
    threshold: 0.85,
    kicker: "Farewell",
    title: "Hilltop campfire",
    body: "Sunset on a hill overlooking the glowing kingdom. Stars and fireflies gather while a peaceful farewell conversation settles in.",
    dialogue: "You can stay a minute. Not that I care.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "closing",
    threshold: 0.95,
    kicker: "Epilogue",
    title: "The book closes",
    body: "A goodbye wave, an aerial ascent, the kingdom folding into the pages, and the cover closing until the exact opening composition returns. Replay starts again without a reload.",
    dialogue: "Come back sometime. Not that I care.",
    speaker: "Mini KHUSLEN",
  },
];

export const BUBBLE_COPY = {
  speaker: "Mini KHUSLEN",
  greeting: "Oh, a visitor? I wasn't expecting anyone today.",
  askName: "What's your name?",
  nameAccepted: (name: string) => `Nice to meet you, ${name}. Try to keep up.`,
  nameSkipped: "No name? Fine. I'll just call you Visitor.",
  idle5: "…Still here?",
  idle15: "Are you waiting for me to say something?",
  idle30: "What's the matter? The story only moves if you do.",
  click: [
    "Yes? I'm standing right here.",
    "Don't poke me. I'm working.",
    "You're still here. Good.",
  ],
  guidance: [
    "Scroll and the story moves. That's the whole trick.",
    "Keep going. The good part is ahead.",
  ],
  welcomeBack: "You came back. I noticed. Barely.",
  dismiss: "Dismiss the greeting",
} as const;

export const NAME_COPY = {
  label: "Your name (optional)",
  placeholder: "Visitor",
  submit: "Continue",
  skip: "Continue without a name",
  hint: "Kept only in this tab and forgotten when you close it.",
} as const;

export const HUD_COPY = {
  wordmark: "KHUSLEN'S KINGDOM",
  journeyLabel: "Beyond the Sketchbook — KHUSLEN'S KINGDOM",
  chapters: "Chapters",
  places: "Places",
  compass: "Where am I?",
  soundOn: "Turn sound on",
  soundOff: "Mute sound",
  closeFocus: "Back to the path",
  replay: "Replay",
  returnLabel: "Return to Village",
} as const;

export const FALLBACK_COPY = {
  chaptersHeading: "The story, in words",
  chaptersIntro:
    "This is the written version of KHUSLEN'S KINGDOM. The animated journey needs WebGL and motion; everything it says is here in words, with the six public project doors.",
} as const;

export const COMPUTER_COPY = {
  programName: "KHUSLEN.exe",
  tabs: ["About", "Skills", "Work"] as const,
  aboutHeading: "About",
  skillsHeading: "Skills",
  workHeading: "Work",
  note: "This is the owner's own summary. No proficiency scores, durations or certifications are claimed.",
  close: "Close KHUSLEN.exe",
} as const;
