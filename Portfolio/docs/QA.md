# QA and verification — baseline audit

Status: preparation + baseline audit. The comprehensive suite has **not** been
run. The five implementation workstreams were still editing in parallel during
this pass, so everything below describes the app as observed on
2026-12-10 between 04:15 and 04:44 UTC. A passing contract is called out as a
pass; unfinished or nondeterministic behaviour is recorded as a defect.

No application source, package manifest, Next.js config, or
`tools/capture.mjs` was modified by QA. No server was started or stopped. The
pre-existing dev server at `http://127.0.0.1:3100` was used.

## Environment

- Repository: `/Users/athena/Desktop/athena_fall_2026/Portfolio`
- Node: `v22.23.5` via `export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"`
- Browser: Playwright 1.65.2, Chrome channel, `headless: true`
- Renderer: ANGLE Metal, Apple M1
- Endpoint viewport: 1440x900 at DPR 1, HUD and Next.js dev overlay hidden
- Perf viewport: 1440x900 at DPR 1, normal URL, dev overlay hidden
- Test viewports: Desktop Chrome 1440x900, Pixel 7 (412x839 viewport in
  Playwright; the 320px overflow check sets 320x720 explicitly)
- Reference images in `references/` were used for the visual observations.

## Tooling

### `tools/verify-endpoints.mjs`

Standalone Playwright script. No test runner and no webServer. It opens
`/?capture=1&quality=high`, waits for the canvas and
`window.__journeySetProgress`, then captures p=0, p=1, p=0 again on the same
page without reload, followed by a forward pass and a reverse pass over
`.08, .18, .28, .35, .5, .65, .78, .9, .96`. PNGs are compared without
dependencies by decoding data URLs into a blank page's 2D canvas.

Threshold: at most **0.15% of pixels differ** and **mean RGB channel delta
below 1.0**. Page errors, failed requests, WebGL fallback, or application
console errors also fail the run.

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
node tools/verify-endpoints.mjs --settle 320
node tools/verify-endpoints.mjs --settle 2500
```

Outputs: `qa-endpoint-*.png`, `qa-fwd-*.png`, `qa-rev-*.png`,
`qa-endpoints.json`, `qa-endpoints-summary.txt` under
`docs/captures/qa/`.

### `tools/perf-probe.mjs`

Standalone Playwright probe on the normal `/?quality=high` URL. It installs
long-task and long-animation-frame observers before app scripts, scrolls to
the middle of the journey (the capture hook is not present on the normal URL),
warms up for 2 s, samples requestAnimationFrame for 6 s, and reads renderer
telemetry when available.

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
node tools/perf-probe.mjs
```

Outputs: `qa-perf.json`, `qa-perf-p050.png`.

Limitation: rAF cadence measures compositor frame delivery, not the WebGL
renderer's internal draw rate. Exact p=.5 placement is not possible in normal
mode; the measured run reached p=0.4908 by scrolling.

### `tests/e2e/dev.playwright.config.ts`

QA-only config for targeted runs while the dev server is already running. It
mirrors the main config's projects and baseURL, but has **no webServer**, uses
`workers: 1`, `retries: 0`, and writes to `test-results/qa-dev`. The default
`playwright.config.ts` was never invoked in this pass because its webServer
runs a production build and would fight for port 3100.

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
npx playwright test --config=tests/e2e/dev.playwright.config.ts tests/e2e/focus.spec.ts
npx playwright test --config=tests/e2e/dev.playwright.config.ts \
  tests/e2e/hud.spec.ts tests/e2e/entry.spec.ts \
  tests/e2e/journey.spec.ts tests/e2e/plain-and-fallbacks.spec.ts
