# Beyond the Sketchbook — KHUSLEN'S KINGDOM

A continuous 3D cinematic scrollytelling adventure — not a conventional
portfolio or dashboard. One persistent React Three Fiber canvas carries a
normalized scroll journey: cozy bedroom → opening book → alpine descent → six
live project doors → forest → cottage garden → campfire farewell → fold-close
that restores the exact opening composition.

The site name is **Beyond the Sketchbook**; the in-world book is
**KHUSLEN'S KINGDOM**. See `PROGRESS.md` and `DECISIONS.md` for verified vs
deferred work.

## Requirements

- Node.js 22+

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

Local preview: `http://localhost:3000` (Playwright uses production on
`127.0.0.1:3100`). Live: https://athenafall2026.vercel.app/

## Honesty notes

- Project links in `src/data/projects.ts` were verified on 2026-12-08. Do not
  invent durations, proficiency percentages, certifications or contact details.
- Six public landmarks only. MEMENTOS OS, AKA OS and Virtual Gallery are not
  public kingdom surfaces.
- Browser captures live in `docs/captures/`; concept art in `references/` is
  direction only, never evidence of shipped geometry.
- The Mini KHUSLEN avatar is the Blender-authored GLB in
  `public/models/mini-khuslen.glb`; likeness still needs owner visual signoff
  against the authoritative T-pose reference.
- Audio is original WebAudio synthesis, muted by default.
