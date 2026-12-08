# Codebase Atlas: one map, multiple workflow tours

This experimental branch tests whether stable geography makes a software system easier to understand. The fictional Loom architecture stays in one shared 2D map. Workflows become guided, user-paced stories across that map rather than separate diagrams.

## Product principles

- A component has one canonical identity and one stable position across every tour.
- Visual groups provide architectural context without inventing execution placement or hiding explicit participants.
- A full ordered storyboard explains meaningful operations. Start and Next execute one logical step; the reader controls the pace.
- The camera belongs to the reader. Selection, playback and Inspector never rearrange the map or move the camera.
- Details are contextual and evidence-based. Reuse validated fictional metadata; omit unavailable fields.
- An execution signal represents an interaction. Artifact state, when authored, describes a separate data lifecycle; signal color alone cannot imply copying, destruction or transformation.

## Iteration 1

The first independently working commit introduces the shared atlas, workflow selection/highlighting, storyboard and right-side Inspector. It reuses existing routing, timing, reduced-motion support, cancellation and the public Loom fixture. The second commit adds a minimal optional artifact lifecycle to Upload an image.

The lifecycle is explicitly authored in a separate JSON companion to that workflow. It distinguishes copies, representations and references, keeps the original when copying, and applies effects only after logical step completion. A contextual storyboard card explains the current image state without adding more moving objects to the canvas. The other tours work without artifact data. This is an authored logical explanation, not a network trace: the preview step includes the processing outcome after its triggering event.

Fifteen components in six visual regions bound this first map. Every existing workflow participant appears explicitly, including abstract Rendering. Context membership is separate from identity. Workflows, component details, playback and artifact data remain separate from generated layout.

## Boundaries

This is an authored explanation of a fictional system, not production telemetry or automatic code understanding. No private code or infrastructure. The existing dual explorer on main remains independent. This branch does not add repository scanning, automatic workflow discovery, PR impact analysis, Groma, 3D, metrics-as-buildings, function visualization or semantic drill-down.

Next experiments should be driven by readability and comprehension: observe readers completing tours, reduce unhelpful relationship crossings, and refine small-screen framing. Theme support is optional and subordinate to correct workflow behavior.
