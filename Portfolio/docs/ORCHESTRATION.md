# Orchestration — parallel workstreams

Owner instruction: execute all remaining milestones autonomously with parallel
subagents, one shared architecture, no conflicting file changes. This file is
the contract every workstream follows. The orchestrator (main session) is the
only integrator and the only owner of shared files.

## Shared rules

1. **Never start or stop a server; never run `npm run build` or `npm test`.**
   A dev preview is already running at `http://127.0.0.1:3100`
   (`?capture=1` exposes `window.__journeySetProgress(p)`). Use
   `node tools/capture.mjs` only if your scope needs visual evidence.

   **Headless only.** Every browser automation run must launch headless
   (`headless: true`, Playwright's default). Never use `--headed`, `--ui`, or
   open the site in a GUI browser; never leave visible Chrome windows. Reuse one
   browser instance, close contexts when done, and inspect PNG captures from
   disk.
2. **Typecheck only** to validate: `export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"; npx tsc --noEmit`.
   Do not install packages or edit `package.json`.
3. **Stay inside your file list.** If a change is needed elsewhere, report the
   exact patch instruction instead of editing. Respect existing uncommitted work.
4. **Pure progress:** every structural transform is a pure function of `p`.
   Ambient motion is time-based only and is disabled in capture mode. Endpoints
   p=0 and p=1 must stay numerically identical.
5. **Privacy/canon:** no AKA OS, Virtual Gallery or Virtual Dog in the world.
   Project copy only from `src/data/projects.ts`. Never invent bio, contact,
   education, credits or personal facts. No new external assets or services.
6. **Art direction:** cozy pastel storybook fantasy — lavender/plum, blush
   pink, warm cream, antique gold, sage/forest green, honey window light, soft
   atmospheric haze, rounded hand-built architecture. Match
   `references/cozy-fantasy-master-board.png` and the numbered reference images.
   No flat concept-image substitutes, no conventional HTML cards inside the 3D
   journey.
7. **Evidence honesty:** describe procedural work as procedural; never claim
   Blender rigging, performance or visual success without a capture or log.

## File ownership

| Workstream | Owns (write) | Must not touch |
|---|---|---|
| Orchestrator | `src/world/WorldScene.tsx`, `src/world/timeline.ts`, `src/components/scene/SketchbookCanvas.tsx`, `src/components/journey/SceneMount.tsx`, `src/components/journey/SketchbookExperience.tsx`, `src/app/page.tsx`, `src/app/sketchbook/**`, `src/data/journey.ts`, docs (`PROGRESS`, `DECISIONS`, `ASSETS`, `ORCHESTRATION`) | workstream-owned files except by integration |
| ENV — environment, architecture, materials | `src/world/village/**`, `src/world/book/**`, `src/world/assets/**`, `src/world/lib/**`, additive constants in `src/world/config.ts` | camera, character, data, experience |
| CHAR — Mini KHUSLEN | `src/world/character/**`, `public/models/**`, `tools/blender/**` | environment, camera, data, experience |
| CAMERA — cinematic camera | `src/world/camera/**` | environment, character, data, experience |
| CONTENT — hobbies, studio, interactions | `src/world/hobbies/**` (new), `src/world/studio/**` (new), `src/world/interactions/**` (new), `src/data/hobbies.ts` (new), `src/data/landmarks.ts` | `Village.tsx`, `WorldScene.tsx`, HUD/CSS |
| UI — HUD, panels, responsive, a11y | `src/components/journey/**` except `SketchbookExperience.tsx`/`SceneMount.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/hooks/**`, `src/components/site/**` | world/**, data/**, experience, page.tsx |
| QA — verification | `tests/**`, `tools/**` except `tools/blender/**`, `docs/captures/**`, `docs/QA.md` | `src/**`, `package.json` |

## Integration contracts

- Experience state: `selected: LandmarkId | null` is the single focus source.
  The orchestrator passes `focus={getLandmark(selected)}` to `SceneMount` and
  renders `<FocusPanel landmark={landmark} onClose={...} />`.
- UI exports:
  - `FocusPanel` — props `{ landmark: Landmark; project?: Project; onClose(): void }`.
    Reads catalog via `getProject(slug)` if project is omitted. Self-contained
    CSS (module or globals classes additive under `focus-panel*`).
  - `PlacesMenu` — props `{ landmarks: Landmark[]; activeId?: LandmarkId | null;
    onSelect(id: LandmarkId): void }`. Keyboard accessible, mobile friendly.
- CONTENT exports:
  - `HobbyGarden({ progressRef, focused?: string | null, onFocus?(id: string): void })`
    mounted by orchestrator inside `Village` level at world `[0, BOOK.villageY, 0]`.
  - `StudioCottage({ progressRef, focused?: string | null, onFocus?(id: string): void })`.
  - `HOBBY_POIS` registry (id, world position, label, short copy, interaction).
  - Wiring instructions in the final report; the orchestrator adds them to
    `WorldScene`/`Village`.
- CHAR may replace the procedural guide with a GLB only when the rendered
  capture is at least as close to `references/04-mini-khuslen/mini-khuslen-authoritative.webp`
  as the current model; otherwise keep the improved procedural guide and report
  the Blender blocker honestly.

## Visual targets (from actual 3100 captures)

| p | Target |
|---|---|
| 0 | Closed lavender book on warm wood, gold botanicals, plum ribbon, soft morning light, props at edges — reference row 1a |
| .08 | Cover mid-turn, cream page emerging with gilded border; decals lifting; no flat green board |
| .18 | Aerial miniature village filling the open page: cream page margin + gold border, dense pastel cottages, flowering trees, stream/plaza, windmill/observatory silhouettes, pink-cloud sky, hills beyond the page |
| .28 | Street level: page edge and desk completely out of frame; sky + rolling hills + clouds; cobbles, timbered façades, awnings, lanterns, flower boxes; guide readable from behind |
| .35–.65 | Landmarks distinct and legible; signs; warm windows; lived-in props; character follows path |
| .65 | Hobby garden — chess, library, music gazebo, flowers, stream, bridge |
| .78 | Studio cottage interior — warm inventor's desk, laptop, books, plants, brass globe, lamp |
| .90–1 | Exact reverse fold; final composition equals p=0 |

## Reporting

Final report per workstream: files changed, what was verified (typecheck,
captures with paths), what remains, and any integration patch the orchestrator
must apply. Do not summarize plans; report executed work.
