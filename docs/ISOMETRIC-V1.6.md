# Isometric city hardening — v1.6

## Visual review and composition

The production baseline is `5948a381a807eff870e59831fb39a97d50e47a34`.
Comparable screenshots confirmed tightly packed blue-grey buildings, competing
floating labels, a foundation selection outline, angular routes and cropped
Inspector views. At 1024px the overlay also intercepted the Overview button.

The city now has its own deterministic presentation layout in `layout.ts`.
It consumes existing district IDs and ordered membership; no architecture,
workflow or artifact JSON was copied or changed. Screen-space slots are inverted
through the same balanced isometric projection to produce equal 84×68 prisms,
all 72 units high. Height still has no quantitative meaning.

Client, application services and assets form the upper interaction corridor;
Editor, storage and collaboration occupy separate lower islands. Foundations
are convex hulls of padded member footprints. Projected platform bounds are
disjoint, not merely their world-coordinate boxes. Editor places Document state
next to services, keeping Open/Save connections short and clear.

Actual Chromium screenshots were reviewed throughout the work:

1. A first composition with octagonal platforms separated the groups, but looked
   like flat rectangular tiles. Its screenshots remain in `composition-a/`.
2. Foundations following projected footprints restored the island character.
   Padding was reduced to leave visible gaps between the upper three islands.
3. Moving Document state to Editor's service-facing edge eliminated a tall
   routing detour. This is the final composition; no candidate mode ships.

The previous public CodeCity/Groma visual references informed the city metaphor
only. No reference implementation, assets or private data were incorporated.

## Materials, labels and interaction

District IDs select blue/client, violet/editor, teal/services, indigo/assets,
amber/storage and rose/collaboration. Each has separate light/dark roof and
face colors, with consistent directional shading. Unrelated buildings retain
their district hue with controlled saturation/opacity; names and district titles
remain fully readable. The 2D palette and CSS were not changed.

Nameplates sit at the upper visible face with a compact contrasting background.
Layout reserves their projected bounds. District titles have their own reserved
zone below the front platform boundary, rather than above the first building.
Existing completed-frame artifact tabs sit below the building, before that title
zone. The client has room for Original and Preview simultaneously. Marker
appearance changes neither dimensions nor routes.

Selection outlines the roof and both faces, including the silhouette. There is
no foundation selection polygon. Execution uses a cyan outline/cornice; completed
and arrival states use green cornices. A selected/current building retains its
selection outline and distinct execution cornice. Keyboard focus adds a dashed
outline. Roof, front and side remain one accessible SVG button; Enter, Space,
Inspector updates and focus return reuse the existing behavior.

## Curved path contract

`curves.ts` considers roof anchors and bounded quadratic/cubic candidates.
Quadratics suit open corridors; independent cubic endpoint tangents can clear a
building's own label and turn toward a nearby district without a polygonal
detour. A coarse rejection pass avoids expensive fine sampling of poor
candidates. Accepted curves are checked with samples at most three scene units
apart against names, district titles, all possible artifact frames and unrelated
building silhouettes. Production browser checks independently sample rendered
paths every two units.

Parallel/reverse relation IDs receive deterministic handle/arc offsets, using
the full canonical sibling set. Only the selected workflow's curves are computed
and shown; this removes unnecessary startup work without changing a route's
geometry between workflows. There are no playback-dependent control points.

`SignalEdge` adds one optional SVG `path` field. Drawing, directional arrow,
traveler CSS offset-path, actual browser path-length measurement, adaptive
duration and animation completion all use that path. The original 2D route
conversion remains the default. Logical IDs, kinds, reverse flags, single active
signal, cancellation, reduced motion and stale callbacks are unchanged.

## Camera and Inspector

Scene bounds include full prisms, platform depth/shadows, nameplates, district
titles, reserved marker slots and actual displayed curve extents. Initial
desktop framing fits the whole city. Mobile initially retains a readable entry
scale; explicit Overview/Home fits the complete city even at a smaller scale.
Wheel and keyboard zoom can continue smoothly from that fitted scale.

Opening Inspector never changes the camera or geometry. Overview measures the
actual SVG and subtracts any overlapping Inspector area; docked panels already
reduce its width. The tablet Overview button stays outside the overlay.
Both cameras remain independent and retained, with no rotation or following.

## Validation and evidence

- `npm test`: **287 tests in 33 files passed**. This includes retained legacy
  explorers and shared state tests, plus projected separation, label/marker
  clearance, equal heights, immutable 2D-coordinate independence, roof endpoints,
  reverse/parallel identity, sampled curves and the exact SignalEdge path contract.
- `npm run build`: TypeScript and Vite passed. No dependency or lockfile changes.
- Production Chromium: Upload, Open and Save completed in both renderers at
  1440×900, 1024×768, 390×844 and 320×480. Additional full reduced-motion runs at
  1440×900 and 390×844 passed. Console warnings/errors: zero.
- Both themes at all four sizes passed rendered annotation/marker checks, actual
  path sampling against unrelated building faces, whole-building computed-style
  checks, simultaneous selection/execution, motion-path equivalence and explicit
  Overview with Inspector open. Camera, geometry, progress, marker ownership,
  hidden-renderer isolation and focus return were preserved.
- Real Chromium touch input verified pan/pinch; keyboard and Overview remained
  operational. A moving signal's computed offset distance changed as expected.
- Four settled 2D screenshots (desktop/laptop × both themes) were **byte-identical**
  to an isolated production build of v1.5.

Local, Git-ignored evidence under `artifacts.local/atlas-v1.6/`:

- `index.html`: interactive before/after gallery, eight required city states in
  both themes and desktop sizes, plus unchanged 2D comparisons.
- `before/`, `after/`, `composition-a/`, `composition/`, `regression/results.json`.
- `atlas-renderers.webm`: **20.24-second** final walkthrough, showing curved
  execution, completed artifacts, both themes, retained progress through renderer
  switches, full-building selection and Inspector-aware Overview.

Final screenshots and extracted video frames were visually inspected before
commit. Reproduce with `atlas-city.cjs`, `atlas-city-quality.cjs`,
`atlas-city-hardening.cjs`, `atlas-renderers.cjs`, `atlas-camera.cjs` and
`atlas-renderer-demo.cjs` under `tests/browser/`. Use an existing production
Chromium/Playwright installation through the environment variables in README.

Production bundle, decimal kB:

| Asset | v1.5 raw → v1.6 raw | Gzip before → after |
| --- | ---: | ---: |
| JavaScript | 469.37 → 470.38 | 151.07 → 151.56 |
| CSS | 43.42 → 44.47 | 8.81 → 9.07 |

Combined increase: **2.06 kB raw / 0.75 kB gzip**.

## Remaining limitations

The layout slots and text-width estimates are tuned to the fifteen-component
English Loom fixture. Larger or differently shaped datasets need their own
presentation layout; this is not a general city-layout solver. Route search is
bounded and throws for an unsupported unrouteable composition. Routes are
foreground explanatory curves and can cross each other; no depth buffer or
global crossing optimizer is introduced. Small Overview fits, particularly
with a tablet Inspector open, require zoom to read names. Inspector opening can
still crop the saved camera until the user pans or chooses Overview, by design.
Mobile checks are Chromium emulation, not physical-device or cross-engine tests.
