# Decisions log — Beyond the Sketchbook

Newest decisions first.

## 2026-12-16 — Reconcile main + dialogue WIP; park Round 3 redesign

Safety branches: `safety/wip-dialogue-2026-12-16` (this narrative pass) and
`safety/round-3-khuslens-kingdom` (tracks `origin/round-3-khuslens-kingdom`).

Round 3 is **not** merged into `main`. It replaces the village journey with a
bedroom→mansion→campfire redesign, retires endpoint parity, and removes Work /
MEMENTOS / plain-mode surfaces and their tests. That conflicts with
"no redesign or scope expansion" and "never overwrite working features."

Shipped line stays: main cozy-fantasy village + additive dialogue bubbles,
campfire farewell before fold-close, landmark project doors, Places/Chapters/
Replay, plain/reduced/WebGL fallbacks. Round 3 remains available on its branch
for a future explicit redesign approval.

## 2026-12-16 — Scroll-driven conversation; campfire farewell; HUD replies

Owner approved a narrative polish pass on the existing journey (no rebuild):

1. **Dialogue is data.** `src/data/dialogue.ts` owns progress windows, landmark
   intros, idle quips and optional visitor replies. Catalog facts stay in
   `projects.ts`; dialogue never invents bio/contact/education.
2. **Voice floats above the guide, inside the stage.** `SpeechBubbleOverlay`
   projects her path sample into `.journey-stage` percentages. A drei `Html`
   portal was tried and rejected: it widened document layout and broke Places
   / focus viewport metrics. Before she is present the bubble pins near the
   chapter card so bedroom/opening lines are never silent.
3. **Visitor reply chips live in the same bubble.** They stay inside the
   overflow-hidden stage so touch/keyboard targets cannot expand the page.
4. **Campfire is additive.** A small procedural fire near the path terminus
   (presence ~0.80–0.94) is the goodbye beat before fold-close. Endpoints and
   Replay still recover the closed book; the cottage is unchanged.
5. **Character emerges earlier.** `CHARACTER_IN` moved to 0.12–0.20 so the
   cover-open line has a visible speaker, matching the master sequence.

## 2026-12-10 — Landmarks are project doors; chrome is one wordmark

The owner asked for the village to behave as the portfolio's front door. Three
consequences were accepted:

1. **Landmarks launch projects directly.** A landmark row in Places and the
   building's own hit mesh both call one `launchProject(id)` path. Live projects
   open in a new tab because the sites do not permit embedding; the departure
   scroll offset and progress are written to the session snapshot first, so the
   original snapshot-return mechanism also works if the tab is closed and the
   visitor comes back through the case study. MEMENTOS OS has no live site and
   keeps its same-tab `/work/mementos-os` case study, returning via
   `/sketchbook?tab=…&from=…`.
2. **The new-tab hand-off uses a real anchor, not `window.open`.** With
   `noopener` the call returns `null` even on success, so there is no reliable
   success signal and popup blockers treat an anonymous call differently. A
   transient hidden `<a target="_blank" rel="noopener noreferrer">` appended,
   clicked and removed gives the browser a genuine user-activated navigation.
3. **A return chip replaces guessed commands.** `ReturnToVillage` is a
   non-modal status region, never a dialog: it names the project that opened,
   offers "Return to the village" (restores the saved offset with
   `scroll-behavior:auto`, re-measures, and focuses the Places trigger) and an
   optional dismiss. It deliberately does not alter scroll, camera, chapter or
   POI state on its own, so a visitor who keeps scrolling is not interrupted.

The global header is now a wordmark only — no Work, no Sketchbook link, no
plain toggle — because the journey HUD is the single navigation surface during
the experience and the footer is the single surface everywhere else. Plain mode
therefore lives in the footer and in the plain-mode banner, where it remains a
44 px target on coarse pointers and reachable at 320 px. `/` is the journey and
`/sketchbook` stays an alias so existing `?tab=` and `#mementos` links keep
resolving to the same experience.

