# Progress log — Beyond the Sketchbook

## 2026-12-17 — Cinematic polish (framing + HUD)

Status: verified; ready to deploy.

- Scene-specific camera polish on the existing kingdom tree (no reset): bedroom
  establishing, jump follow, panoramic reveal, elevated village chase
  (character ~15–25% height), six project-door façade holds pulled along
  proven clear view-rays, forest tracking, cottage exterior/interior,
  campfire farewell pullback, fold-close `p=0`/`p=1` parity.
- New helpers: `framing.ts`, `landmarkFrames.ts`; Places focus clones
  `LANDMARK_STOP_POSES`. Study-sphere fade ends by p≈.145 so aerials stay clear.
- UI: site footer removed across viewports; Replay only at p≥.95; scroll cue
  fades after first scroll; speech bubble prefers side/below on village stops.
- Captures: `docs/captures/framing/` (+ synced `docs/captures/kingdom/`) at
  1440×900, 1920×1080, 768×1024, 390×844.
- Verification: `npm run typecheck` clean; `npm run build` routes `/`,
  `/sketchbook`, `/icon.svg`, `/_not-found`. Playwright **84/84 passed**
  (desktop + mobile).

## 2026-12-16 — Full-adventure camera framing rework

Status: superseded by 2026-12-17 polish (baseline preserved).

- Reworked `cameraPath.ts` across bedroom → jump → aerial → six buildings →
  forest → cottage → campfire → fold-close: FOV ~42–48°, elevated trail
  (back 20–25, height 12–15), authored wide stop holds, gap chase stays high
  instead of nadir roof lerps.
- Updated `portrait.ts` outdoor pull/FOV for phones; widened Places-menu
  landmark focus poses (world-space, villageY included).
- Captures: `docs/captures/framing/` (+ synced into `docs/captures/kingdom/`)
  at 21 checkpoints desktop/mobile + clean subset. Opening and fold-close
  stay clear; village wall-clips eliminated; cottage/campfire stay outside.

## 2026-12-16 — KHUSLEN'S KINGDOM storyboard remap + fold-close

Status: implementation + verification.

- Checkpoint branch: `safety/pre-kingdom-2026-12-16` (recoverable pre-rebuild).
- Working from Round 3 kingdom assets; remapped to owner brief windows;
  restored fold-close endpoint parity; 13 chapters; HUD compass removed.
- Preserved: GLB avatar, six live landmark launches + return chip, speech
  name flow, audio toggle, fallbacks, alpine/forest/cottage/campfire sets.
- Verification: `npm run typecheck` clean; `npm run build` routes `/`,
  `/sketchbook`, `/icon.svg`, `/_not-found`. Playwright **82/82 passed**
  (desktop + mobile). Visual captures in `docs/captures/kingdom/` at the
  21 brief checkpoints (desktop 1440×900 + mobile 390×844 + clean subset).
  Fold-close desk book + bedroom avatar restore fixed so p=1 matches p=0.

## Round 3 — KHUSLEN'S KINGDOM (2026-12-11, in progress)

Round 3 is the final creative approval round. The approved plan supersedes the
ten-chapter desk/village/cottage journey with a bedroom-to-campfire story. The
final directive re-scoped it to **12 navigable chapters / 14 timed segments**
(MEMENTOS removed) — see the later 2026-12-11 entry in `DECISIONS.md`. Newest
status first; historical P0–P7 entries below are kept unchanged and describe
the pre-Round-3 tree.

### M0 — Foundations and contract reset

- Deleted six confirmed-dead files after a final import grep:
  `src/components/scene/JourneyScene.tsx`, `City.tsx`, `MiniK.tsx`,
  `src/components/cover/CoverBook.tsx`, `src/data/chapters.ts` and
  `src/components/journey/FocusPanel.tsx`. `rg` confirmed no remaining
  importers.
- Documentation contract updated: README rewritten; MASTER_SPEC sequence,
  states and definition of done; `plan.md`; `rule.md`; DECISIONS.md entry dated
  2026-12-11; this section.
- **Verification status (updated later):** `npm run typecheck` is clean on the
  current tree and `npm run build` succeeds (`/`, `/_not-found`, `/icon.svg`,
  `/sketchbook`). See the "Round 3 integration on the current tree" entry
  below for the full evidence, including the Playwright result once available.
- Next: M1 data/timeline/camera skeleton.

### M1 — Data, timeline, camera skeleton

