# Beyond the Sketchbook — implementation rules

- Work only in the portfolio repository. Featured projects are references. Preserve unrelated changes and follow the repo’s package manager and scripts.
- Plan mode is read-only. After approval, implement only the named milestone. Keep public release separate from prototype review.

## World-first rule

- In the immersive route, the 3D world is the primary experience, not decoration inside a conventional page.
- Do not add traditional stacked homepage sections, a hero banner, a project-card grid, or independent canvases per chapter inside the journey.
- Use one persistent fullscreen canvas. Overlay only the minimum readable HUD, controls, captions and accessible alternatives.
- Scroll is the timeline. Every position, rotation, scale, opacity and camera move must be a pure function of a single normalized progress value, so forward and reverse scroll match.
- Drive the camera choreography through a paused GSAP timeline scrubbed by the damped scroll progress. Do not use scroll position as a one-way trigger.
- Keep the book, city and characters in one coordinate space. The city must physically emerge from the pages; never composite a separate scene that looks pasted on.
- Build handcrafted miniature geometry: buildings, roads, moving cars, trees and characters. Prefer procedural primitives and locally generated textures to external assets.
- Keep the lavender paper (#F2EDF8), graphite ink (#201A30) and plum controls (#5E448A). Preserve actual project screenshot colors. Use handwriting only for short annotations.
- Use soft shadows and restrained warm/cool lighting. Cap DPR and draw calls so mid-range mobile devices remain usable.
- Mini K is one persistent animated rig. Do not spawn duplicate protagonists in separate chapters.
- The original closed-book composition must be recoverable exactly when the timeline returns to zero.

## Content and accessibility

- Keep project data in one catalog. Render readable content and navigation independently of the 3D canvas.
- Provide plain mode, reduced motion, a visible WebGL fallback, keyboard access, focus indicators and a skip path to MEMENTOS.
- Scroll controls crossings in both directions. Provide visible touch alternatives where scrolling alone is insufficient.
- Verify links, screenshots, credits and project status. Label demo data and temporary assets. Omit unavailable destinations and report missing inputs.
- Credit KHUSLEN as sole developer of MEMENTOS and label the separate UI/UX contribution name as a placeholder until confirmed.
- Do not expose AKA OS publicly. Do not fabricate public claims, links or credits.
- Request camera permission only after the visitor chooses mirroring, if that later feature is built.

## Verification

- Run the production build and typecheck.
- Exercise the requested journeys through the UI and report checks actually performed, failures and unverified behavior.
- For visual milestones, stop for approval before expanding the next chapters.
