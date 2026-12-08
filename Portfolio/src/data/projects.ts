import type { Project } from "@/types/catalog";

const VERIFIED = "2026-12-08";

export const PROJECTS: Project[] = [
  {
    slug: "unana",
    title: "Унана",
    subtitle: "Children's fashion storefront",
    purpose:
      "A Mongolian children's fashion storefront prototype: lavender editorial layout, fabric-inspired opening, scroll motion, variant cart, wishlist, filters, size finder, outfit builder and a demonstration checkout.",
    contribution:
      "Design direction and frontend prototype: catalog data, variant cart and wishlist logic, motion work, and demo checkout/admin previews.",
    status: "Frontend v1 · live demo",
    evidence: "live-verified",
    technologies: ["React", "Vite", "JavaScript", "CSS"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/Unana/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/Unana",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#6f5aa8",
    plateMark: "У",
    notes:
      "Products, prices and policies are illustrative. Checkout accepts no payment and sends no contact details. Editorial photos are Pexels references, not supplier images. The Supabase + Vercel backend is planned, not connected.",
  },
  {
    slug: "louve",
    title: "LOUVE",
    subtitle: "Maison de Beauté storefront",
    purpose:
      "A luxury beauty storefront prototype with a Mongolian UI, burgundy and rose palette, shade selection, guest wishlist and cart, gift builder, beauty quiz and demonstration-only checkout.",
    contribution:
      "Design direction and frontend prototype: theme system, product discovery, shade studio, gift builder and local persistence.",
    status: "Frontend prototype · live demo",
    evidence: "live-verified",
    technologies: ["React", "Vite", "JavaScript", "CSS"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/BeautyShopWeb/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/BeautyShopWeb",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#491d29",
    plateMark: "L",
    notes:
      "Prices and descriptions are examples. Demo checkout confirms that no real order or payment occurred. Reference photography needs rights confirmation and replacement before launch.",
  },
  {
    slug: "monad",
    title: "MONAD",
    subtitle: "Western Mongolia expedition site",
    purpose:
      "A frontend-only expedition site for Islay's travel to Western Mongolia: a procedurally shaded globe, stylised Land Cruiser model, four seasons, three routes, a 12-stop map and a 24-day sample itinerary.",
    contribution:
      "Design direction, frontend build, procedural Three.js scenes and the scroll-scrubbed opening.",
    status: "Prototype · live demo",
    evidence: "live-verified",
    technologies: ["React", "Three.js", "React Three Fiber", "Vite"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/TravelAgencyWeb/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/TravelAgencyWeb",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#1f4d3f",
    plateMark: "M",
    notes:
      "Routes, prices, ratings and itinerary days are illustrative. Local demo authentication and trip proposals are not production services; no booking or email is sent.",
  },
  {
    slug: "talyn-tuuray",
    title: "ТАЛЫН ТУУРАЙ",
    subtitle: "Horse Studio v0.2",
    purpose:
      "A browser milestone for a horse-racing game: orbit inspection, gait crossfades, skeleton and wireframe views, hoof markers, slope orientation and an FPS readout.",
    contribution:
      "Frontend and rendering prototype: model integration, gait state logic, inspection tools and the Chromium WebGL smoke test.",
    status: "Development candidate · live demo",
    evidence: "live-verified",
    technologies: ["React", "Three.js", "React Three Fiber", "GLB"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/HorseRacingGame/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/HorseRacingGame",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#5c6b3d",
    plateMark: "Т",
    notes:
      "The Bay Horse GLB is credited to vinish.dev (CC BY 4.0). It is a development candidate, not verified Mongolian anatomy. No race, rider or terrain IK is claimed; v0.2 leaves uncalibrated IK disabled.",
  },
  {
    slug: "solaris",
    title: "SOLARIS",
    subtitle: "Interactive solar system explorer",
    purpose:
      "A Mongolian-language interactive solar system with orbit and focus controls, planet facts, comparison tools, search, a quiz and a cinematic opening.",
    contribution:
      "Design and implementation of the single-page interactive experience.",
    status: "Live experience",
    evidence: "live-verified",
    technologies: ["HTML", "CSS", "JavaScript"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/Solaris-/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/Solaris-",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#22304f",
    plateMark: "S",
    notes:
      "Planetary data is presented for exploration and teaching; visual sizes and distances are not to scale.",
  },
  {
    slug: "forma",
    title: "FORMA",
    subtitle: "Ulaanbaatar coffee shop",
    purpose:
      "A one-page coffee shop site for Ulaanbaatar with a warm espresso-and-cream palette, rounded typography, a menu teaser and visit details.",
    contribution: "Design and frontend implementation of the single-page site.",
    status: "Live site",
    evidence: "live-verified",
    technologies: ["HTML", "Tailwind CSS", "JavaScript"],
    links: [
      {
        kind: "live",
        href: "https://alvah999.github.io/vibecode-cofee-shop/",
        label: "Open live demo",
        verifiedAt: VERIFIED,
        external: true,
      },
      {
        kind: "source",
        href: "https://github.com/Alvah999/vibecode-cofee-shop",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#795548",
    plateMark: "F",
    notes:
      "A single-page marketing prototype; menu, hours and location copy should be confirmed by the shop before public use.",
  },
  {
    slug: "aka-os",
    title: "AKA OS",
    subtitle: "Local AI mission infrastructure",
    purpose:
      "Local-only infrastructure for drafting mission briefs with a preloaded model: a Docker Compose stack with PostgreSQL, Redis wake signals and an Ollama worker.",
    contribution:
      "Architecture and implementation of the API, worker queue, storage schema, SVG brief export and local-only security posture.",
    status: "Source only · local",
    evidence: "source-only",
    technologies: ["Python", "PostgreSQL", "Redis", "Ollama", "Docker"],
    links: [
      {
        kind: "source",
        href: "https://github.com/Alvah999/Aka",
        label: "View source",
        verifiedAt: VERIFIED,
        external: true,
      },
    ],
    accent: "#2f3b52",
    plateMark: "A",
    confidentiality:
      "Local infrastructure. The repository states: do not expose publicly.",
    notes:
      "No live deployment. Brief export requires owner authorization. Real model and migration integration remain unverified.",
  },
  {
    slug: "mementos-os",
    title: "MEMENTOS OS",
    subtitle: "Project / task / person workspace",
    purpose:
      "A coded walkthrough of one assignment moving through three connected views, with a synchronized preview, caption and companion gaze.",
    contribution:
      "Product concept, interface design and prototype implementation inside this portfolio.",
    status: "Prototype walkthrough",
    evidence: "wireframe-only",
    technologies: ["React", "Next.js", "TypeScript", "CSS"],
    links: [
      {
        kind: "case-study",
        href: "/work/mementos-os",
        label: "Read case study",
        external: false,
      },
    ],
    accent: "#5e448a",
    plateMark: "M",
    notes:
      "Sample data only. The case study separates what is real in the prototype from what is still a placeholder.",
  },
  {
    slug: "virtual-gallery",
    title: "VIRTUAL GALLERY",
    subtitle: "Real-time art gallery",
    purpose:
      "A first-person virtual gallery with pointer-lock movement, center-targeted artwork labels, ambient audio, a scroll direction and a WebGL fallback.",
    contribution:
      "Design and implementation of the WebGL scene, movement rig, targeting system and fallback experience.",
    status: "Local build · not released",
    evidence: "local-build-only",
    technologies: ["React", "Three.js", "React Three Fiber", "GSAP", "Vite"],
    links: [],
    accent: "#3d4a63",
    plateMark: "V",
    notes:
      "Held back from public review while artwork rights and final assets are confirmed.",
  },
];
