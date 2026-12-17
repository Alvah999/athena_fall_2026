# Beyond the Sketchbook — build plan (KHUSLEN'S KINGDOM)

> Superseded history: doorway/modern-city and Round 3 campfire-end contracts
> remain in git. This file tracks the 2026-12-16 owner brief.

## Goal

One continuous, scroll-driven 3D cinematic scrollytelling adventure — not a
conventional portfolio, dashboard or RPG. Title: **Beyond the Sketchbook —
KHUSLEN'S KINGDOM**. Mini KHUSLEN guides the visitor from a cozy bedroom into
an opening lavender book, through an alpine kingdom, six themed project doors,
a forest, a cottage garden, a hilltop campfire farewell, then an aerial ascent
that folds the kingdom back into the book with the exact opening composition.

Served at `/` with `/sketchbook` alias. MEMENTOS, Work index, plain toggle and
previous/next arrows stay off the public surface. Chapters, Places, sound,
Return and Replay remain.

## Non-negotiables

- One persistent R3F canvas; one normalized `p`; one damping stage; pure
  structural transforms of `p`; forward/reverse parity; `p=0` ≡ `p=1` opening
  composition after fold-close; Replay without reload.
- Authoritative Mini KHUSLEN GLB and signature outfit. No substitute avatar.
- Real geometry and lighting. Cozy palette: lavender #E6D9F2, rose #E8A0B9,
  cream #F5E8D3, sage #A8B99B, antique gold #C5A363, warm wood #795440,
  graphite #201A30.
- Project facts only from `src/data/projects.ts`. Six public landmarks.
  AKA OS / Virtual Gallery / unreleased work withheld.
- Accessibility: keyboard Places/POIs, Escape, reduced motion, WebGL/no-JS
  written fallbacks, no focus trap, no horizontal overflow.
- Character-anchored speech bubbles with typing, optional session name,
  idle/click reactions; never block scrolling.

## Sequence

| p | Beat |
| --- | --- |
| 0–.08 | Bedroom; sit on book; optional name |
| .08–.15 | Stand, jump into opening book; particles assemble kingdom |
| .15–.25 | Aerial descent over alpine / waterfall / forest / flowers |
| .25–.60 | Six project doors (Унана → LOUVE → FORMA → MONAD → SOLARIS → ТАЛЫН ТУУРАЙ) |
| .60–.70 | Forest adventure |
| .70–.85 | Cottage and garden hobbies |
| .85–.95 | Hilltop campfire farewell |
| .95–1 | Goodbye, ascent, fold-close, exact opening restore |

## Architecture

- `src/data/journey.ts` + `src/content/copy.ts` — chapters, segments, checkpoints.
- `src/world/timeline.ts` + `camera/cameraPath.ts` + `character/characterPath.ts`.
- `src/world/` — bedroom, book, village, kingdom, cottage/mansion set, campfire.
- `src/components/journey/` — experience, HUD, speech, Places, Return, sound.

## Honest limitations

- Cottage/garden chapter still reuses the Round 3 mansion interior geometry as
  the physical set; copy and presence windows match the cottage brief.
- Entrance animations per landmark (curtain, petals, steam, map, telescope,
  gates) are partially authored inside `LandmarkBuilding`; further polish is
  iterative against captures.
- Performance targets (60 FPS desktop / 30 FPS mobile) require measured
  evidence from real hardware after deploy; do not claim unverified FPS.
- Visual signoff against every brief checkpoint is produced via
  `tools/capture.mjs`; owner review of likeness remains outstanding.