## 2026-12-10 — POI focus poses are camera-authored, one per object

The ten garden/studio focus poses were treated as cinematography, not as
generic "look at the object" aims. Each was iterated against headless captures
until the object read whole and unobstructed, then signed off as a
`final-poi-*.png` sheet. The rule that emerged: the camera must clear the
set-piece's own enclosure — gazebo rails, door leaf, chair back, window frame —
rather than sit just outside it and shoot through the foreground. Hence
garden-music stands back and high, studio-shelf retreats to the south-west
corner, studio-desk and studio-window offset east of the chair, studio-globe
eases to the room centre line, and studio-daybed looks in from the cottage door.
Poses live in `src/world/interactions/registry.ts` with their rationale beside
them.

## 2026-12-10 — Daybed corner is lit by a diegetic reading sconce

The daybed beat was the darkest interior composition and a free-standing warm
lamp would have floated. A wall sconce at the cottage's north-west corner
(emissive glass plus a small warm point light and a low bounce fill) gives the
bed a readable pool of light that is justified by the world. The bounce fill is
gated above the low quality tier because its visual contribution there is
negligible and it costs a light. Recorded nits: the lavender bundles brush the
bed's top edge and the emissive sphere reads as a bright dot at some angles;
both are accepted rather than papered over.

## 2026-12-10 — The studio window shows the real garden, not a painted view

A painted window texture was removed in favour of a cut window that looks onto
the actual 3D garden. This restores the spec's single-coordinate-space
principle: every view through a window is the same world the camera moves in,
and no concept-style flat image stands in for geometry. It also means the
window's light story is consistent when the player focuses it.

## 2026-12-10 — Fog's full-level pair narrowed to 65 / 225

The portrait opening at .18 sat ~72.6 units from the village centre; the old
full-level fog (near 35) fogged a third of the frame and washed the mobile
opening to cream. The full-level pair is now 65 / 225, leaving a few percent of
haze at the centre on portrait and none on desktop while the hills past 65
units still read as distant. Endpoint fog (level 0) stays 120 / 260, so
endpoint parity is unaffected.

## 2026-12-10 — POI focus respects the set-piece presence window

Selecting a garden object from the Places menu at p=.35 used to swing the
camera to a set-piece that had not grown yet, producing a dark silhouette.
`WorldScene` now tells `CameraDirector` which presence curve (garden or studio)
the selected POI belongs to, so the camera respects the window and leaves the
view on the path instead. This keeps focus availability independent of scroll
position without faking geometry.

## 2026-12-10 — Landscape cluster moved and the shop-row key lifted

The Landscape landmark cluster sat inside the guided camera's sightline and the
.45–.52 shop row clipped the street at its key height. The cluster was
relocated and the shop-row camera key lifted; both were verified on fresh
captures at .45, .50 and .52. These are composition corrections to the one
shared camera path, not per-beat overrides.

## 2026-12-10 — Diagnostic globals removed from production source

The temporary `window.__scene`, `window.__camera` and `window.__THREE__`
bridge used for raycast probes was deleted from `WorldScene.tsx`. Production
source now exposes only the documented capture hook
(`window.__journeySetProgress`). Probe scripts stay in `/tmp`, never in the
repository, and a grep for the removed globals is part of the final check.

## 2026-12-10 — Draw-call target missed where merging would alter the art

The garden and studio beats were the worst offenders (759 calls at p=.65, 1094 at
p=.78). `StaticBatch` merges static set pieces per material bucket, cutting them
to 279 and 350. The ≤150 desktop target is still not met, and that is recorded as
an accepted miss. The remaining calls are the authored per-material palette
(one draw per colour plus shadow pass), instanced prop batches, string-light
lines, hotspot hit boxes and the village/book. Forcing the number down would
mean consolidating distinct authored colours into shared atlases or dropping
more shadow casters, both of which visibly change the approved reference look —
worse than a documented performance miss. This follows the earlier Book
batching decision (96 instances → 30 draws) and the rule that visual fidelity to
the references is not traded for a metric without evidence that it reads the
same.