- `src/content/copy.ts` now owns chapter titles and body copy; `journey.ts`
  consumes it so a future locale replaces strings without touching progress.
  `src/data/profile.ts` derives the Work list from the public subset of
  `projects.ts` and records only owner-supplied education/skills facts.
- `journey.ts`: **12 chapters, 14 segments** after the final directive, with the
  16 checkpoints `[0,.05,.10,.15,.22,.28,.34,.40,.46,.52,.58,.64,.72,.85,.92,1]`
  and new states (Round 2 names kept as aliases). `copy.ts` holds the matching
  12 thresholds: `[0,.15,.28,.34,.40,.46,.52,.58,.64,.72,.85,.92]`.
- `timeline.ts`: Round 3 windows (`BOOK_ON_DESK`, `AVATAR_SIT`, `AVATAR_JUMP`,
  `ASSEMBLY`, `FALL`, `MANSION_ENTER`, `CAMPFIRE_IN`, `DAY_PHASE`,
  `WILDLIFE`) and their pure helpers. Round 2 helpers remain as marked shims
  until the world components that import them are replaced.
- `cameraPath.ts`: four phases — bedroom (0→.22), trailing tour (.22→.66),
  mansion (.66→.92), campfire (.92→1) — with exact pose hand-offs, per-stop
  pull-back poses converted from the landmark focus data, portrait keys and
  distinct endpoints. Bedroom coordinates are provisional until the M2 set
  lands.
- `characterPath.ts`: new 59-waypoint route and stop anchors; the doc reference
  to the camera's stop windows was corrected to `STOP_POSES`.
- Documentation: ASSETS.md gained the Round 3 planned-set table; DECISIONS.md
  item 15 supersedes the 2026-12-10 "dollhouse" rejection with the explicit
  bedroom/kingdom scale hand-off.
- **Verification status (updated later):** typecheck clean and production build
  successful on the integrated tree; see the integration entry below.
- Next: M2 bedroom opening (set, book prop, seated/jump avatar, bubble).

### Round 3 integration on the current tree

- **World mounting (root cause of the missing world).** `WorldScene` now mounts
  every set piece inside one shared `[0, BOOK.villageY, 0]` group: `AlpineRange`,
  `Waterfall`, `FlowerFields`, `Wildlife`, `HobbyGarden`, `Mansion`,
  `MansionPois`, `Terrace`, `Campfire` and `StarField`. `StudioCottage` was
  removed. `MiniKhuslenGlb` still positions itself at `BOOK.villageY` outside
  that group, so its feet meet the same ground plane.
- **Day → dusk → night.** A single per-frame block drives the background/fog
  colour, key-light colour and intensity, hemisphere/ambient intensity and the
  painted sky dome fade from `dayPhaseAt(p)` plus
  `night = smoothstep(0.88, 0.99, p)`. The study sphere is a forward-only
  opening window (`1 - smoothstep(0.09, 0.18, p)`), fixing its earlier
  re-appearance at the campfire.
- **Removals.** MEMENTOS building/section/navigation/presentation, the Work
  page and index, plain mode, "Skip to MEMENTOS", previous/next arrows and the
  dialogue cards are gone from the public surfaces. Chapters, Places and
  Sketchbook remain. `PROFILE.work` filters out `mementos-os` so its deleted
  `/work/mementos-os` route is never linked.
- **New scene work.** `Terrace` (rear meadow, cobble apron and flagstone path)
  and `MansionPois` (desk, window, globe, shelf, daybed hotspots gated by
  `studioPresence`) were added and mounted; the registry keeps the matching
  world positions.
- **Audio and HUD.** `SoundControl` (`.sound-toggle`, `aria-pressed`) is wired
  into the HUD; `useKingdomAudio` remains muted by default and creates its
  context only on explicit press or a restored-preference gesture.
- **Documentation.** `plan.md`, `rule.md`, `MASTER_SPEC.md` and `DECISIONS.md`
  now state the 12/14 contract, six public landmarks, the removals, the
  supersession of the 13/15 storyboard and the absence of a `/launch/[slug]`
  route. `ASSETS.md` records the new set pieces.
- **Verification actually run:** `npm run typecheck` → clean (`tsc --noEmit`,
  exit 0); `npm run build` → success, routes `/`, `/_not-found`, `/icon.svg`,
  `/sketchbook`. The full Playwright suite was started on the production
  server; its result is recorded below when it completes. No visual capture
  round has been claimed or completed yet.

### Deferred / not yet verified

- Checkpoint captures at all 16 values (desktop 1440×900 and Pixel 7) and the
  visual comparison against `references/cozy-fantasy-master-board.png` and
  `references/04-mini-khuslen/mini-khuslen-authoritative.webp`.
