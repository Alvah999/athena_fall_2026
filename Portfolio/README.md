# Beyond the Sketchbook — KHUSLEN'S KINGDOM

An immersive, scroll-driven cozy-fantasy portfolio. One persistent React Three
Fiber canvas carries a single normalized scroll journey: a real 3D bedroom, the
lavender book **KHUSLEN'S KINGDOM**, a fall into an alpine kingdom, seven
project landmarks, a fantasy mansion with hobby and study rooms, and a campfire
ending the visitor may stay at.

The site name remains **Beyond the Sketchbook**; the in-world book is
**KHUSLEN'S KINGDOM**. This is Round 3 production in progress — check
`PROGRESS.md` for what is actually finished and verified versus deferred.

## Requirements

- Node.js 22. This machine's system Node is broken; use:
  `export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"`

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run start
npm test
npm run test:install
```

Private preview: `http://localhost:3000` (Playwright uses a production server on
`127.0.0.1:3100`).

## Honesty notes

- Project links in `src/data/projects.ts` were verified on 2026-12-08; evidence
  labels are shown in the index. Do not invent durations, proficiency
  percentages, certifications or contact details.
- MEMENTOS OS is a prototype walkthrough with sample data, not a live product.
  Its credits and placeholder labels stay intact.
- Browser captures live in `docs/captures/`; concept art in `references/` is a
  target, never evidence of implementation.
- The Mini KHUSLEN avatar is the local Blender-authored
  `public/models/mini-khuslen.glb`; the procedural figure is only a
  load-failure fallback, never a substitute likeness.
- AKA OS is source-only local infrastructure and is not publicly exposed.
  Virtual Gallery and Virtual Dog remain withheld.
- Audio is original WebAudio synthesis, muted by default.
- No paid assets, external asset services or public deployment without owner
  approval.
