# Beyond the Sketchbook — KHUSLEN
## Master implementation specification
Repository: Alvah999/athena_fall_2026. Work solely inside Portfolio/. The goal is an immersive, full-scale cozy fantasy RPG-style portfolio, not a standard website. Begin in Plan Mode; inspect actual local code, existing instructions and uncommitted changes. Present plan and wait for owner approval before editing application files. This specification supersedes the old doorway/modern-city creative direction; preserve functional and privacy constraints.

## Current source baseline (historical static audit, December 9, 2026)
> Kept for history. The implementation has moved far past this audit; see
> `PROGRESS.md` for the live verified state.

Next.js, React, TypeScript, Three.js, R3F, Drei, GSAP and Playwright. Current homepage uses CoverBook HTML/CSS; SketchbookExperience mounts a sticky canvas within a 520vh track (420vh mobile) and conventional notes/MEMENTOS sections. JourneyScene contains primitive book, thread, doorway and particles, not the promised village. Camera uses simple interpolation; MiniK is procedural spheres/capsules with elapsed-time bobbing. Existing project catalog, case study, plain mode, reduced-motion fallback, WebGL detection and tests are valuable. Reinspect current files, since this audit may be stale. Do not rewrite unrelated projects or remove accessibility/evidence features.

## Art direction
One enchanted storybook world, premium handcrafted 3D collectible aesthetic. All references in REFERENCES.md are coherent concept targets, not executable assets. Rounded but detailed hand-modeled silhouettes, curved cottages, cobbled paths, floral landscaping, warm wood, hand-painted stone, cream paper, knit cloth, antique brass, botanical engravings and warm sunlight. Palette: lavender #E6D9F2, rose #E8A0B9, cream #F5E8D3, sage #A8B99B, antique gold #C5A363, warm wood #795440, graphite #201A30. No modern corporate skyscrapers, cyberpunk, generic flat low-poly boxes or excessive bloom. Real geometry and believable lighting; never use static images as substitutes for a navigable 3D scene.

## Character lock
The exact user-provided reference references/04-mini-khuslen/mini-khuslen-authoritative.webp is authoritative. Match the cute poker-faced tsundere: very long voluminous center-parted wavy brown hair, no bangs, pink bow accents, gold hoop earrings, half-lidded brown eyes, tiny neutral mouth, subtle blush, oversized chibi head, textured pink cardigan with gold buttons, cream collared blouse, pink neck bow, pleated pink skirt with cream hem, cream scrunched socks, brown buckle loafers. Keep silhouette, proportions, expression and outfit. No substituted avatar. The image is a T-pose concept, NOT an existing mesh or rig. Identify a feasible Blender or approved asset workflow; obtain visual signoff on actual model, mesh, rig and animations. Do not claim conversion before validation. Hair/earring secondary motion should be lightweight and restrained. Facial blendshapes: blink, blush, frown, subtle proud smile. Clips: idle, walk, run, turn, wave, point, crossed arms, foot tap, sit/read/chess/computer, look back, goodbye. No constant grin or bouncing.

## Cinematic sequence (Round 3 — owner-approved 2026-12-11)

Round 3 replaces the desk opening and ten-chapter sequence. The site/nav remains
Beyond the Sketchbook; the physical book cover reads KHUSLEN'S KINGDOM. The
brief's 15 timed segments group into 13 navigable chapters.

> **Supersession (2026-12-11, final directive).** The implementation is now
> authoritative: **14 timed segments in 12 navigable chapters**, and MEMENTOS is
> removed from the public kingdom (building, section, navigation, project
> presentation and case-study link). The MEMENTOS row below is retained only as
> historical storyboard context and is **not implemented**. Dialogue cards are
> replaced by a character-anchored speech bubble above Mini KHUSLEN's head; the
> Work page, plain-version toggle, "Story in words" section and previous/next
> arrow buttons are removed. Chapters, Places, the Sketchbook, sound control and
> the automatic reduced-motion, WebGL-failure and no-JS fallbacks remain.

| Timeline | Scene and interaction |
|---|---|
| 0–5% | A real 3D bedroom: curtains, moving sunlight and dust, swaying flowers. Mini KHUSLEN sits on the edge of the lavender book "KHUSLEN'S KINGDOM", legs swinging, blinking, hair moving. |
| 5–10% | Close two-shot on the book; rounded speech bubble: “Oh, a visitor? I wasn't expecting anyone today.” / “What's your name?” Optional name stored locally for the session only; never required. |
| 10–15% | She stands and jumps; the book opens; magic particles assemble the kingdom. |
| 15–22% | Camera follows the fall through the book into alpine mountains, waterfalls, flower fields and the town. |
| ~~22–28%~~ | ~~MEMENTOS OS guild HQ.~~ **Removed by the final directive.** This window is absorbed into the fall/arrival at 15–28%, leaving six public landmark stops from 28%. |
| 28–34% | УНАНА tailor; rose-petal/mist transition. |
| 34–40% | LOUVE apothecary; pink-fabric transition. |
| 40–46% | FORMA café; coffee-steam transition. |
| 46–52% | MONAD lodge; map/compass transition. |
| 52–58% | SOLARIS observatory; star-field transition. |
| 58–64% | ТАЛЫН ТУУРАЙ stable; horse/dust transition. |
| 64–72% | Approach the fantasy mansion. |
| 72–85% | Large zoned hobby room: chess, boxing, dancing, badminton, series, running, reading, music, dogs. |
| 85–92% | Study and personal computer "KHUSLEN.exe" (About / Skills / Work) with owner-approved education, skills and project facts only. |
| 92–100% | Campfire under a purple starry sky; she sits; the visitor may remain indefinitely. Replay restarts from the bedroom. |

