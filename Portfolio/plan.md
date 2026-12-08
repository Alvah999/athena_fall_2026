# Beyond the Sketchbook — build plan

Build KHUSLEN’s portfolio as one continuous, scroll-driven 3D world. The visitor is not browsing a site that contains an animation; the animation is the portfolio. A closed purple book opens, a miniature city rises out of its pages, and Mini K guides the camera through the districts before the world folds back into the original closed-book composition.

References for ambition only, never for replication:
- bruno-simon.com — world-based navigation and environmental interaction.
- lusion.co — rendering, lighting and motion quality.
- distil.im/projects/the-boat — immersive narrative pacing.

## Direction

- One persistent fullscreen React Three Fiber canvas for the immersive route.
- Scroll is the movie timeline. Every animated property is a pure function of scroll progress so the journey runs forward and backward identically.
- The book, city, roads, cars, trees and characters are one connected miniature world built from handcrafted procedural geometry.
- Mini K is one persistent rig who accompanies the visitor from the cover to the studio.
- Lavender paper, plum ink, warm cream light, soft contact shadows and small-scale physical detail.
- No stacked homepage sections, hero banner, project-card grid, per-chapter canvases or CSS animations pretending to be 3D inside the immersive route.
- The readable project index, MEMENTOS walkthrough, plain mode and WebGL fallback remain available outside the canvas.

## Milestone 1 — approved prototype slice

Stop for visual approval after this slice. Do not build the project district interactions, hobby district, studio or fold-back sequence yet.

1. **Closed book.** A purple hardback rests on a paper surface, with a drawn cover title and visible page block. Camera holds a three-quarter view.
2. **Physical opening.** The front cover swings on its spine hinge. Pages catch the light; a paper texture and a faint city plan sit on the spread.
3. **Emerging city.** Miniature buildings rise out of the page with staggered timing, followed by roads, trees, tiny citizens and moving cars. The city must look physically anchored to the book, not pasted over it.
4. **Camera movement.** The camera arcs from the closed cover, over the opening spread, down toward the growing skyline, and settles at street level. Motion is scrubbed by scroll and reverses cleanly.
5. **Persistent Mini K.** Mini K rises with the city and remains visible as the camera moves. The existing MEMENTOS gaze hook stays wired.
6. **Review gate.** Build, run the accessible checks, capture the visual state at several scroll positions if possible, and stop for approval before expanding chapters.

### Scroll beats for the slice

| Progress | Beat | World state |
| --- | --- | --- |
| 0.00–0.08 | Closed book | Cover shut, camera high and angled |
| 0.08–0.30 | Cover opens | Hinge rotates, page spread revealed, camera arcs closer |
| 0.22–0.62 | City rises | Buildings stagger upward, roads and trees settle, cars begin moving |
| 0.55–0.80 | Camera descends | Camera drops toward the miniature street grid |
| 0.80–1.00 | City alive | Camera settles; Mini K stands at the edge of the world |

## Technical architecture

- `SketchbookCanvas` owns the single Canvas, renderer settings, camera and resize behavior.
- `JourneyScene` owns the book, procedural city, lighting and camera rig. GSAP drives the camera keyframe timeline; setting `timeline.progress()` from the damped scroll value makes the sequence reversible.
- `MiniK` stays a separate procedural rig with its own idle, rise, walk and gaze animation.
- `SketchbookExperience` keeps scroll damping, chapter labels, session restoration, skip links and MEMENTOS integration. It passes one progress ref into the canvas.
- City geometry is generated deterministically from fixed data so server/client and repeat visits are stable. No external models, textures or fonts are required.
- Canvas textures are generated locally for the cover and paper. They are not screenshots or placeholder downloads.
- Shadows: one directional shadow map plus cheap contact geometry. Keep draw calls modest on mobile and cap DPR.

## Accessible routes

- Plain mode and reduced motion render the written chapters without mounting the Canvas.
- WebGL failure and scene errors render the flat sketch fallback.
- The journey HUD stays readable over the scene, with keyboard skip to MEMENTOS.
- The project index, MEMENTOS tabs, case study and evidence labels are unchanged and remain usable without JavaScript.

## Later milestones — after visual approval

- **Project district.** Named, clickable buildings mapped to the verified project catalog; accessible details panel; camera stops at landmarks.
- **Hobby district.** Mini K activities staged in small sets.
- **Studio.** KHUSLEN’s personal room at the end of the world.
- **Fold-back.** The city contracts and the book closes into the exact opening composition.
- **Navigation.** Chapter jumps, persistent index, search and camera alternatives.
- **Release.** Verify links and credits, test mobile load, review privately, then separate public launch.

## Review prompt

Read plan.md and rule.md. Implement only the approved prototype slice. Run the production build and the accessible checks. Report what was actually verified, any missing assets, and stop for visual approval before expanding the remaining chapters.