- Full Playwright pass/fail result (running).
- Dead CSS for removed surfaces (`.mementos*`, `.preview-*`, `.case-*`,
  `.chapter-copy`, `.journey-controls`, `.journey-arrow`, `.chapters-notes`) is
  confirmed unused in `src` but not yet deleted.

## P0 — Reconcile and baseline (2026-12-10)

Status: in progress.

- Copied `MASTER_SPEC.md`, `REFERENCES.md`, `CLAUDE.md`, `ASSETS.md` and `references/` from the supplied pack into the Portfolio root. No pre-existing root copies were overwritten.
- The supplied pack remains untouched as provenance at `Beyond-the-Sketchbook-Cozy-Fantasy-Pack/`.
- Old doorway/modern-city direction in `plan.md` and `rule.md` marked superseded; rewritten to the approved cozy-fantasy direction.
- Baseline typecheck: PASS (`tsc --noEmit`).
- Baseline Playwright suite: **36 passed (25.3s), exit code 0** (desktop 1440×900 + Pixel 7).
- Baseline build: production build succeeded via the Playwright `webServer` (`npm run build && npm run start -p 3100`).
- Environment: macOS 13.0, Apple M1 (7-core GPU), 4480×2520 display; Node v22.23.5 via nvm (system Node broken); npm 10.9.9; Playwright 1.65.2 using installed Chrome channel.
- `public/` was empty at baseline. No character mesh, rig, GLB, audio or production textures exist in the supplied pack.
- No application files changed in P0.

### Baseline test results

```
36 passed (25.3s) — playwright test, exit 0
```

`npm run typecheck` (tsc --noEmit) passed. No `pixelmatch`/`pngjs` dependency is installed; screenshot parity will be added only if required.

## 2026-12-10 — Parallel implementation wave

- `docs/ORCHESTRATION.md` created: shared rules, strict file ownership and
  integration contracts for environment, character, camera, content, UI and QA
  workstreams. The orchestrator is the only integrator of shared files.
- Five implementation workstreams launched concurrently: environment/architecture,
  Mini KHUSLEN, camera/choreography, hobby garden/studio, HUD/responsive/a11y.
  A QA workstream follows integration.
- Dev preview verified at `http://127.0.0.1:3100` (HTTP 200, Next.js 16.5.1
  Turbopack, ready in 419 ms).
- Blender 4.2.9 LTS installed from the official arm64 DMG and verified:
  `/Users/athena/Applications/Blender.app/Contents/MacOS/Blender --version`
  reports Blender 4.2.9 LTS, build date 2025-04-15. The Homebrew cask route
  failed with a Homebrew internal Ruby error. The account is not in the admin
  group, so `/Applications` is not writable; the app was installed in the
  user-level `~/Applications` folder instead. This is a local, free tool
  install; no purchase or deployment occurred.
- Actual baseline captures inspected at 0/18/28/35/65/78/90/100. Confirmed gaps
  to close: flat green page with no paper margin, desk visible at street level,
  blocky façades, icosahedron trees, washed-out road, unreadable character from
  behind, and empty garden/studio beats. These are the active workstream targets.

## 2026-12-10 — Integration wave: focus lock and capture audit

- **Fixed (orchestrator):** opening any focus card after real scrolling blanked the
  world. Root cause measured: `html{overflow:hidden}` collapses `position: sticky`
  on `.journey-stage` (stage top -2079px at scrollY 2079). `SketchbookExperience`
  now pins the stage `fixed; inset: 0` and reserves `scrollbar-gutter: stable`
  while the lock is held, restoring inline state on close/replay. Verified with a
  real-scroll Playwright probe (not capture mode): world visible behind the panel,
  scroll held at 2079, Escape restores exactly 2079 and focus to the Places
  trigger, scrolling resumes afterwards. Typecheck passes.
- **Fixed (orchestrator, earlier):** POI panel and Places menu wired to the HUD;
  17 places (7 landmarks + 10 hobby/studio objects) keyboard-navigable.
- **Open visual defects from current captures** (assigned to workstreams):
  p=.50 desktop is unusable — camera inside a building wall filling the frame;
  real-scroll p≈.55 also views through a dark block above the street. Mini
  KHUSLEN's hair still reads as a single brown mass from behind. At p=.96 the
  flattening village shows overlapping semi-transparent roof planes and the left
  page map caption is mirrored. At p=.18 the left page is still empty. Between
  p=0 and p=1 the book's ribbon tail is not identical (endpoint parity).
