# Beyond the Sketchbook — build plan (cozy fantasy)

> Superseded history: the earlier doorway/modern-city Milestone 1 plan is preserved in git. This file now tracks the approved cozy-fantasy direction in `MASTER_SPEC.md`.

## Goal

One continuous, scroll-driven cozy-fantasy world. Round 3 opens in a real 3D bedroom where Mini KHUSLEN sits on the lavender book **KHUSLEN'S KINGDOM**; she jumps, the book opens, particles assemble the kingdom, and the camera falls into alpine mountains, waterfalls and a flower-filled town. She guides the visitor through six public project landmarks, then a fantasy mansion with a large hobby room and a study computer, and the journey ends at a campfire the visitor may stay at indefinitely. The site remains **Beyond the Sketchbook**.

The experience is served at `/` with `/sketchbook` as an alias. The final Round 3 directive removed the Word-form Work page, the plain-version toggle and the MEMENTOS project (building, section, navigation and presentation). Chapters, Places and the Sketchbook remain. Automatic reduced-motion, WebGL-failure and no-JS fallbacks stay in place; there is no separate plain route.

## Non-negotiables

- One persistent fullscreen R3F canvas; one normalized progress `p`; one damping stage; every structural transform a pure function of `p`. The bedroom start and campfire end are intentionally different; forward/reverse traversal is deterministic and Replay resets to zero.
- Exact Mini KHUSLEN likeness from the authoritative T-pose reference, in one signature pink outfit. No substitute avatar.
- Real 3D geometry and lighting. Concept images are references, never flat scene substitutes.
- Cozy palette and materials: lavender #E6D9F2, rose #E8A0B9, cream #F5E8D3, sage #A8B99B, antique gold #C5A363, warm wood #795440, graphite #201A30.
- Project facts only from `src/data/projects.ts`. AKA OS not exposed; Virtual Gallery withheld until permissions; Virtual Dog withheld.
- Accessibility preserved: keyboard alternatives, Escape, reduced motion from first render, automatic written/reduced-motion, WebGL/context-loss and no-JS fallbacks, no focus trap, no horizontal overflow. Narration is a character-anchored speech bubble above Mini KHUSLEN, not a conventional dialogue card.
- No paid assets, public deployment or invented personal copy without approval.

## Sequence (Round 3, 12 chapters / 14 segments — implementation supersedes the earlier 13/15 draft)

The earlier approved storyboard listed 15 segments grouped into 13 chapters and kept a MEMENTOS OS stop at 22–28%. The final Round 3 directive removed MEMENTOS entirely, which collapses that segment; the chapter thresholds in `src/content/copy.ts` and `src/data/journey.ts` (12 chapters, 14 timed segments, 16 checkpoints) are the shipped contract. This is recorded as an explicit supersession in `DECISIONS.md`, not a silent rewrite.

| p | Beat |
| --- | --- |
| 0–.15 | 3D bedroom; Mini sits on the book's edge; close-up on KHUSLEN'S KINGDOM with her speech bubble; she stands, jumps, the book opens and particles assemble the kingdom |
| .15–.28 | Follow the fall into mountains, waterfalls, flower fields and town; arrival at the kingdom |
| .28–.34 | УНАНА tailor |
| .34–.40 | LOUVE apothecary |
| .40–.46 | FORMA café |
| .46–.52 | MONAD lodge |
| .52–.58 | SOLARIS observatory |
| .58–.64 | ТАЛЫН ТУУРАЙ stable |
| .64–.72 | Mansion approach |
| .72–.85 | Hobby room: chess, boxing, dancing, badminton, series, running, reading, music, dogs |
| .85–.92 | Study computer "KHUSLEN.exe" (About / Skills / Work) |
| .92–1 | Campfire under a purple starry sky; stay indefinitely; Replay resets |

## Architecture

- `src/data/journey.ts` — typed chapters, checkpoints, states.
- `src/data/landmarks.ts` — six public landmarks mapped to catalog slugs (MEMENTOS OS removed).
- `src/world/` — bedroom, book, village, landmarks, character, camera, mansion, terrace, campfire, quality, procedural assets.
- `src/components/journey/` — experience shell, HUD, character speech bubble, places menu, focus panel, sound control.
- Camera: single pure `sampleCamera(p)` director; no second damping; restrained parallax outside endpoints/focus.
- Character: Catmull-Rom path, distance-driven gait, crossfaded clips, focus reactions, idle after cooldown.

## Round 3 milestones

M0 foundations/contract reset → M1 data/timeline/camera skeleton → M2 bedroom opening → M3 kingdom arrival and environment → M4 six project stops and transitions → M5 mansion/hobbies/study → M6 campfire/audio/HUD → M7 QA and handoff. Each milestone ends with typecheck, build, relevant Playwright and captures; finished versus deferred work is reported honestly.

Owner decisions for Round 3: site name stays Beyond the Sketchbook with the book titled KHUSLEN'S KINGDOM; one signature outfit; animals only; English copy, i18n-ready; ambient/one-tap hobbies with mini-games only for chess, boxing and dancing; synthesized audio muted by default; MEMENTOS removed from the public kingdom per the final directive (superseding the earlier "keep MEMENTOS HQ and case study" decision); core spine first.

## Honest limitations

- The supplied pack contained no character mesh/rig. The avatar was authored here in Blender 4.2.9 (`tools/blender/build_mini_khuslen.py` → `public/models/mini-khuslen.glb`) and validated in-app; the procedural guide remains only as a load-failure fallback. Likeness is judged against real captures, not Blender renders.
- The owner supplied education/skills facts for the study computer (network-engineering bachelor's, HSK5, English teaching/freelance, e-commerce/business systems/interactive education/3D sites/automation, JS/Python/Node). Only supplied facts are used; no invented percentages, durations or certifications, and no contact details.
- No licensed audio; only original synthesis, muted by default.
- Concept art is not evidence of implementation. Visual claims must cite actual browser captures in `docs/captures/`.
