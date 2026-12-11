# Beyond the Sketchbook — implementation rules

> The earlier doorway/modern-city rules are superseded by the cozy-fantasy direction. This file is the current contract; see `MASTER_SPEC.md` for the full specification.

## World-first

- The 3D world is the experience. No conventional hero, project-card grid or stacked sections inside the journey. Keep only the minimal readable HUD, the character-anchored speech bubble and accessible alternatives.
- Narration is a speech bubble above Mini KHUSLEN's head. No conventional dialogue card, no "Story in words" section, no Work page, no plain-version toggle, no previous/next arrow controls, and no MEMENTOS presentation anywhere in the public kingdom.
- One persistent fullscreen canvas. One normalized scroll progress. One damping stage. Every structural transform is a pure function of progress. The bedroom opening and campfire ending are intentionally different; reverse traversal is deterministic and Replay returns to progress zero.
- No second camera damping, no hard cuts, no route changes inside the journey, no independent per-chapter canvases.
- Book, village and character share one coordinate space. The village rises from the pages physically; it is never a separate composited scene.
- Real geometry, hand-painted canvas textures, warm sunlight, one directional shadow light plus ambient, restrained atmosphere. No excessive bloom or post-processing.
- Mini KHUSLEN is one persistent character built to the authoritative reference, in one signature outfit; no substitute and no duplicate protagonists.
- The journey ends at the campfire under a purple sky, where the visitor may remain indefinitely. Replay restarts from the bedroom without a reload.

## Content and privacy

- Keep `src/data/projects.ts` as the single factual catalog. No duplicated or invented claims.
- AKA OS is never publicly exposed. Virtual Gallery stays out of the world until rights/release approval. Virtual Dog remains withheld.
- Never invent bio, education, contact details, credits or personal facts. Label demo data and missing content.
- MEMENTOS is removed from the public kingdom per the owner's final Round 3 directive. Its retired `/work/mementos-os` route and any case-study links must not be rendered or presented; the catalog entry stays only as historical data and is filtered out of public work surfaces.

## Accessibility

- Keyboard access to every landmark and interaction; Escape exits focus and restores prior scroll/progress/camera; no focus trap.
- Reduced motion detected before first paint; never mount the canvas for reduced-motion visitors. Automatic written/reduced-motion and WebGL/error/context-loss fallbacks remain (there is no separate Plain route).
- No-JS visitors get the twelve written chapters and the six public project doors, with safe external links and no MEMENTOS entry.
- No horizontal overflow at mobile widths; visible focus styles; labelled controls.
- Audio muted by default, explicit activation, original/synthesised cues only.

## Verification and honest reporting

- Run typecheck, production build and Playwright suites at each milestone.
- Capture actual browser screenshots at 0, 5, 10, 15, 22, 28, 34, 40, 46, 52, 58, 64, 72, 85, 92, 100% and compare with references. Compilation is not visual proof.
- Never claim modelling, rigging, tests, performance or deployment without evidence. Report limitations and blockers.
- No paid assets, external asset services or public deployment without approval.
