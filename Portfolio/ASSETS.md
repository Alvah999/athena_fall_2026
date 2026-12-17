# Asset inventory

## Supplied references (not shippable assets)

| Asset | Path | Source / licence | Status / approval |
| --- | --- | --- | --- |
| Exact Mini KHUSLEN T-pose | `references/04-mini-khuslen/mini-khuslen-authoritative.webp` | Owner-supplied identity lock | Authoritative likeness; concept image only, **not a rig** |
| Cozy master board | `references/cozy-fantasy-master-board.png` | Owner-supplied generated concept art | Visual direction; not evidence of 3D implementation |
| Book / opening / street / district / garden / studio / closing / UI / material crops | `references/**` | Owner-supplied generated concept art | Reference only; never ship as flat substitutes |

## Production assets

| Asset | Path | Source / licence | Size / metrics | Approval |
| --- | --- | --- | --- | --- |
| Environment geometry (book, desk, village, landmarks, garden, studio) | `src/world/**` | Authored in-repo, procedural/modular | 144 draw calls / 285,972 tris at p=.49; 279 calls / 344,404 tris at p=.65; 350 calls / 351,308 tris at p=.78 (after Book and garden/studio static batching); endpoint captures 39 calls | Reviewed against `references/` on 2026-12-10; accepted for private preview |
| Canvas-generated textures (paper, leather, stone, wood, knit, gold, signs) | `src/world/assets/**` | Authored in-repo | 256–512 px, memoised | Reviewed 2026-12-10; accepted for private preview |
| Mini KHUSLEN mesh/rig/clips | `public/models/mini-khuslen.glb`; source `tools/blender/build_mini_khuslen.py` | Authored in-repo with Blender 4.2.9 LTS; owner chose "Blender built here" | 2,231,524 bytes; 33,251 verts; 46,820 tris; 20 materials; 20 joints / one skin; 22 nodes; actions `idle`/`lookback`/`walk`/`wave` (60 channels each); no image textures | In-app validated 2026-12-10; default avatar. Procedural remains the load-failure fallback (`?avatar=procedural` for comparison) |
| Audio cues | `public/audio/` or WebAudio synthesis | Synthesised originals only | Muted by default, explicit activation | Not yet produced |

### Round 3 planned set (KHUSLEN'S KINGDOM)

Rows below are authored and integrated unless stated; none is claimed as visually
approved until it has been captured, reviewed and recorded here with metrics.

| Asset | Path | Source / licence | Status | Approval |
| --- | --- | --- | --- | --- |
| Bedroom set (walls, arched window, curtains, desk, bed, rug, shelf, plants, fairy lights) | `src/world/room/Bedroom.tsx`, `roomConfig.ts` | Authored in-repo from primitives + the existing procedural texture cache | Mounted in `WorldScene` | Pending capture review |
| Lavender book on the desk, cover "KHUSLEN'S KINGDOM" | `src/world/book/Book.tsx`, cover typography in `src/world/assets/proceduralTextures.ts` | Authored in-repo | Mounted; cover text rendered by the procedural texture | Pending capture review |
| Alpine kingdom environment (mountains, waterfall, flower fields, day-phase sky, wildlife) | `src/world/kingdom/**` | Authored in-repo, procedural | Mounted inside the shared `BOOK.villageY` group | Pending capture review |
| Mansion exterior + interior (hobby room, study) | `src/world/mansion/Mansion.tsx` | Authored in-repo; reuses pergola/library/music/studio set pieces | Mounted | Pending capture review |
| Mansion object hotspots (desk, window, globe, shelf, daybed) | `src/world/mansion/MansionPois.tsx` | Authored in-repo; positions in `src/world/interactions/registry.ts` | Mounted; gated by `studioPresence` | Pending capture review |
| Rear terrace, cobble apron and campfire flagstones | `src/world/mansion/Terrace.tsx` | Authored in-repo, procedural | Mounted inside the shared village group | Pending capture review |
| "KHUSLEN.exe" study desktop | `src/world/mansion/ComputerDesktop.tsx` | Canvas-generated screen; facts only from `src/data/profile.ts` | Mounted in the mansion; public Work list excludes `mementos-os` | Pending owner fact check |
| Campfire ending + purple star field | `src/world/ending/Campfire.tsx`, `StarField.tsx` | Authored in-repo, procedural | Mounted; night tint driven by `p` | Pending capture review |
| Magic particles (assembly, dust, stars, embers) | `src/world/effects/MagicParticles.tsx` | Authored in-repo; deterministic `Points` | Mounted for the assembly | Pending capture review |
| Synthesised ambience and foley | `src/audio/useKingdomAudio.ts` | Original WebAudio synthesis, no files and no licences | Integrated with `SoundControl`; muted by default | Pending audio review |

No new external, paid or licensed asset is planned. Each new texture is
generated in-repo by the existing canvas cache, so the reference images remain
reference-only and are never shipped as flat substitutes.

## Rules

Track source, licence/permission, path, file size, geometry/texture metrics, attribution, optimisation and visual approval before publication. No unverified asset may be represented as shipped. No paid assets without owner approval. Project evidence links come only from `src/data/projects.ts`.
