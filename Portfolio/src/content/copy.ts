/**
 * English copy for the Round 3 journey.
 *
 * This module is the single place strings live so a future locale can add a
 * sibling module without touching scene or timeline code. Keys are stable;
 * values are author-written English. Nothing here invents project facts --
 * project sentences paraphrase `src/data/projects.ts`.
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
    body: "Morning settles across a real bedroom: curtains breathe at the window, dust turns in the light, and flowers sit beside a lavender book. A small figure swings her legs on the cover and looks up.",
    dialogue: "Oh, a visitor? I wasn't expecting anyone today.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "into-the-kingdom",
    threshold: 0.15,
    kicker: "The cover opens",
    title: "A kingdom, assembled",
    body: "She stands, jumps, and the book opens beneath her. Particles gather into mountains, waterfalls, roofs, roads and flowers as the bedroom falls away.",
    dialogue: "Come on. The kingdom is just through here.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "unana",
    threshold: 0.28,
    kicker: "Chapter one",
    title: "Унана",
    body: "A children's fashion storefront in lavender: an editorial opening, a fabric-inspired layout, a variant cart, a wishlist and a size finder. The checkout is a demonstration and takes no payment.",
    dialogue: "Small clothes, big imagination.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "louve",
    threshold: 0.34,
    kicker: "Chapter two",
    title: "LOUVE",
    body: "A luxury beauty storefront in burgundy and rose, with shade selection, a guest wishlist and cart, a gift builder and a beauty quiz. Its checkout confirms that no real order is placed.",
    dialogue: "Everything here is allowed to be a little dramatic.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "forma",
    threshold: 0.4,
    kicker: "Chapter three",
    title: "FORMA",
    body: "A one-page coffee shop site for Ulaanbaatar: warm espresso and cream, rounded type, a menu teaser and visit details. The menu and hours are prototype copy until the shop confirms them.",
    dialogue: "We can stop for coffee. I won't tell anyone.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "monad",
    threshold: 0.46,
    kicker: "Chapter four",
    title: "MONAD",
    body: "An expedition site for Western Mongolia: a procedurally shaded globe, a stylised Land Cruiser, four seasons, three routes and a twelve-stop map. Itinerary and prices are illustrative.",
    dialogue: "Every trip starts as a line on a map.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "solaris",
    threshold: 0.52,
    kicker: "Chapter five",
    title: "SOLARIS",
    body: "An interactive solar system explorer in Mongolian, with orbit and focus controls, planet facts, comparison tools and a quiz. Visual sizes and distances are not to scale.",
    dialogue: "I like knowing what's out there.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "talyn",
    threshold: 0.58,
    kicker: "Chapter six",
    title: "ТАЛЫН ТУУРАЙ",
    body: "A browser horse-racing milestone: orbit inspection, gait crossfades, skeleton and wireframe views. It is a development candidate, not verified Mongolian anatomy.",
    dialogue: "This is the quiet part of the kingdom. Mostly.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "mansion",
    threshold: 0.64,
    kicker: "Chapter seven",
    title: "The mansion door",
    body: "The road narrows toward a manor with warm windows and a heavy front door. She opens it, turns, and invites the visitor inside.",
    dialogue: "Come in. I want to show you something.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "hobbies",
    threshold: 0.72,
    kicker: "Inside",
    title: "The hobby room",
    body: "A long room of small, animated worlds: a chess table, a boxing corner, a mirror for dancing, a badminton net, a sofa, running shoes, books, music and a very good dog.",
    dialogue: "Not everything I make is for a screen.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "computer",
    threshold: 0.85,
    kicker: "The study",
    title: "KHUSLEN.exe",
    body: "A desk lamp, a monitor and a desktop called KHUSLEN.exe. About, Skills and Work stay inside the screen, and every claim comes from the project catalog or the owner's own summary.",
    dialogue: "The serious folder. It's smaller than it looks.",
    speaker: "Mini KHUSLEN",
  },
  {
    id: "campfire",
    threshold: 0.92,
    kicker: "Afterward",
    title: "The campfire",
    body: "Outside, the sky turns purple and the stars come out. The fire settles into a steady rhythm, and there is no hurry to leave.",
    dialogue: "You can stay. The story doesn't have to end yet.",
    speaker: "Mini KHUSLEN",
  },
];

export const BUBBLE_COPY = {
  speaker: "Mini KHUSLEN",
  greeting: "Oh, a visitor? I wasn't expecting anyone today.",
  askName: "What's your name?",
  nameAccepted: (name: string) => `Nice to meet you, ${name}. Try to keep up.`,
  nameSkipped: "No name? Fine. I'll just call you Visitor.",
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
  journeyLabel: "KHUSLEN'S KINGDOM",
  chapters: "Chapters",
  places: "Places",
  compass: "Where am I?",
  soundOn: "Turn sound on",
  soundOff: "Mute sound",
  closeFocus: "Back to the path",
  replay: "Begin again",
} as const;

export const FALLBACK_COPY = {
  chaptersHeading: "Twelve small chapters.",
  chaptersIntro:
    "This is the written version of KHUSLEN'S KINGDOM. The animated journey needs WebGL and movement; everything it says is here in words.",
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