## 2026-12-10 — Wave readability and look-back handled at the character layer

The GLB's wave is now authored to sweep toward the trailing follow camera
(upper arm x=+0.18, open elbow) instead of away from it: the first attempt, a
forward sweep, buried the hand behind the ~0.8 m-wide back hair, so it was
rejected on evidence. The emergence look-back is an additive clip weighted by a
pure progress envelope (zero at .18, .5 and the endpoints) rather than by the
mixer clock, because the guided walk and endpoint parity must not depend on
timing. `AnimationUtils.makeClipAdditive` is guarded by the clip's blend mode
since the drei GLTF cache is shared across StrictMode remounts. Both changes are
inside the character workstream's files; no WorldScene or timeline change was
needed.

## 2026-12-10 — GLB avatar activated as the default

The in-app comparison gate set earlier today is met: headless captures at
.28/.35/.50/.65 desktop and .65 mobile show the GLB closer to the authoritative
reference than the procedural stand-in (dark voluminous hair with high pink
bows, knit cardigan, striped pleated skirt, socks, loafers), with a visible
stride and correct grounding. `WorldScene` now imports `MiniKhuslenAvatar`,
which defaults to `MiniKhuslenGlb` from the local `/models/mini-khuslen.glb`
(no CDN; verified in the request log) and falls back to the procedural avatar
through an error boundary. `?avatar=procedural` remains for comparison.
Known limits, documented rather than hidden: the wave at p=.9 is raised but
partly hidden by hair and the lamp post; there is no GLB "look back" beat; and
the GLB pops in when loaded. The wave's readability is a Blender-side fix if a
future review requires it.

## 2026-12-10 — Focus cards are dialogs, not modal dialogs

The landmark and POI cards sit over a live 3D scene, do not trap focus, and
leave the header, skip link and scene controls reachable by design (no focus
trap; Escape and "Back to the path" close). Claiming `aria-modal="true"`
would promise inertness that does not exist, so both cards now declare
`role="dialog"` with `aria-labelledby` and no `aria-modal`. This matches the
no-trap accessibility decision rather than overriding it.

## 2026-12-10 — Camera far plane raised to clear the painted domes

The study interior is a r145 sphere and the sky is r150, both centred on the
origin. The portrait camera adaptation pulls the camera up to ~119 units from
origin on a 390 px viewport, so the far side of the study sphere sits 232–263
units away. `CAMERA.far` was 220, so the far plane clipped the dome and the
clear colour `#efe0c8` showed through as a cream mound above the book on narrow
screens. A raycast/toggle probe proved this (hiding the study sphere changed
nothing; clearing the scene background turned the mound black). `far` is now
320. Depth precision is dominated by the 0.05 near plane, not the far value, so
the change is free; it also guarantees the domes survive any future portrait
pull. Verified with headless captures at 600 and 390 px.

## 2026-12-10 — POI focus shares the one camera blend

Landmark focus and hobby/studio focus both resolve to a world-space
`{ position, target }` pose. `WorldScene` computes the POI pose with
`focusTargetForPoi()` from the interactions registry (village-height offset
already included) and passes it to `CameraDirector` as `poiFocus`. The two
inputs are mutually exclusive and share CameraDirector's single focus blend and
remembered pose, so there is still exactly one damping stage and no second
camera path. Progress is never altered by focus.

## 2026-12-10 — Blender avatar ships only after an in-app comparison

The owner chose "Blender built here", and the GLB is now produced, but a Blender
render is not evidence that the asset reads correctly in the app (scale,
grounding, orientation, materials under ACES tone mapping, animation pose). The
procedural guide therefore remains the render fallback until headless in-app
captures at .28/.35/.50/.65 desktop and .65 mobile show the GLB at least as
close to the authoritative reference. If it does not, the specific Blender-side
defect is documented rather than silently keeping the stand-in.