```

Targeted results actually obtained:

- `focus.spec.ts`: **6 passed** (3 cases x 2 projects), 28.2 s.
- `hud`, `entry`, `journey`, `plain-and-fallbacks`: **26 passed**
  (13 cases x 2 projects), 53.3 s. This count is the four listed files, not
  the whole suite.

The repository currently defines **50 tests in 8 files** (25 cases across two
projects). The comprehensive suite remains blocked until the orchestrator
confirms integration is complete.

## Endpoint and forward/reverse parity

Both runs used the same app state and same page. The only difference was the
settle time after each programmatic progress change. The results disagree with
each other, which is itself the finding: checkpoint parity is not stable.

### Run A — 320 ms settle

| Comparison | Differing pixels | % of frame | Mean delta | Result |
|---|---:|---:|---:|---|
| p0 vs p1 | 0 / 1,296,000 | 0.0000% | 0.0000 | PASS |
| p0 vs p0 after p1 | 0 | 0.0000% | 0.0000 | PASS |
| p0 vs p0 after reverse pass | 0 | 0.0000% | 0.0000 | PASS |
| .08 forward vs reverse | 1,238,215 | 95.5413% | 27.8972 | FAIL |
| .18 | 1 | 0.0001% | 0.0000 | PASS |
| .28 | 0 | 0.0000% | 0.0000 | PASS |
| .35 | 0 | 0.0000% | 0.0000 | PASS |
| .50 | 0 | 0.0000% | 0.0000 | PASS |
| .65 | 1,181,165 | 91.1393% | 46.5347 | FAIL |
| .78 | 0 | 0.0000% | 0.0000 | PASS |
| .90 | 0 | 0.0000% | 0.0000 | PASS |
| .96 | 1,295,998 | 99.9998% | 81.5695 | FAIL |

3 of 12 comparisons failed. Application console errors: **1** (hydration).
Page errors: 0. Failed requests: 0. Overall: **FAIL**.

Artifacts: `docs/captures/qa/qa-endpoints-settle320.json` and `.txt`.

### Run B — 2500 ms settle

| Comparison | Differing pixels | % of frame | Mean delta | Result |
|---|---:|---:|---:|---|
| p0 vs p1 | 0 | 0.0000% | 0.0000 | PASS |
| p0 vs p0 after p1 | 0 | 0.0000% | 0.0000 | PASS |
| p0 vs p0 after reverse pass | 133 | 0.0103% | 0.0014 | PASS |
| .08 forward vs reverse | 207,716 | 16.0275% | 11.4768 | FAIL |
| .18 | 414,212 | 31.9608% | 19.1088 | FAIL |
| .28 | 227,024 | 17.5173% | 10.7229 | FAIL |
| .35 | 243,082 | 18.7563% | 11.1885 | FAIL |
| .50 | 0 | 0.0000% | 0.0000 | PASS |
| .65 | 113,992 | 8.7957% | 5.4125 | FAIL |
| .78 | 83,787 | 6.4650% | 4.1275 | FAIL |
| .90 | 0 | 0.0000% | 0.0000 | PASS |
| .96 | 0 | 0.0000% | 0.0000 | PASS |

6 of 12 comparisons failed. Application console errors: **1** (hydration).
Page errors: 0. Failed requests: 0. Overall: **FAIL**.

Artifacts: `docs/captures/qa/qa-endpoints-settle2500.json` and `.txt`;
`qa-endpoints.json` currently duplicates this run.

### Interpretation

The endpoints are the strongest current result: p=0 and p=1 are pixel-identical
in both runs, and returning to p=0 on the same page is exact at 320 ms and
within a 133-pixel dev-overlay-level difference at 2500 ms. The three endpoint
comparisons pass in the longer-settle run.

Checkpoint parity does not. Failure sets are nearly inverted between runs:
320 ms fails `.08/.65/.96`, while 2500 ms fails `.08/.18/.28/.35/.65/.78`.
At `.08` the two runs differ by 95.5% versus 16.0%; `.96` differs by 99.9998%
versus 0%. That pattern is consistent with scene/material/asset state still
being applied after the first frame, not with a fixed camera offset. Forward
frames sampled early show placeholder magenta/neon-green materials; the reverse
pass later in the same page shows cream/sage materials. A screenshot comparison
therefore cannot be made deterministic by increasing settle time alone.

Required before this can pass: a read-only scene-ready signal (see D-6 and the
patch recommendations), and final materials/camera/geometry that are identical
at a given progress regardless of traversal order. The endpoint verifier is
ready to prove it; it must not be weakened to a visual "looks similar" check.

## Performance probe

Current clean run, `docs/captures/qa/qa-perf.json`:

- Average: **60.1366 FPS** (16.6288 ms mean frame time)
- 1% low: **59.5238 FPS** (16.8 ms)
- p95: **16.7 ms**; p99: **16.8 ms**; slowest frame: **16.8 ms**
- Frames over 33 ms: **0**; frames over 50 ms: **0**
- Long tasks: **0**; long-animation frames: **0**
- Sampled frames: 361 over 6003 ms, after a 2 s warmup
- Progress achieved: **0.4908**, via document scroll (capture hook unavailable)
- WebGL: ANGLE Metal, Apple M1; canvas 1440x900 at DPR 1
- JS heap used: **77,468,013 bytes**
- Renderer telemetry: **422 draw calls**, **215,426 triangles**,
  **413 geometries**, **25 textures**

Summary result: measurement pass, with 1 hydration console error and 0 page
errors.

A preserved earlier clean run (`qa-perf-era1.json`) measured 60.1186 FPS with
408 draw calls and 194,934 triangles. One earlier sample was contaminated by a
dev rebuild and reported about 39.8 FPS average with a ~1016.6 ms frame; it was
discarded and is not part of the evidence above. The clean number is a
compositor cadence result on an M1 desktop and does not establish the
MASTER_SPEC 30 fps mobile target, which has not been profiled.

### Post-batching re-measure (2026-12-10)

The 422-call baseline above did not reproduce on the live tree before the
optimisation pass (the avatar GLB and later scene work had changed the scene):
the live before-state measured **243 calls / 302,230 tris / 280 geometries /
44 textures** at p=.49. After the environment workstream batched Book.tsx into
per-material buffers (96 → 30 meshes) and restricted landmark shadow
submissions to structural buckets:

- p=.49: **144 calls / 285,972 tris / 160 geometries / 44 textures**, 60.1 FPS
  average, 0 console/page errors. Under the ≤150 desktop target.
- p=.5 capture-mode cross-check: 138 calls / 285,182 tris.
- p=.08: 47 calls; p=0 and p=1: 39 calls / 10,220 tris each.
- p=.65: 759 calls / 345,488 tris after the environment pass (down from 804),
  routed to the content workstream at the time.
- p=.78: 1094 calls / 353,360 tris before content batching.
- After the content workstream added `src/world/hobbies/StaticBatch.tsx`
  (one-shot per-material merge of the garden and studio set pieces) and dropped
  shadow casting for baked parts under a 0.24 m bounding radius:
  p=.65 **279 calls / 344,404 tris / 256 geometries**;
  p=.78 **350 calls / 351,308 tris / 325 geometries**; 60.1 FPS average, 0
  frames over 33.4 ms, 0 long tasks, 0 console/page errors on both probes.
  Orchestrator reran the probe independently: 279 calls / 344,404 tris at .65
  and 350 calls / 351,308 tris at .78, same FPS and zero errors.
- The ≤150 desktop draw-call target is not reached in the garden/studio beat.
  Remaining calls are the authored per-material palette (36 garden + 46 studio
  materials split by cast/receive), shadow submissions, 55 instanced batches,
  string-light lines, ten hotspot boxes and the village/book. Consolidating
  materials or removing more shadows would visibly alter the authored look, so
  the target is recorded as missed rather than met by degradation.
- Visual regression check (content workstream, headless pixel diff): .65 mean
  delta 0.023/255 and 0.07% pixels changed; .78 mean 0.124 and 0.46% changed
  (avatar/camera settle and HUD, not set geometry); p=0 0.02%, p=1 0.03%.
- Endpoint parity: forward, reverse and repeated p=0/p=1 captures hash to
  `bc6950c2…`; the absolute hash changed from the earlier `357f284c…` because
  Book batching legitimately altered a few contact-shadow pixels. (The content
  batch is used only inside the garden/studio group, which is invisible at both
  endpoints.)

## Contract tests that passed

- Ten chapters render and are navigable; chapter jump lists ten entries and
  marks the active one; targeting chapter 04 at threshold .35 activates chapter
  04 on desktop and mobile.
- Capture hook exists in capture mode; controls expose expected states at
  endpoints.
- 320px viewport has no horizontal overflow (scrollWidth - innerWidth <= 1px);
  wordmark, chapter jump summary, Places trigger, plain toggle, compass,
  controls, and skip link stay inside the viewport.
- Entry route `/` renders the experience; existing entry tests pass.
- Plain mode, stored plain preference, WebGL failure fallback, no-JavaScript
  story, and reduced-motion written journey all pass on desktop and mobile.
- Places menu indexes **7 landmarks + 10 garden/cottage objects = 17 items**;
  focus starts on the first landmark; End moves focus to the last item and
  scrolls it into the panel viewport.
- Object dialog opens with the correct title, `data-poi`, role and heading;
  scroll is locked; Escape closes it, restores `.places-menu-trigger` focus,
  restores document overflow, and restores the exact scroll position.
- Real-scroll case at p=.62: the sticky-stage regression is fixed. While the
  object card is open the stage is pinned to the viewport (`position: fixed`,
  full viewport rect), wheel does not move the document, and closing restores
  the exact scroll position, stylesheet position, and a non-zero canvas.

## Test coverage added in this pass

- `tests/e2e/focus.spec.ts`: menu index, keyboard roving, End/Home, dialog
  scroll lock, chip text, focus restoration, and the real-scroll pinned-stage
  regression check.
- `tests/e2e/hud.spec.ts`: capture-hook endpoint/control contract, ten-entry
  chapter jump with active state and threshold targeting, 320px overflow.
- `tests/e2e/dev.playwright.config.ts`: no-webServer targeted runner.

`FocusPanel`/landmark cards, Places menu clipping, chip pointer close, garden
and studio hotspot picking, performance assertions, forced context loss, and
replay remain outside the current specs. They are in the post-integration
matrix below.

## Visual audit against references

These are current-state observations from browser captures. They are not
claims that unfinished content is accepted.

- **p=0** (`qa-endpoint-p0-start.png`): the closed book is readable and
  coherent, with a warm parchment field and gold detail. It is flatter and
  simpler than `references/01-book/closed-enchanted-book.png`; the botanical
  gold framing and dimensional cover are not yet matched.
- **p=.08** (`qa-fwd-008.png` vs `qa-rev-008.png`): forward shows a
  neon-green page; reverse shows a cream page. The reference pop-up village
  expects warm paper, pastel cottages, and soft depth.
- **p=.18** (`qa-fwd-018.png` vs `qa-rev-018.png`): forward has a saturated
  magenta ground and deep-blue book border; reverse has green ground and a
  cream/gold page edge. The reference expects a cream gilded page margin,
  pastel cottages, a stream/plaza, pink clouds, and soft hills.
- **p=.28 and p=.35** (`qa-fwd-028.png`, `qa-fwd-035.png` and reverse pairs):
  ground colour flips between magenta and green. Façades are low-poly and the
  avatar is simple; `references/03-world-transition/street-level-avatar.png`
  calls for a detailed pastel street with flowers, awnings, and warm haze.
  The exact avatar in `references/04-mini-khuslen/` is not yet evaluated at
  usable scale.
- **p=.50** (`qa-fwd-050.png`, `qa-perf-p050.png`, `desktop-050-clean.png`):
  the frame is a near-blank dark brown close-up/inside geometry. It is
  unusable as a journey checkpoint. This is consistent with the known
  camera-inside-a-wall defect in `PROGRESS.md`.
- **p=.65** (`qa-fwd-065.png`): the garden has a piano gazebo, chess table,
  stream, and lights, but the ground is magenta and the set is low-poly.
  `references/06-hobby-district/library-chess-music-garden.png` expects denser
  roses, stonework, and pastel detail.
- **p=.78** (`qa-fwd-078.png`): shows garden/studio set pieces rather than the
  inventor's cottage interior with desk, laptop, books, brass globe, and lamp
  implied by `references/07-personal-studio/inventor-cottage.png`.
- **p=.96** (`qa-fwd-096.png`, `desktop-096.png`): overlapping
  semi-transparent roof planes are visible, and the page caption reads
  mirrored. `references/08-closing/aerial-return-to-book.png` expects a clean
  aerial return to the book.
- **p=1** (`qa-endpoint-p1.png`): pixel-identical to p=0, which is the desired
  bookend.
- Capture evidence from the shared tool still shows the Next.js dev overlay
  "1 Issue" badge because `tools/capture.mjs` does not hide `nextjs-portal`.
  QA's endpoint and perf tools do hide it; the badge is a capture-tool gap,
  not a parity result.

## Places menu and focus chip measurements

Fresh observation at 1440x900, capture PNG
`docs/captures/qa/qa-places-menu-1440.png`:

- 17 items in 2 groups; panel height 470 px; top 79.1; bottom 549.1.
- `max-height: min(62vh, 470px)`; `overflow-y: auto`; scrollHeight 957;
  clientHeight 468.
- First POI `garden-chess` occupies top 515.9 to bottom 565.7, so it is
  partially clipped. The other nine POI rows are fully below the panel
  viewport. This corrects an earlier shorthand that all ten rows were clipped:
  one is partial, nine are not visible without scrolling.
- The focused row does scroll into view when moved with End, so keyboard users
  can reach the POI group. Mouse users see only the first partial POI row as a
  scroll affordance.

Focus chip (`qa-poi-garden-chess.png`):

- Chip rect: left 1358, top 94, 28x28 button inside a pill.
- At the close-button centre, `document.elementFromPoint` returns
  `.focus-panel-scrim`, not the button. A Playwright click on
  "Close the focus card" timed out after 2.5 s by pointer interception; the
  dialog stayed open. Escape does close it and restores focus, scroll, and
  overflow correctly.
- Cause: the chip lives inside `.journey-hud` (`z-index: 2`), while the focus
  layer is `z-index: 60` with an intercepting scrim. The control is visible
  through the dimming but not clickable.

## Accessibility audit (static + browser contract)

Present and working:

- `PoiPanel` and `FocusPanel` use `role="dialog"`, `aria-labelledby`, and focus
  their close button on mount.
- Close buttons have accessible names; Escape closes; focus is restored to the
  remembered origin or `.places-menu-trigger`; document scroll and overflow are
  restored exactly.
- `PlacesMenu` trigger has `aria-expanded` and `aria-controls`; the panel has
  `role="group"` and `aria-label="Places in the village"`; arrow keys, Home,
  End, Escape, and outside-pointer close work; focus returns to the trigger.
- Menu item `min-height` is 46 px, meeting the 44 px touch target guidance.
- Skip link, chapter `aria-live` updates, and the written plain/reduced story
  are present.

Risks and gaps:

- Both dialogs set `aria-modal="true"` but do not make the background inert or
  `aria-hidden`, and they intentionally do not trap focus (MASTER_SPEC says
  "Do not trap focus"). The semantics overstate modality. Recommendation:
  either remove `aria-modal` and present these as non-modal cards, or make the
  background inert while keeping a visible close path.
- Dialog close buttons measure 28x28 px. That meets WCAG 2.5.8's 24x24
  minimum but is below the 44x44 mobile best practice.
- The focus-chip close control is not pointer reachable while the scrim is up
  (see D-3).
- Color contrast was **not** programmatically audited in this pass. No axe or
  equivalent dependency is installed and no manual contrast sweep was done;
  parchment/copper text pairs, disabled controls, and focus indicators remain
  to be measured after visual integration.
- No screen-reader session was run. Keyboard and DOM semantics were inspected
  in Chromium only.
- The 320px check proves no horizontal overflow, not that all long labels wrap
  without overlap; overlap is assessed visually.

## Defect register

Severity is for the current build, not an assignment of blame.

| ID | Severity | Observation | Evidence | State |
|---|---|---|---|---|
| D-1 | Medium | Chapter jump to chapter 06 at 375x839 lands at progress 0.5199, below the .52 threshold, so chapter 05 remains active. Fractional scroll position rounds down. | `tests/e2e/hud.spec.ts` header; measured 1396/2685 | Fixed 2026-12-10: `scrollToProgress` uses `Math.ceil` |
| D-2 | Medium | Places menu clips the POI group: 470px panel with 957px content; first POI partially clipped, nine fully below. Keyboard End can reach them; mouse discovery is weak. | `qa-places-menu-1440.png`; panel metrics above | Fixed 2026-12-10 (UI): capped panel with internal scroll, two-column desktop grid; 17/17 buttons fit at 1440, all POIs clickable at 390. |
| D-3 | Medium | Focus chip close button is under the scrim and cannot be clicked; click times out. Escape still works. | `qa-poi-garden-chess.png`; hit-test returns `.focus-panel-scrim` | Fixed 2026-12-10 (UI): chip portalled above the scrim (z 80); real click closes and restores focus at 1440/390/320. |
| D-4 | Medium | One hydration console error on every load: server `<html>` lacks `data-motion`, and Compass SVG coordinates serialize with different trailing digits. | Console error in all QA JSON; source lines below | Fixed 2026-12-10 (UI): server default `data-motion="full"` + `suppressHydrationWarning`; Compass coordinates rounded; console filter empty. |
| D-5 | Low (tooling) | Shared `tools/capture.mjs` does not hide `nextjs-portal`, so captures include the dev "1 Issue" badge. QA tools do hide it. | `docs/captures/*.png`; `tools/capture.mjs` line 55 | Fixed 2026-12-10: dev portal hidden in every capture |
| D-6 | High | Forward/reverse checkpoint parity is nondeterministic: 3/12 fail at 320ms settle, 6/12 at 2500ms, with inverted failure sets. Placeholder materials and late scene updates persist across traversal. | Orchestrator rerun 2026-12-10 05:31Z on the integrated tree (GLB avatar + batched book): endpoints 0/1,296,000 px differ; all nine forward/reverse checkpoints 0.0000–0.0001% diff; 0 console/page errors; `Overall: PASS` (`/tmp/verify-endpoints-320`). 2500 ms settle rerun pending at quiescence. | Fixed 2026-12-10 (320 ms); 2500 ms re-check pending |
| D-7 | High | p=.50 frames show dark interior/inside-geometry close-up; unusable checkpoint. | `qa-fwd-050.png`, `qa-perf-p050.png` | Open; already tracked in PROGRESS |
| D-8 | High (visual) | Multiple checkpoints do not match cozy-fantasy references: neon/magenta placeholder grounds, low-poly façades, simplified avatar, p=.78 not the studio interior. | `qa-fwd-*.png`, `qa-rev-*.png`, reference images | Open; content workstream |
| D-9 | Low | `aria-modal="true"` with no inert background and no focus trap overstates modality. Intentional no-trap decision documented. | `PoiPanel.tsx`, `FocusPanel.tsx`; MASTER_SPEC | Fixed 2026-12-10 (UI): `aria-modal` removed; dialogs remain labelled, non-modal, no trap. |
| D-10 | Medium | p=.96 has overlapping semi-transparent roof planes and a mirrored page caption. | `qa-fwd-096.png`, `desktop-096.png` | Fixed 2026-12-10 (ENV): endpaper mesh rotation corrected so caption reads upright; shells retire at fold 0.04 removing coplanar z-fight. Re-checked in `desktop-096.png` (13:01). |
| D-11 | Medium | Chapter 06 at .52 is not robust to fractional pixels (same root as D-1); `scrollToProgress` needs ceil/epsilon and an assertion. | `SketchbookExperience.tsx:188` | Fixed 2026-12-10 with D-1 |
| D-12 | Low | Capture hook is absent on the normal URL, so perf probe cannot hold p=.5; it measured p=.4908 by scroll. | `qa-perf.json` | Accepted limitation; exact-mode perf can be added if hook is exposed |

## Source and tooling patches required from the orchestrator

QA did not apply these. They are precise recommendations based on the measured
defects.

### 1. Hydration mismatch — `src/app/layout.tsx:28`

The pre-paint script sets `data-motion` before hydration, but the server HTML
has no such attribute. Add a server default and suppress the expected
reduced-motion override on the `<html>` element:

```tsx
<html
  lang="en"
  data-motion="full"
  suppressHydrationWarning
  data-plain={plain ? "true" : undefined}
>
```

Keep the pre-paint script. `suppressHydrationWarning` is scoped to this
element's attributes; it does not hide descendant mismatches.

### 2. Hydration mismatch — `src/components/journey/Compass.tsx:77-80, 98-99, 109-110`

Round every computed SVG coordinate to a stable decimal so server and client
serialization agree. Apply to tick endpoints and landmark centres:

```tsx
const round = (value: number) => Number(value.toFixed(3));
// ticks
x1={round(x1)} y1={round(y1)} x2={round(x2)} y2={round(y2)}
// landmarks
cx={round(x)} cy={round(y)}
```

Alternatively compute the geometry only after mount, but rounding is smaller
and keeps server-rendered content.

### 3. Chapter-jump rounding — `src/components/journey/SketchbookExperience.tsx:181-193`

Use a ceiling on the destination so a fractional CSS pixel cannot round below
the chapter threshold:

```tsx
top: Math.ceil(top + total * clamp(value)),
```

The browser clamps an over-scroll at the document end. This fixes chapter 06 at
.52 without changing threshold data. Add a spec that jumps to every chapter at
375x839 and 412x839 and asserts the expected `aria-current="step"`.

### 4. Places menu clipping — `src/app/globals.css:2194-2208`

Raise the panel cap and, on wider viewports, use two columns so the ten POIs do
not sit below a single 470px scroll area:

```css
.places-menu-panel {
  width: min(320px, calc(100vw - 2.4rem));
  max-height: min(82vh, 760px);
}

@media (min-width: 720px) {
  .places-menu-panel {
    width: min(560px, calc(100vw - 2.4rem));
  }
  .places-menu-list {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 0.4rem;
  }
}
```

Keep `overflow: auto` and `overscroll-behavior: contain`. Re-run the focus spec
that asserts End focuses `studio-daybed` and that it is in view. If the design
intends a narrower parchment menu, an alternative is a taller single column
plus a sticky group heading; do not hide the POI group behind an unlabelled
scroll.

### 5. Focus chip stacking — HUD/panel composition

Preferred: render the focus chip outside `.journey`/`.journey-hud` as a
sibling of the focus panel at the document root, in a fixed layer above the
scrim (z-index greater than 60). The chip needs the selected title, swatch,
and close handler, which currently live in `JourneyHud`; lift that state or
portal the chip.

Minimal safe alternative: while a card is open, remove the chip's close button
and make the pill non-interactive (`aria-hidden` status text only), relying on
the card's own close control and Escape. Do not leave a visible control under
an intercepting scrim. After either change, add a click test for the chip close
in `focus.spec.ts`; it currently only checks the chip text.

### 6. Capture badge — `tools/capture.mjs:55-57`

The orchestrator owns this file. Add the dev-overlay rule for every capture,
not only `clean`:

```js
await page.addStyleTag({
  content: "nextjs-portal{display:none !important}",
});
```

Place it after the canvas wait and before the screenshot loop, outside the
`if (clean)` block. Optionally keep the HUD rule where it is.

### 7. Readiness signal for deterministic parity

Expose a read-only signal once the scene, materials, and assets for the current
progress are committed, for example `window.__journeyReady` or
`window.__journeyStats.ready`, plus the progress value it refers to. The
endpoint verifier can then wait for readiness instead of a fixed settle time.
Do not expose mutable project data. This is the only reliable way to distinguish
"still loading placeholders" from a genuine forward/reverse camera or material
defect.

### 8. Camera and content workstreams

- p=.50 camera must not sit inside building geometry (D-7).
- p=.96 roof plane overlap and mirrored caption (D-10).
- Final pastel materials must replace magenta/neon placeholders and be stable
  in both traversal directions (D-8, D-6).
- p=.78 studio content must match the inventor's cottage target or the
  narrative text must be reconciled with what is shown.

## Planned post-integration test matrix

Do not treat any row as executed until the orchestrator confirms integration.

### Journey and parity

- Endpoint p0/p1/p0-return/p0-after-reverse image equality at 1440x900 and one
  mobile size, with HUD and dev overlay hidden.
- Forward/reverse parity at all nine checkpoints after readiness signal, not
  after a fixed sleep.
- Ten chapters, thresholds, adjacent controls, chapter jump for every chapter
  at desktop and narrow mobile widths (catches D-1/D-11).
- Scroll to 0, 1, and back with keyboard and wheel; verify `data-progress`
  settles within tolerance and no horizontal overflow.
- Replay/reset from the closing state returns to p=0 and a live canvas.

### Fallbacks and modes

- Plain query and stored preference, reduced motion, no JavaScript, forced
  WebGL failure, and context loss; each must expose readable story content and
  working links.
- No-JS should not leave a blank scroll track or focusable dead controls.
- Reduced motion must not animate the camera; static written journey remains
  navigable.

### Places, POIs, and focus

- 7 landmarks + 10 POIs index; group labels and counts.
- Menu clipping: every item reachable by mouse and keyboard; focused item in
  viewport; Escape/outside close restores trigger.
- Landmark `FocusPanel` and POI `PoiPanel`: title, `data-*`, close on button
  and Escape, focus restoration, exact scroll and overflow restoration.
- Chip close by pointer, keyboard, and Escape once D-3 is fixed.
- Real document scroll (not capture mode) at several progress values pins the
  stage while locked and restores it exactly, with a non-zero canvas.
- Modal semantics: either `aria-modal` matches actual inertness, or it is
  removed; background controls are not simultaneously focusable without an
  announced modal.
- Hotspot picking in the 3D canvas once a stable test hook exists; do not
  simulate it through internal React state.
- Privacy check: every POI/landmark string contains only catalogue-safe,
  approved copy; no AKA OS, unreleased projects, or personal data.

### Accessibility

- Keyboard-only pass through skip link, header, journey controls, chapter
  jump, Places menu, both card types, and footer.
- Focus visibility and focus order at 320px and desktop.
- Contrast measurement for parchment/copper, muted labels, disabled controls,
  and focus rings; document ratios.
- Touch targets: 24x24 WCAG minimum and 44x44 best practice, especially dialog
  close buttons and chip controls.
- Headings and landmark structure; `aria-live` chapter announcements do not
  spam on every scroll frame.
- Screen-reader smoke test (VoiceOver on macOS at minimum) for the dialog and
  menu contracts.

### Visual

- Capture all 11 checkpoints plus mobile at final materials; compare against
  `references/` category by category.
- p=.50 must show intentional scene content, not interior geometry.
- p=.78 studio interior and p=.96 aerial return must match narrative and
  reference intent.
- Check text mirroring, z-fighting, transparent roof sorting, page-edge
  gilding, avatar identity, and pastel palette consistency.
- Capture with the dev overlay hidden; verify `tools/capture.mjs` no longer
  shows a badge.

### Performance and resilience

- Desktop 60 fps target and mobile 30 fps target, measured with rAF plus
  renderer telemetry; report 1% low and long tasks.
- Draw calls/triangles for each quality tier; verify quality reduction works.
- Slow network and blocked asset requests: no blank permanent stage, fallback
  remains usable.
- Forced WebGL context loss and recovery.
- Memory after forward/reverse/replay cycles; no unbounded growth.
- Console and page-error budget for a full journey: zero application errors
  (the known hydration error must be fixed before this gate).

## Evidence inventory

All under `/Users/athena/Desktop/athena_fall_2026/Portfolio/docs/captures/qa/`:

- `qa-endpoints.json`, `qa-endpoints-summary.txt` — **current canonical run**
  (2026-12-10T06:53Z, settle 2500 ms). The earlier `settle320`/`settle2500`
  artifacts came from a pre-fix tool build during the parallel-edit window and
  were removed.
- `qa-endpoint-p0-start.png`, `qa-endpoint-p1.png`,
  `qa-endpoint-p0-return.png`, `qa-endpoint-p0-reverse.png`
- `qa-fwd-{008,018,028,035,050,065,078,090,096}.png`
- `qa-rev-{008,018,028,035,050,065,078,090,096}.png`
- `qa-perf.json`, `qa-perf-era1.json`, `qa-perf-p050.png`
- `qa-places-menu-1440.png`, `qa-poi-garden-chess.png`
- `qa-live-320.png`, `qa-live-desktop.png`
- hydration/plain captures (`qa-hydration-*.png`, `qa-plain-*.png`)

Temporary diagnostic scripts `tmp-qa-hud-probe.mjs`,
`tmp-qa-jump-probe.mjs`, and `tmp-qa-poi-probe.mjs` were removed after this
audit; their coverage now lives in `tests/e2e/hud.spec.ts` and
`tests/e2e/focus.spec.ts`.

## Orchestrator addendum (2026-12-10, after the audit)

This audit ran while five agents were actively editing the same dev server. The
audit's own screenshots show magenta/neon-green "placeholder" materials at .08
and .18; those colours appear in no committed palette. Combined with the
inverted failure sets between the 320 ms and 2500 ms runs and the fact that the
canvas subtree was being rewritten between captures, the most likely cause of
the D-6 parity failures is dev-server HMR / mid-edit module state during the
forward pass, not a camera or material defect in the app. D-6 must be re-measured
on a quiescent tree before any parity fix is designed; a readiness signal is
still worth adding, but it should not be used to paper over a real difference.

Fixed by the orchestrator since the audit:

- **D-1 / D-11** — chapter-jump destination now uses `Math.ceil`, so a
  fractional scroll offset cannot land below the threshold (375×839). No data
  threshold changed.
- **Cream dome on narrow viewports (not in the register)** — `CAMERA.far` was
  220 and clipped the r145 study dome at portrait-pulled camera positions,
  showing the clear colour as a cream mound at p=0. Set to 320 in
  `src/world/config.ts`; verified by headless captures at 600 and 390 px.
- **POI focus wiring** — `WorldScene` now passes `poiFocus` from the
  interactions registry into `CameraDirector`, sharing its single focus blend
  with landmark focus.

Still open and assigned:

- UI agent: D-2 places-menu clipping, D-3 chip close under the scrim, D-4
  hydration, D-9 aria-modal semantics, mobile HUD crowding, dialogue-card height.
- Camera agent: portrait-opening fog washout at .18, garden/studio camera
  reachability at .65/.78, D-7 (p=.50 inside geometry).
- Environment agent: D-10 roofs and mirrored caption, ribbon/endpoint parity
  contributors, opening left-page illustration.
- Character agent: in-app GLB vs procedural comparison and activation decision.
- Orchestrator: D-5 capture-tool badge, re-run endpoint/parity and full suite on
  a quiescent tree after all workstreams report.

## Final verification addendum (2026-12-10, quiescent production build)

Every item previously "still open" in the sections above was re-checked on the
integrated tree with no other agents editing and a production build on port
3100 (headless Chrome, 1440×900, capture mode, ambient motion frozen).

- **Endpoint and forward/reverse parity — PASS.** `node
  tools/verify-endpoints.mjs --settle 2500` (and the 320 ms run before it):
  p=0 vs p=1, p=0 return, and p=0 after a reverse pass each differ by
  **0/1,296,000 pixels** (mean Δ 0.0000, max Δ 0). All nine checkpoints
  (.08–.96) likewise differ by 0 pixels. 0 application console errors, 0 page
  errors. The one failed request is a cancelled Next.js RSC prefetch of
  `/work` (`net::ERR_ABORTED`), not a missing asset. Evidence:
  `docs/captures/qa/qa-endpoints.json`, `qa-endpoints-summary.txt`.
- **Camera compositions.** The p=.50 inside-geometry defect is resolved in the
  final captures; garden/studio focus poses are signed off as
  `final-poi-*.png`; .65 garden, .78 porch and .96 aerial return read clean.
  Interiors at .78–.90 are reached through the focus cards (the scroll path
  stays in the garden/porch) — accepted design trade-off.
- **Visual defects from the audit:** p=.96 roof sorting and mirrored caption
  fixed (endpaper rotation); menu clipping, chip pointer close, hydration,
  aria semantics and mobile HUD crowding fixed by the UI workstream and
  covered by `hud.spec.ts`/`focus.spec.ts`.
- **Fallbacks and accessibility contracts:** plain, reduced-motion, no-JS and
  WebGL-failure tests all pass on desktop and Pixel 7; no horizontal overflow
  at 320 px.
- **Performance (measured, not asserted):** 60.1 FPS average / 59.5 FPS 1% low
  with 0 long tasks at p≈.49 on this M1 desktop; draw calls 144 at .49, 279 at
  .65, 350 at .78, 39 at the endpoints. The ≤150 desktop target is still missed
  at the dense beats and recorded as an accepted miss (see DECISIONS.md).
- **Suite:** `npm test` — **54 passed (58.3 s)**; `npm run typecheck` clean;
  `npm run build` succeeded.

## Bottom line

All P0–P7 milestone acceptance checks now hold on a quiescent tree: one
continuous scene, numeric endpoint equality and zero-pixel forward/reverse
parity, ten-chapter journey, ten signed-off POI framings, keyboard/touch focus
flow, plain/reduced/no-JS/WebGL fallbacks, honest catalog and evidence labels,
and a passing 54-test suite on desktop and mobile. The experience is verified
for a **private local preview only**.

Remaining limitations are documented, not hidden: draw calls exceed the ≤150
desktop target at dense beats; audio is not produced (ships muted-only); the
studio carries no invented personal copy; Virtual Gallery and Virtual Dog stay
withheld; and public deployment has not been authorised or performed.
