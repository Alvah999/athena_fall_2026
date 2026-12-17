# Beyond the Sketchbook — build plan (cozy fantasy)

> Superseded history: the earlier doorway/modern-city Milestone 1 plan is preserved in git. This file now tracks the approved cozy-fantasy direction in `MASTER_SPEC.md`.

## Goal

One continuous, scroll-driven cozy-fantasy world. A closed lavender leather sketchbook on a warm desk opens physically; a pop-up village rises from the pages; the camera descends into a full-scale village; Mini KHUSLEN guides the visitor through seven project landmarks, a hobby garden and her inventor's cottage; the world folds back and the book closes to a composition identical to the opening.

The experience is served at `/` with `/sketchbook` as an alias. `/work`, the project catalog, the MEMENTOS walkthrough, plain mode, reduced motion, evidence labels and fallbacks remain available outside the world.

## Non-negotiables

- One persistent fullscreen R3F canvas; one normalized progress `p`; one damping stage; every structural transform a pure function of `p`; exact endpoint equality and forward/reverse parity.
- Exact Mini KHUSLEN likeness from the authoritative T-pose reference. No substitute avatar.
- Real 3D geometry and lighting. Concept images are references, never flat scene substitutes.
- Cozy palette and materials: lavender #E6D9F2, rose #E8A0B9, cream #F5E8D3, sage #A8B99B, antique gold #C5A363, warm wood #795440, graphite #201A30.
- Project facts only from `src/data/projects.ts`. AKA OS not exposed; Virtual Gallery withheld until permissions; Virtual Dog withheld.
- Accessibility preserved: keyboard alternatives, Escape, reduced motion from first render, plain mode, no-JS chapters, WebGL/context-loss fallbacks, no focus trap, no horizontal overflow.
- No paid assets, public deployment or invented personal copy without approval.

## Sequence

| p | Beat |
| --- | --- |
| 0–.08 | Bedroom desk; closed book, slow approach; optional early aside |
| .08–.18 | Magical book opens; Mini KHUSLEN emerges; “Oh. You're here.” |
| .18–.35 | Kingdom aerial → street; “Well? Follow me.” |
| .35–.65 | Project village tour; landmark dialogue invites clicking buildings |
| .65–.78 | Hobby garden; “I do have a life outside coding, you know.” |
| .78–.86 | Inventor's cottage; “Don't touch anything.” |
| .86–.90 | Campfire farewell; “Sit… Not that I care.” |
| .90–.96 | Ascent, village retracts; goodbye wave |
| .96–1 | Cover closes; exact opening composition; replay without reload |

Spoken lines and optional visitor replies live in `src/data/dialogue.ts`. The
chapter card keeps written beats; the floating bubble carries her voice.

## Architecture

- `src/data/journey.ts` — typed chapters, checkpoints, states.
- `src/data/landmarks.ts` — seven landmarks mapped to catalog slugs.
- `src/world/` — book, desk, village, landmarks, character, camera, garden, studio, quality, procedural assets.
- `src/components/journey/` — experience shell, HUD, dialogue, places menu, focus panel, controls.
- Camera: single pure `sampleCamera(p)` director; no second damping; restrained parallax outside endpoints/focus.
- Character: Catmull-Rom path, distance-driven gait, crossfaded clips, focus reactions, idle after cooldown.

## Milestones

P0 reconcile/baseline → P1 book/opening/descent → P2 character → P3 project village → P4 garden/studio → P5 fold-back/replay → P6 lighting/audio/performance → P7 verification/private preview.

Owner review gates at P1 and P2 were requested but the owner then asked for autonomous completion; captures are still produced for both.

## Honest limitations

- The supplied pack contained no character mesh/rig. The avatar was authored here in Blender 4.2.9 (`tools/blender/build_mini_khuslen.py` → `public/models/mini-khuslen.glb`) and validated in-app; the procedural guide remains only as a load-failure fallback. Likeness is judged against real captures, not Blender renders.
- No approved personal bio/education/contact copy; studio shows only catalog-verified material and labels the gap.
- No licensed audio; only original synthesis, muted by default.
- Concept art is not evidence of implementation. Visual claims must cite actual browser captures in `docs/captures/`.
