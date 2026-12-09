# Rectangular isometric platforms — v1.6.1

Baseline: `c49ef2aab28e132ae20862ccaf8644885fcc68aa` (v1.6).
This changes the isometric foundation geometry and spatial alignment only.

## Geometry

`layout.ts` now describes world-space district origins and local integer grid
cells. Buildings use a 200-unit pitch along the two platform axes, with 32-unit
boundary padding. Membership, names and IDs still come from the canonical atlas.
The 84×68 footprints and equal 72-unit building heights are unchanged.

Each district's world rectangle is sized from its occupied rows/columns and
padding. Its four corners are projected directly using the existing isometric
transform. The renderer draws one top, two visible side faces and a nine-unit
extrusion, plus the existing subtle shadow. A 40-unit grid is projected from
world-space lines ending exactly at rectangle boundaries. The previous grid
material is reused; no new decorative layers or palette changes were added.

Platforms have natural rectangular proportions: 148×132 for Client, 348×132
for application services, 548×132 for assets, 548×332 for Editor, and 148×332
for storage/collaboration. None is forced into a square. `convexHull()` is used
only for building-silhouette collision checks, never for platform shape.

District origins leave separate projected platforms and room for all nameplates
and artifact frames. The long Application services title has a presentation-only
offset into its open front-edge corridor. Other titles follow their front corner.
Editor positions Authoring next to Document state along a platform axis.

## Dependent geometry and preserved behavior

Roof anchors, labels, markers, depth order and Overview bounds derive from the
new world coordinates. Curves retain the existing quadratic/cubic search and
collision sampling. A small fallback tries oblique endpoint tangents when the
new diagonal corridors cannot be cleared by cardinal tangents. Existing clear
routes keep their original tangent policy. Identity, reverse direction and the
exact shared drawing/arrow/traveler/measurement path contract are unchanged.

There are no changes to 2D, canonical JSON, workflow/artifact definitions,
Inspector data, playback, cameras, selection materials or theme CSS. Both
renderers still share one engine; hidden-renderer isolation, cancellation,
completed artifacts and reduced motion retain their previous behavior.

## Validation and evidence

Geometry coverage checks four corners, independently reconstructed world-space
right angles, containment/padding, axis-aligned cells and grids, projected
separation, label/marker/title clearance, roof endpoints, direction and stability.
Platform separation is checked on polygon separating axes: overlapping screen
bounding boxes do not imply overlapping isometric rectangles.

Browser checks also require exactly one top with four corners, two visible side
faces and a visible subtle grid per district. Existing state, camera, Inspector,
single-signal and artifact checks remain enabled.

Production Chromium passed at 1440×900, 1024×768, 390×844 and 320×480 in
both themes. The full renderer suite also passed reduced motion at 1440×900
and 390×844. All three tours, camera retention, Inspector, artifact lifecycle,
curve motion paths and touch pan/pinch passed; browser console output was clean.

The default `npm test` run encountered a timing-only failure: the six-step
Open document renderer-switch test exceeded its 5-second limit (5.048 seconds).
The complete suite was repeated with `npm test -- --maxWorkers=2` to bound
worker contention, without changing assertions, test timeouts or configuration.
That complete run passed all 289 tests in 33 files.
`npm run build` passed TypeScript checking and the production bundle build.

Local evidence is in ignored `artifacts.local/atlas-v1.6.1/`:

- `index.html`: comparable v1.6/v1.6.1 gallery, both themes at 1440×900 and
  1024×768. Includes overview, Upload, active signal, completed artifacts,
  selection/Inspector, Open, Save, Inspector Overview and 2D comparisons.
- `atlas-renderers.webm`: 20.92-second production walkthrough.
- `regression/results.json`: full renderer/browser results.

Screenshots and extracted video frames were visually reviewed. Four settled 2D
screenshots are byte-identical to the baseline production build. Screenshot
capture finishes finite CSS transitions to avoid transient one-channel border
rounding differences; it does not change application styling.

Production output: JS 470.84 kB / 151.75 kB gzip; CSS 44.47 kB / 9.07 kB gzip.
Compared with v1.6 this adds approximately 0.46 kB raw / 0.19 kB gzip in JS;
the CSS file is identical. No dependencies or lockfile changes.

## Limitations

World-space slots and title reservations remain authored for the current
fifteen-component Loom fixture. A larger fixture needs corresponding layout
parameters. Curves may cross one another and remain foreground explanatory
paths. Small full-city fits need zoom for reading; opening Inspector preserves
the camera, so Overview is still an explicit action. Mobile validation uses
Chromium emulation rather than physical devices.
