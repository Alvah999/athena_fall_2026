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

## Rules

Track source, licence/permission, path, file size, geometry/texture metrics, attribution, optimisation and visual approval before publication. No unverified asset may be represented as shipped. No paid assets without owner approval. Project evidence links come only from `src/data/projects.ts`.