- **Pending (QA/UI):** hydration mismatch (`data-motion` missing server-side and
  Compass coordinate float precision), Places menu clips the POI group, dev
  portal badge in captures.

## 2026-12-10 — Content, character and QA deliveries; mobile dome fix

- **Delivered (content workstream):** hobby garden and studio cottage now exist
  in the single world: `src/world/hobbies/{HobbyGarden,GardenGrounds,ChessPergola,LibraryNook,MusicGazebo}.tsx`,
  `src/world/studio/{StudioCottage,StudioShell,StudioInterior}.tsx`,
  `src/world/interactions/{registry,PoiHotspot,presence}.ts`, `src/data/hobbies.ts`.
  Ten POIs (five garden, five studio) with world-space focus poses, presence
  windows (garden .565–.94, studio .69–.945) and accessible names. Integrated by
  the orchestrator into `WorldScene` inside the village group at `BOOK.villageY`;
  typecheck clean.
- **Delivered (character workstream):** Blender 4.2.9 authoring pipeline at
  `tools/blender/build_mini_khuslen.py`; `public/models/mini-khuslen.glb`
  produced (2,179,000 bytes; 23,859 verts; 46,820 tris; 20 materials; 20 bones;
  actions `idle`, `walk`, `wave`; no image textures; one skin). It is **not yet
  the rendered avatar** — `WorldScene` still uses the procedural guide until an
  in-app side-by-side capture proves the GLB at least as close to the reference.
- **Delivered (QA workstream):** `docs/QA.md` audit, `tools/verify-endpoints.mjs`,
  `tools/perf-probe.mjs`, `tests/e2e/dev.playwright.config.ts`, extended
  `focus.spec.ts`/`hud.spec.ts`, and 11-checkpoint captures in
  `docs/captures/qa/`. Targeted runs: focus 6 passed; hud/entry/journey/
  plain-and-fallbacks 26 passed.
- **Fixed (orchestrator) — cream dome on narrow viewports.** At 600×844 and
  390×844 p=0 a cream mound appeared above the open book. A raycast probe showed
  the study dome hit at ~233 units; toggling scene objects proved the mound was
  the clear colour `#efe0c8` visible where the r145 study sphere was clipped by
  `CAMERA.far = 220` (the portrait pull puts the camera ~97–119 units out, so the
  far surface reaches ~232–263). Raised `CAMERA.far` to 320 in
  `src/world/config.ts`; fresh headless captures at both widths show the painted
  study backdrop and no mound.
- **Fixed (orchestrator) — POI camera focus wired.** `WorldScene` passes
  `poiFocus={focusTargetForPoi(selectedPoi)}` to `CameraDirector`, sharing its
  single focus blend with landmark focus; `focus` and `poiFocus` are mutually
  exclusive.
- **Fixed (orchestrator) — chapter 06 rounding (QA D-1/D-11).**
  `scrollToProgress` now uses `Math.ceil` on the destination, so Chrome's
  fractional-scroll truncation cannot land below a chapter threshold (375×839).
- **Fixed (orchestrator) — capture tooling (QA D-5).** `tools/capture.mjs` now
  hides `nextjs-portal` in every capture, not only clean runs, so review images
  no longer carry the dev-overlay badge.
- **Measured performance (QA):** 60.1 FPS average, 59.5 FPS 1% low, 0 long
  tasks at p≈.49 on this M1 desktop; 422 draw calls, 215,426 triangles,
  413 geometries, 25 textures at DPR 1. Draw calls exceed the ≤150 desktop
  target and remain an open optimisation item.
- **Open defects routed:** portrait opening fog washout (.18), garden/studio
  camera reachability at .65/.78, p=.50 inside-geometry (D-7) and p=.96 roofs
  (D-10) to camera/environment; Places menu clipping (D-2), chip close under the
  scrim (D-3), hydration (D-4), aria-modal semantics (D-9) and mobile HUD
  crowding to UI; GLB activation comparison to character.
- Temporary diagnostic scripts were removed from the repository root.

## 2026-12-10 — UI and environment deliveries

