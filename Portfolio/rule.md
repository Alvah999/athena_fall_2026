# Beyond the Sketchbook — implementation rules

> The earlier doorway/modern-city rules are superseded by the cozy-fantasy direction. This file is the current contract; see `MASTER_SPEC.md` for the full specification.

## World-first

- The 3D world is the experience. No conventional hero, project-card grid or stacked sections inside the journey. Keep only the minimal readable HUD, dialogue, controls and accessible alternatives.
- One persistent fullscreen canvas. One normalized scroll progress. One damping stage. Every structural transform is a pure function of progress; endpoints snap exactly and reverse playback matches.
- No second camera damping, no hard cuts, no route changes inside the journey, no independent per-chapter canvases.
- Book, village and character share one coordinate space. The village rises from the pages physically; it is never a separate composited scene.
- Real geometry, hand-painted canvas textures, warm sunlight, one directional shadow light plus ambient, restrained atmosphere. No excessive bloom or post-processing.
- Mini KHUSLEN is one persistent character built to the authoritative reference; no substitute and no duplicate protagonists.
- The original closed-book composition must be recoverable exactly at p=1 and by Replay without a reload.

## Content and privacy

- Keep `src/data/projects.ts` as the single factual catalog. No duplicated or invented claims.
- AKA OS is never publicly exposed. Virtual Gallery stays out of the world until rights/release approval. Virtual Dog remains withheld.
- Never invent bio, education, contact details, credits or personal facts. Label demo data and missing content.
- Keep MEMENTOS credits and the case-study placeholder label intact.

## Accessibility

- Keyboard access to every landmark and interaction; Escape exits focus and restores prior scroll/progress/camera; no focus trap.
- Reduced motion detected before first paint; never mount the canvas for reduced-motion visitors. Plain mode and WebGL/error/context-loss fallbacks remain.
- No-JS visitors get the ten written chapters, the project index, MEMENTOS and links.
- No horizontal overflow at mobile widths; visible focus styles; labelled controls.
- Audio muted by default, explicit activation, original/synthesised cues only.

## Verification and honest reporting

- Run typecheck, production build and Playwright suites at each milestone.
- Capture actual browser screenshots at 0, 8, 18, 28, 35, 50, 65, 78, 90, 96, 100% and compare with references. Compilation is not visual proof.
- Never claim modelling, rigging, tests, performance or deployment without evidence. Report limitations and blockers.
- No paid assets, external asset services or public deployment without approval.