No hard cuts, independent canvases, route changes, normal hero, or stacked homepage sections in the immersive journey. External projects open through a same-origin `/launch/[slug]` transition in a new tab; the kingdom tab keeps its exact position. Keep the accessible project index outside the world.

## Landmarks
Use existing projects.ts as canonical factual data, not hardcoded duplicate claims. Six public landmarks remain: Унана fairytale tailor; LOUVE rose/burgundy beauty apothecary; FORMA forest café; MONAD adventurer lodge with maps and fantasy travel props; SOLARIS celestial tower; ТАЛЫН ТУУРАЙ horse meadow/stable. MEMENTOS is removed from the public kingdom entirely by the final directive; its catalog entry is historical data, filtered out of public work surfaces, and its retired `/work/mementos-os` route is not linked. Virtual Gallery only after artwork permissions and release approval; AKA OS must not be publicly exposed; Virtual Dog withheld pending evidence. Maintain exact verified links, evidence labels and restrictions. Audit personal facts; never invent contact details or credits.

Each public landmark has unique ID, catalog slug, sign, accessible name, interactive mesh and DOM control, focus target, approved screenshots/links, character reaction, and exit. Hover/proximity subtly lights the sign; click/tap focuses camera, opens contextual project information, then restores progress and camera on exit. No generic project cards interrupt the journey.

## Architecture and algorithm
One persistent fullscreen R3F canvas, one normalized scroll progress p=clamp((scrollY-trackTop)/(trackHeight-viewportHeight),0,1). Use frame-rate independent damping, snap endpoints. One camera director interpolates spline positions and target/orientation keyframes (paused GSAP timeline scrubbed by p or equivalent). Book hinge, page curves, village pop-up, lighting, visibility and character root path are pure functions of p. Add isolated ambient motion only outside exact endpoint composition; never let time-driven motion change structural poses or drift on replay. Avoid double camera damping. Timeline states LOADING, HOME, DESCENT, PROJECT_TOUR, FOCUS, MANSION, HOBBY, STUDY, CAMPFIRE, PLAIN, FALLBACK. Old state names may remain as aliases while importers migrate. Ensure forward and reverse scroll produce matching narrative frames. Camera has restrained pointer parallax only when safe; no collisions, rapid shake or walls clipping. Use spline arc-length path for character root, gait phase driven by traveled distance, heading from tangent, foot contact and animation crossfades. On scroll stop, wait, look back, cross arms or tap foot after a cooldown. Reverse route without teleportation. Focus interaction snapshots scroll, progress, camera and character state; locks conflicting scroll inputs and restores on exit/Escape. Do not trap focus or block standard browser scrolling elsewhere.

Refactor scene into world/book, world/village, landmarks, characters, hobbies, studio, camera, timeline, interaction, asset manager and quality modules. Central typed scene/keyframe and landmark data. Load 3D assets progressively; share textures, materials and geometry; instancing repeated scenery, LOD, culling, adaptive DPR/shadows, texture compression, bounded draw calls, resource disposal and hidden-tab suspension. Low quality keeps essential camera/character/landmarks. Target 60 fps capable desktop, 30 fps supported mobile, report actual hardware/test metrics. No unsupported claims.

## UI and access
Minimal parchment/map tab, tiny wordmark, scroll cue, Chapters and Places menus, character-anchored speech bubble, optional sound toggle and replay. Desktop and touch views have safe framing. No Work page, plain-version toggle, "Story in words" section, previous/next arrows or conventional dialogue cards. Enable actual pointer events for interactive HUD controls. Use keyboard-accessible landmark alternatives and Escape to exit details, focus restoration, reduced motion from first render, no horizontal overflow, WebGL/error and context-loss fallback. Audio muted by default with explicit user activation; original/synthesised sounds only. Keep the automatic written chapters and public project links accessible without WebGL or JS.

## Milestones / approval gates
P0 inspect current source and reconcile plan/rules; inventory assets and licenses, establish baseline build/test and captures. P1 closed book, physical opening, miniature emergence and continuous street-level transition; stop for visual approval. P2 character likeness/rig and guide behavior; stop for visual approval. P3 project village, raycast interactions, catalog integration. P4 hobby garden and studio. P5 fold-back, endpoint equivalence and replay. P6 lighting, materials, audio and performance polish. P7 verification and private preview; public release requires separate explicit approval.
Update plan.md, rule.md, ASSETS.md, PROGRESS.md, DECISIONS.md after approval; preserve historical context. Do not pay for models or expose private material.

## Definition of done
Actual browser 3D renders, not just fallback or static illustrations; a real bedroom opening, believable book/particle transition and seamless descent; same avatar, one world and continuous camera; functional project selection/return; accessible hobby, mansion and study objects; reversible deterministic timeline; bedroom start and campfire end intentionally different, with replay returning to progress zero; no runtime crashes, broken links or unlicensed assets. Run npm run typecheck, npm run build, npm test using repo package manager. Add visual captures at 0, 8,18,28,35,50,65,78,90,96,100%; forward/reverse parity and endpoint screenshot tests; separate real-WebGL suite from fallback suite. Test mouse, touch, keyboard, focus and Escape, plain/reduced/no-JS, forced WebGL failure/context loss, mobile viewport, replay, performance and asset loading. Report results honestly, including missing assets and unverified behavior.