- **Delivered (UI workstream):**
  - D-2 Places menu: panel capped at `min(82vh, 760px)` with internal scroll
    and a two-column desktop grid; 17/17 place buttons fit at 1440×900, all 10
    POIs reachable and clickable at 390×844 (mouse and keyboard).
  - D-3 focus chip: rendered through a portal above the scrim (z 80); real
    clicks close the card and restore focus at 1440/390/320.
  - D-4 hydration: server `<html>` emits `data-motion="full"` with
    `suppressHydrationWarning`; Compass coordinates rounded to 3 decimals;
    hydration console filter empty.
  - D-9 semantics: `aria-modal` removed from both dialogs, which stay labelled
    and non-modal without a focus trap.
  - Mobile HUD crowding: chapter copy becomes a bottom sheet ≤430 px; zero
    horizontal overflow at 390×844 and 320×720; wordmark and controls do not
    overlap.
  - Chapter-jump regression check at 375×839: chapter 06 lands at .5203 and is
    the sole `aria-current="step"`.
  - Evidence: `docs/captures/ui-fix-*.png`; 22 targeted Playwright tests passed
    (hud, focus, entry) on desktop + Pixel 7; typecheck clean.
- **Delivered (environment workstream):**
  - D-10: endpaper mesh rotation `[π/2, 0, π]` makes the map caption read
    upright at p=.96; landmark shells retire at fold 0.04, removing the
    coplanar z-fight. `docs/captures/desktop-096.png` refreshed.
  - Endpoint parity: fresh hidden-HUD p=0 and p=1 captures byte-identical
    (sha1 `357f284c410f25adb65504589574ab1b7cb4a026`); ribbon, cover, page and
    fold transforms confirmed progress-driven.
  - Opening left page content confirmed present from the closed state.
  - Grass replaced with one merged 7-blade tuft geometry (900 high / 260 low
    instances, one draw); cobble texture rewritten (`cobble-v8`) as pale
    rounded flagstones. `CAMERA.far = 320` kept.
  - Typecheck clean; `tools/capture.mjs` run refreshed `docs/captures`.
- **Open after these deliveries:** portrait p=.18 fog washout (ENV measured
  full-level fog near 35 / far 140 against a ~120-unit camera; camera owner is
  choosing the side to change), p=.50 camera inside geometry, and focus at the
  endpoints blending into a retracted world (UI capture shows a dark frame when
  a garden/studio POI is focused at p=0). Both routed to the camera workstream;
  the orchestrator will apply any WorldScene fog change once, not twice.

## 2026-12-10 — GLB avatar activated (Mini KHUSLEN)

- **Delivered (character workstream):** `MiniKhuslenGlb.tsx` (drei `useGLTF`
  from local `/models/mini-khuslen.glb`, SkeletonUtils clone per mount, grounded
  by measured bounds, idle/walk/wave crossfades driven by the same path and
  presence logic, capture-mode determinism), `MiniKhuslenAvatar.tsx` selector
  (`?avatar=procedural` flips comparison), error boundary back to the procedural
  avatar. Procedural default restored in `MiniKhuslen.tsx`.
- **Fixed (character workstream):** the GLB froze in rest pose because an effect
  cleanup called `mixer.stopAllAction()`/`uncacheRoot()` and React 19 StrictMode
  runs cleanups immediately after mount in dev. The cleanup was removed with a
  comment; do not reintroduce mixer disposal there.
- **Integrated (orchestrator):** `WorldScene` now imports `MiniKhuslenAvatar`.
  Verified by me: `tsc --noEmit` exit 0; a fresh headless run requested only
  `http://127.0.0.1:3100/models/mini-khuslen.glb` (no external asset) with zero
  console/page errors; integrated screenshots at .28/.35/.65 show the GLB.
  Compared `docs/captures/char-glb-*` with `char-procedural-*` and the
  authoritative reference: the GLB's dark voluminous hair, high pink bows,
  cardigan, striped skirt, socks and loafers match; stride and contact shadow
  present.
- **Known limits recorded:** wave at .9 raised but partly occluded by hair and
  lamp post; no GLB "look back" beat; brief pop-in before the GLB loads.

## 2026-12-10 — Character follow-up: readable wave and emergence look-back

- **Delivered (character workstream):** the wave clip now sweeps the right arm
  toward the trailing camera, clearing the back hair; at the app's freeze time
  the hand sits ~0.99 m to the character's right and ~0.70 m above the left hand
  (Blender-measured). A new additive `lookback` clip layers a head/chest glance
  driven only by progress: smoothstep(0.252, 0.278, p) × (1 − smoothstep(0.36,
  0.44, p)), i.e. zero at p=.18, .5 and both endpoints; root heading still comes
  from the path. `MiniKhuslenGlb.tsx` converts the clip once via
  `AnimationUtils.makeClipAdditive` (blend-mode guard for remounts) and pauses
  it at 0.75 s; the no-disposal rule is preserved. GLB rebuilt:
  2,231,524 bytes, 33,251 verts, 46,820 tris, 4 actions × 60 channels, 20
  joints, 22 nodes, no images; a second rebuild reproduced identical animation
  accessors (max diff 0).