## 2026-12-10 — Focus lock pins the sticky stage

Opening a landmark or object card locks document scroll with
`html{overflow:hidden}`. Measured in Chrome, that also collapses
`.journey-stage` (sticky `top` computes to -2079px at scrollY 2079), so the entire
world disappeared behind the scrim and only the paper background showed. The lock
now also pins the stage to `position: fixed; inset: 0` and sets
`scrollbar-gutter: stable`, restoring both inline values on close, replay or
unmount. Verified with a real-scroll Playwright probe: the world remains visible,
scroll is held at 2079 while open, and restore returns to exactly 2079 with focus
on the Places trigger. Capture mode never exposed this because it keeps scrollY
at 0.

## 2026-12-10 — Parallel workstreams and staging

The owner authorised autonomous completion with parallel subagents. To avoid
conflicting edits and concurrent builds, `docs/ORCHESTRATION.md` defines strict
file ownership, one existing dev server at port 3100, typecheck-only validation
for workstreams, and a single integrator (the orchestrator). Workstreams commit
no code. Shared components are built by their owner and wired into the experience
only by the orchestrator, using the prop contracts in that file. This preserves
one persistent canvas, one progress value and one damping stage.

## 2026-12-10 — Blender installation location

Homebrew's Blender cask fails on this machine with a Homebrew-internal Ruby
error, and macOS 13 is not a Tier 1 Homebrew configuration. The official Blender
4.2.9 LTS arm64 DMG was installed instead. The user account is not in the admin
group, so `/Applications` returns permission denied even outside the tool
sandbox; Blender was installed to `/Users/athena/Applications/Blender.app` and
verified from its CLI. This is a free local tool, not a paid asset or service.

## 2026-12-10 — Rejected alternatives

Two suggestions raised during implementation research were rejected:

1. **Static `/sketchbook` page.** The owner approved `/sketchbook` as an alias of the same immersive experience. Rendering a flat page there would break the single-experience contract and the case-study return paths.
2. **A shrunken ~2.2 m "dollhouse" book.** The approved plan keeps one coordinate space where 1 unit = 1 village metre, using a 44×30 open spread and a camera that climbs above page scale. Scaling the book down would force a second scale system and a scene swap, which the rules forbid.

## 2026-12-10 — Autonomous completion

The owner's latest instruction supersedes the earlier "stop after P1 and P2" review cadence. Implementation continues through P0–P7 autonomously; genuine blockers are documented rather than used as stopping points. Visual evidence for P1/P2 is still captured and reported.

## 2026-12-10 — Documentation reconciliation

`MASTER_SPEC.md`, `REFERENCES.md`, `CLAUDE.md` and `ASSETS.md` were copied to the root unchanged and are authoritative. `plan.md`/`rule.md` were rewritten to the cozy-fantasy direction with a historical note; their old doorway/modern-city content is superseded, not silently deleted from git history.

## 2026-12-10 — Delivery route and scope

- The immersive journey is served at `/`; `/sketchbook` remains an alias so existing links, `?tab=` state, `#mementos` and case-study return keep working.
- One persistent R3F canvas, one normalized progress value, one damping stage. Every structural transform is a pure function of progress. Endpoints are exact and identical.
- `/work`, the MEMENTOS walkthrough, plain mode, reduced motion, no-JS chapters, evidence labels and privacy restrictions are preserved.
- AKA OS is never exposed in the world. Virtual Gallery is omitted until artwork permissions exist. Virtual Dog remains withheld.
- No paid assets, external asset CDNs, public deployment or invented personal facts.

## 2026-12-10 — Character production

The avatar must match the authoritative T-pose reference exactly in silhouette, outfit, colours and neutral expression. No substitute character. Because no mesh exists, production is a documented blocker until an actual 3D mesh/rig can be authored and validated in the browser. Any interim geometry is labelled WIP in docs and captures and must not be presented as the final likeness.
