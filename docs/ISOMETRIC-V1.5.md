# Isometric city — v1.5 visual redesign

## Audit and visual direction

The production v1.4 baseline was captured at 1440×900 and 1024×768 in both
themes before editing the renderer. The screenshots confirmed shallow 36-unit
extrusions, 208×96 HTML cards hiding most geometry, asymmetric projection,
weak platform/building separation and cropped laptop framing. Projected routes
also competed with names and artifact tabs.

[CodeCity](https://wettel.github.io/codecity.html) and the public
[Groma.md visual demonstration](https://github.com/MrLesk/Groma.md) informed the
building/district metaphor, restrained surfaces and geometric clarity. No
reference source code, assets or architecture data were incorporated. Loom's
canonical JSON, workflows, artifacts and the existing 2D renderer are unchanged.

## Candidate comparison

Both candidates were rendered in Chromium using identical Loom geometry,
overview and completed Upload states in both themes.

| Candidate | Observed strengths | Observed weakness | Decision |
| --- | --- | --- | --- |
| A — solid architectural city | Clear volumes and lighting, readable foreground state, quieter platform grids | Needed label placement and route clearance refinement | Selected and refined |
| B — technical blueprint city | Crisp silhouettes, lighter surfaces | Back edges and platform grids show through faces; outlines compete with execution paths, especially in dark mode | Review-only browser CSS, not shipped |

The selected city uses matte blue-grey solids, a light roof, medium illuminated
face and darker opposite face. A small cornice and static ground shadows clarify
volume without decorative windows, random heights, textures or ambient motion.
The six district platforms have nine-unit thickness, subdued tint differences
and a 28-unit perspective-aligned grid. District names sit above their first
building; component names have no ancestry, icon or surrounding card.

## Geometry and interaction

- Balanced orthographic projection: `screenX = (x-y) cos(30°)`,
  `screenY = (x+y) sin(30°) - z`, shared by faces, anchors and route geometry.
- Canonical component centers receive the same deterministic presentation
  transform (`x × .56`, `y × .64`). Buildings use an **84×68 footprint and
  equal height 72**, independent of the unchanged 2D card dimensions. Height
  has no metric meaning. No second manually maintained atlas was introduced.
- District platforms derive from member footprints plus fixed margins.
  Geometry never depends on workflow, completion, theme or Inspector state.
- Painter order uses transformed footprint-center depth (`x+y`), with stable
  ID tie breaking. Ground shadows precede all buildings; annotation and
  foreground connection layers are explicit.
- The roof and both faces belong to one accessible SVG button with its canonical
  name, pressed state, Tab focus and Enter/Space activation. Closing Inspector
  restores focus to that component in the currently active renderer.
- Selection has a violet roof/base outline; current endpoints have brighter
  materials, completed buildings retain a subdued roof outline, arrival adds
  the existing brief emphasis. Unrelated buildings remain solid and readable.

## Routes, annotations and cameras

Paths retain authored identity and logical direction, including reverse and
parallel relations. They attach to actual roof-edge ports with short risers to
an elevated plane. Connections are deliberately painted in the foreground;
the current route is last so its single traveler remains visible.

A small visibility graph adapts only obstructed projected segments around
screen-facing names and markers. Every artifact frame of the selected tour is
reserved in advance: completion changes tabs, not path geometry. Tabs sit below
the roof and reuse the existing content/reference marker component. No extra
workflow state, playback timer or animation engine was introduced.

Overview derives framing from platforms and their thickness, full building
height, reserved name/marker extents and the authored route union, with padding.
The full city fits the validated desktop/laptop sizes. Small screens retain a
minimum readable scale and require pan/zoom. Both cameras, workflow progress,
selection and Inspector stay independent of renderer changes; hidden renderer
isolation and busy-step locking remain intact.

## Validation and evidence

Local evidence: `artifacts.local/atlas-v1.5/index.html` (before/after gallery),
`before/`, `after/`, `candidates/`, `regression/`, and `atlas-renderers.webm`.
These generated files are ignored by Git; browser scripts reproduce them.

- `npm test`: **283 tests in 33 files passed**, retaining legacy explorer and
  shared workflow regressions. `npm run build`: TypeScript and Vite passed.
- Production Chromium: all three tours in both renderers at 1440×900, 1024×768,
  390×844 and 320×480. Additional complete reduced-motion runs at 1440×900 and
  390×844. Console warnings/errors: zero.
- Both themes at all four sizes passed actual DOM geometry checks: no name or
  marker collisions; samples along every Upload route avoid those rendered
  labels; marker ownership and minimum effective font size remain correct.
  Complete overview fits desktop/laptop. SVG roof clicks, keyboard selection,
  non-modal Inspector updates and focus return passed.
- Real Chromium touch input exercised drag, pinch and Overview. Actual CSS
  offset-distance changed during a signal. Repeated renderer switches preserved
  cameras, workflow progress, selection and artifact frames; hidden canvases
  remained inert and visually isolated.
- Four settled 2D overview screenshots (two sizes × two themes) are byte-for-byte
  identical to an isolated production build of reviewed commit `1c0796b`.
  Waiting for the existing border-color transition resolved one initially
  different capture; no 2D styling was changed.
- Before/after screenshots cover all seven requested states in both themes and
  desktop sizes. Final screenshots, both visual candidates and frames from the
  **21-second demo** were visually inspected, not merely generated.

Production bundle, decimal kB:

| Asset | v1.4.2 raw → v1.5 raw | Gzip before → after |
| --- | ---: | ---: |
| JS | 463.88 → 469.37 | 148.91 → 151.07 |
| CSS | 40.53 → 43.42 | 8.12 → 8.81 |

Combined increase: **8.38 kB raw / 2.85 kB gzip**. No package dependencies added.

## Limitations

Fixed isometry has no rotation, perspective or depth buffer. Foreground routes
are explanatory overlays rather than simulated cables; paths can cross one
another. Annotation reservations use bounded estimates tuned to the current
English Loom labels. Arbitrary datasets, longer translated names and larger
artifact collections would need a broader label-placement/routing policy.
Mobile checks are Chromium emulation, not physical-device tests. Docking the
Inspector can crop the saved view; it intentionally does not move the camera.

No new dependencies, lockfile changes, external assets or additional licenses.