- **Verified by me:** `tsc --noEmit` exit 0; GLB structure inspected directly
  (animations idle/lookback/walk/wave; one skin; 0 images); reviewed
  `char-glb-p090-wave*.png` (arm and pink sleeve now clearly outside the hair
  silhouette, no lamp-post overlap), `char-glb-p028-closeup` (hair swung aside,
  cheek sliver visible) and `char-glb-p035` (turned head at the wide shot).
  Endpoint parity is untouched by construction (both new weights are 0 at
  p=0/1); full parity re-run still happens in the quiescent pass.

## 2026-12-10 — Draw-call batch (environment workstream)

- **Delivered (environment workstream):** `Book.tsx` construction rewritten to
  bake matrices into shared per-material buffers — 96 mesh instances → 30 draws
  — with the hinged cover/page refs and progress-driven fold path unchanged.
  `LandmarkBuilding.tsx` restricts shadow-map submissions to structural
  wall/roof/stone buckets; small fittings still render but no longer cast.
  Materials/geometries stay memoised and disposed; no per-frame clones.
- **Measured:** live before-state 243 calls at p=.49 (not the earlier 422 from
  QA's baseline, which no longer reproduced). After: **144 calls / 285,972
  tris / 160 geometries** at p=.49, 60.1 FPS average, 0 errors; p=0 and p=1 are
  39 calls. p=.65 remained 759 calls (from 804) because the hobby garden and
  studio layers dominated; a content-workstream task batched those later (see
  the garden/studio batching entry below).
- **Verified by me:** typecheck exit 0; reviewed refreshed `desktop-050-clean`,
  `desktop-065-clean`, `desktop-096` captures. The p=.50 inside-geometry
  composition is unchanged (camera-owned); .65 garden and .96 closing read
  clean.
- **Endpoint parity:** forward/reverse/repeated p=0 and p=1 all hash
  `bc6950c299ed6481539e3c9e7404e93f250f8b98`. The absolute hash moved from
  `357f284c…` because merged shadow-casting buckets changed a few contact-shadow
  pixels; parity itself holds. Final re-verification at quiescence still
  pending.

## 2026-12-10 — Parity verified on the integrated tree

`node tools/verify-endpoints.mjs --settle 320` passes: p=0 vs p=1, p=0 return and
p=0 after a reverse pass all differ by 0/1,296,000 pixels; all nine
forward/reverse checkpoints differ by at most 0.0001% (1 px); 0 console
errors, 0 page errors, 0 failed requests. Evidence copied to
`docs/captures/qa/qa-endpoints-integrated-320-summary.txt` and `.json` (full PNGs
in `/tmp/verify-endpoints-320`). The 2500 ms settle rerun remains part of the
final quiescent pass.

## 2026-12-10 — Garden/studio static batching (content workstream)

- **Delivered (content workstream):** `src/world/hobbies/StaticBatch.tsx` merges
  the static set pieces of `HobbyGarden` and `StudioCottage` once at mount —
  transforms baked relative to the batch root, buckets keyed by
  `material.uuid + castShadow + receiveShadow`, buffers disposed on cleanup,
  originals hidden rather than unmounted (StrictMode-safe one-shot
  `useLayoutEffect`). Baked parts under a 0.24 m bounding radius no longer cast
  shadows. POI ids, accessible names, focus poses, presence windows, hotspots,
  the gazebo light and string lights are unchanged.
- **Measured (probe, twice, independently):** p=.65 279 calls / 344,404 tris /
  256 geometries (from 759/345,488); p=.78 350 calls / 351,308 tris / 325
  geometries (from 1094/353,360). 60.1 FPS average, 59.5 1% low, 0 frames over
  33.4 ms, 0 long tasks, 0 console/page errors at both beats. The ≤150 desktop
  target is still missed; remaining calls are per-material colour buckets,
  shadow submissions, instanced batches, string-light lines, hotspot boxes and
  the village/book. Consolidating materials would visibly change the authored
  palette, so this is recorded as an accepted miss rather than degraded.
- **Verified by me:** `tsc --noEmit` exit 0; reviewed fresh headless captures at
  .65 and .78 (gazebo, piano, string lights, stream, character all present; no
  batching artefacts or shadow pops) and the workstream's headless pixel diff
  (mean 0.023/255 at .65, 0.124 at .78; endpoints 0.02–0.03%). Full parity
  rerun stays in the quiescent pass.

## 2026-12-10 — Final polish, diagnostics cleanup and quiescent verification

- **POI framings finalised.** All ten garden/studio focus poses were re-authored
  against headless captures and signed off as
  `docs/captures/final-poi-*.png` (reviewed as a 5×2 contact sheet). Notable
  fixes: garden-music now looks down past the gazebo railing and garlands
  instead of through them; studio-shelf stands clear of the inward-swung door
  leaf; studio-desk uses a door-side three-quarter view instead of sitting
  behind the chair; studio-window offsets east of the chair; studio-globe eases
  back to the room centre line; studio-daybed (v14) looks in from the cottage
  door so the whole bed reads at a diagonal, quilt and bow under the focus card,
  chair behind the card.
- **Studio daybed lighting.** A reading sconce (materials.glassWarm emissive
  sphere, point light `#ffc98f` 1.5/3.2, warm bounce fill `#ffd6a8` 0.6/2.8)
  lights the daybed corner; the fill is gated at medium quality and above.
- **Painted window view removed.** The studio window no longer carries a painted
  garden image; the real 3D garden is visible through a cut window, consistent
  with the rule that concept art is never a flat substitute on screen.
- **Fog full-level pair narrowed to 65 / 225** (`fog.near = 120 − level·55`,
  `fog.far = 260 − level·35`), clearing the portrait opening washout while
  leaving the endpoints at 120/260, so parity is untouched.
- **World composition fixes:** Landscape cluster relocated out of the guided
  sightline; shop-row camera key lifted so the .45–.52 stretch does not clip the
  street; globe finial geometry corrected.
- **Diagnostics removed.** The temporary `window.__scene` / `__camera` /
  `__THREE__` bridge in `WorldScene.tsx` was deleted; a repo-wide grep for the
  globals returns nothing and `tsc --noEmit` is clean.
- **Captures refreshed** with `node tools/capture.mjs`: 11 desktop checkpoints,
  six clean variants and four mobile checkpoints in `docs/captures/`. p=0 and
  p=100 match compositionally; mobile p=0 shows no cream dome. At .78–.90 the
  scroll path stays in the garden/porch and the studio interior is reached
  through the focus cards — an accepted camera-design trade-off, not a defect.
- **Quiescent verification on a production build** (port 3100, headless
  Chrome): `node tools/verify-endpoints.mjs` passes at both 320 ms and 2500 ms
  settle — all three endpoint comparisons and all nine forward/reverse
  checkpoints differ by 0/1,296,000 pixels; 0 application console errors, 0 page
  errors. The single recorded failed request is a cancelled Next.js RSC
  prefetch of `/work` (`net::ERR_ABORTED`), not a missing asset. Current
  evidence: `docs/captures/qa/qa-endpoints.json` and
  `qa-endpoints-summary.txt` (generated 2026-12-10T06:53Z). Earlier
  `settle320`/`settle2500` artifacts came from a pre-fix tool build during the
  parallel-edit window and were removed to avoid contradicting the current run.
- **Full suite:** `npm test` — **54 passed (58.3 s)** across desktop 1440×900
  and Pixel 7; `npm run typecheck` clean; `npm run build` successful.
- **Accepted residual nits:** hanging lavender bundles still brush the daybed's
  top edge, and the sconce's emissive sphere reads as a small bright dot above
  the headboard. Recorded, not blocking.

## 2026-12-10 — Village as front door; landmarks launch projects

Owner-directed simplification pass on top of the verified delivery. Work is
committed but its post-integration verification is **not yet run** — see the
pending list below.

- **Homepage.** `/` already rendered the journey and `/sketchbook` remains the
  alias; no routing change was needed. Checked both routes serve the same
  experience with `?tab=` and `#mementos` intact.
- **Header.** `SiteHeader` is now the wordmark only (no Work, Sketchbook or
  plain toggle). It stays CSS-hidden while `.journey` is on the page and is
  restored by the no-JS `<noscript>` rule. Plain mode moved to the footer and
  the plain-mode banner, both retained as 44 px targets on coarse pointers and
  reachable at 320 px. Removed the now-dead `.desktop-nav`, `.mobile-menu` and
  `.hud-link` CSS; the journey HUD no longer links to `/work` or carries a
  toggle.
- **Landmarks open projects.** One `launchProject(id)` path serves both the
  building hit mesh and the Places menu. Live projects open in a new tab via a
  transient real anchor (`target="_blank"`, `rel="noopener noreferrer"`); the
  departure `{tab, scrollY, progress}` is written to the session snapshot first.
  MEMENTOS OS has no live site and keeps its same-tab case study, now with
  `?from=${activeTab}` rather than the hardcoded `project`.
- **Return state.** New non-modal `ReturnToVillage` chip (`role="status"`,
  `aria-live="polite"`, never a dialog) names the project and restores the
  saved offset with `scroll-behavior:auto`, re-measures, and focuses the Places
  trigger. It does not move the village on its own. `replay` now also clears a
  stale departure so the chip cannot offer to scroll to the end after the book
  reopens; the journey end still resolves to the exact closed-book composition
  through the existing endpoint snapping.
- **Interpretation recorded in DECISIONS.md.** "Display actual project names on
  buildings" is satisfied by the existing `signTexture(landmark.name)` canvas
  signs (source-confirmed; a baseline capture shows `SOLARIS / OBSERVATORY`
  legible). No sign geometry was rebuilt.
- **Tests.** Added `tests/e2e/homepage-and-header.spec.ts` (4),
  `tests/e2e/landmarks-live.spec.ts` (4) and
  `tests/e2e/endpoint-composition.spec.ts` (1 desktop-only); updated
  `hud.spec.ts` and `plain-and-fallbacks.spec.ts` for the removed menu/toggle
  and the footer-based plain mode. `playwright test --list` loads 72 tests in
  11 files.
- **Verification status.** `npm run typecheck` is clean on the integrated tree.
  The full suite, production build and fresh endpoint/parity run have **not**
  been run since integration: the last successful `npm test` (54 passed),
  build and `tools/verify-endpoints.mjs` PASS all predate these edits. A
  baseline-only endpoint run (`docs/captures/qa/baseline-update/`, old build,
  every comparison 0/1,296,000 px) proves the prior composition was stable and
  replay-consistent, not that the new tree matches it.

### Pending on resumption

1. `npm run typecheck && npm run build && npm test` once, against a fresh
   production server on `127.0.0.1:3100` (the old preview was stopped).
2. Re-run `tools/verify-endpoints.mjs` for p=0, p=1, replay and
   forward/reverse parity, plus `tools/capture.mjs` at the 11 checkpoints.
3. Produce `docs/captures/qa/update-endpoint-p000.png`,
   `update-endpoint-p100.png` (written by the new endpoint spec) and a final
   `docs/captures/update-signs-p045.png`.
4. Expect the new specs to fail against any pre-change build; they encode the
   new contract (wordmark-only header, `Open <name> project` labels, footer
   toggle, return chip). Failures on a stale build are not regressions.

## Known blockers / owner inputs

1. **Avatar mesh/rig** — resolved: Blender 4.2.9 authored and the GLB is the
   default avatar, with the procedural guide as the load-failure fallback.
2. **Studio personal copy** — no approved bio, education, goals or contact copy exists. The studio shows catalog-verified material only and labels the gap; no invented personal facts.
3. **Audio** — no licensed audio files. Only synthesised, original WebAudio cues may be added, muted by default. The experience ships muted-only for now.
4. **Public deployment** — not authorised and not performed; the build is verified for a private local preview only.
5. **Virtual Gallery / Virtual Dog** — withheld pending artwork permissions/release approval and evidence respectively. AKA OS remains source-only and is never exposed in the world.

## Milestone status

| Milestone | Status | Notes |
| --- | --- | --- |
| P0 Reconcile/baseline | Complete | Docs merged; baseline 36/36 Playwright |
| P1 Book, opening, descent | Complete | Final desktop/mobile captures at all checkpoints; portrait fog fixed |
| P2 Character | Complete | GLB authored in Blender 4.2.9, in-app validated and activated; procedural fallback; readable wave and emergence look-back added |
| P3 Project village | Complete | Seven landmarks interactive by pointer and keyboard; Places index 17 entries; catalog restrictions verified |
| P4 Hobby garden/studio | Complete | Ten POIs with signed-off framings; garden/studio set-pieces batched; daybed sconce; catalog-only studio copy |
| P5 Fold-back/replay | Complete | Endpoint and forward/reverse parity: 0/1,296,000 px differ on a quiescent production build |
| P6 Polish/performance | Complete | Lighting/material polish; draw calls reduced (144/279/350 at .49/.65/.78); 60 fps measured; audio deferred (muted-only) |
| P7 Verification/preview | Complete | 54/54 Playwright tests, typecheck, build, endpoint/parity, captures; private preview only — public deployment needs separate approval |
