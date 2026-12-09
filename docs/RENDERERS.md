# Atlas renderer decision

The current v1.6.2 presentation uses muted technical-glass materials with
independent workflow and selection emphasis. See [the material report](ISOMETRIC-V1.6.2.md).
The rectangular platforms and aligned buildings are unchanged from
[the v1.6.1 platform refinement](ISOMETRIC-V1.6.1.md).
The [v1.6 city hardening report](ISOMETRIC-V1.6.md) covers the retained district
materials, nameplates, selection, curves and camera contract.
The original technology evaluation below remains applicable.

Decision recorded before implementing Phase B: use a small custom SVG scene with
a fixed isometric projection. The header calls this **3D**; its caption explicitly
calls it **Fixed isometric**. It is not an orbitable, depth-buffered 3D engine.

| Approach | Benefits | Costs / limitations for this atlas |
| --- | --- | --- |
| CSS transforms / layered SVG 2.5D | No dependencies; familiar DOM selection, themes and accessible text | Transforming whole HTML cards tilts text; coordinating separate CSS planes and signal routes complicates occlusion and hit testing. Heights possible, manual ordering required. |
| Custom SVG projection (selected) | No dependencies; one explicit coordinate transform for platforms, buildings and existing routes; screen-facing HTML labels and markers; reuse existing CSS signals and reduced motion | Fixed viewpoint, manual layer ordering, no depth buffer or orbit. Pan/zoom implemented locally. Suitable for this 15-component atlas; large scenes would need profiling/culling. |
| Three.js / React Three Fiber | Real orthographic/perspective cameras, depth testing, raycasting, orbit and metric heights; GPU rendering suitable for larger scenes | New runtime dependencies, WebGL lifecycle, text/DOM overlay synchronization, raycast interaction and a separate signal rendering adapter. R3F offers React bindings, but does not remove scene complexity. More machinery than this fixed-view PoC needs. |

All approaches can support light/dark themes and reduced motion. SVG directly
reuses the current CSS variables, artifact marker component and signal animation
completion contract. No continuous rendering loop or additional playback timer
is needed. Equal-height extrusions provide spatial cues; height has **no metric
meaning**. Geometry takes an explicit height argument so a future, separately
specified metric mapping does not require replacing the projection.

Reference documentation: [SVG foreignObject](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/foreignObject),
[Three.js cameras and scene API](https://threejs.org/docs/),
[React Three Fiber introduction and dependencies](https://r3f.docs.pmnd.rs/getting-started/introduction).

No new dependencies, downloaded code, fonts, textures or remote services. No
additional package license, maintenance or supply-chain exposure. Existing
dependency versions and lockfile stay unchanged; this is not a full dependency
security audit.

## Shared state and camera contract

Both renderers consume the same atlas, workflow projection, single playback
controller, completed artifact frames and selection. Only the active renderer
receives a signal. Switching is disabled while playback is busy. The hidden
renderer remains mounted with opacity zero, aria-hidden and inert; it retains
camera state but cannot receive input or complete a step. The 3D renderer mounts
on first use. Selection, Inspector and themes live above both renderers.

The isometric layout is authored independently of 2D coordinates, using the same
canonical district IDs, membership and relationships. Roof anchors and bounded
quadratic/cubic candidates avoid reserved names, titles, artifact slots and
unrelated silhouettes. The chosen SVG path is shared by drawing, arrows,
travelers and measured duration. See the v1.6 report for the current algorithm.
Ground shadows, platforms, buildings, labels and connections have explicit layer
order; the active route is last. Overview/Home explicitly fits the actual
available area; opening Inspector preserves the camera.

## Bundle baseline

Production output, decimal kB, as reported by Vite:

| Asset | v1.4.1 before renderer | v1.4.2 with renderer | Gzip before → after |
| --- | ---: | ---: | ---: |
| JavaScript | 457.62 | 463.88 | 146.85 → 148.91 |
| CSS | 38.66 | 40.53 | 7.78 → 8.12 |

Approximately **+8.13 kB raw / +2.40 kB gzip** combined. Both renderers use the
existing React runtime; the city mounts only on first use, but its small module
ships in the initial JS bundle. No new dependencies or lockfile changes.

## Validation — 2026-12-08

- Phase A independently committed after 269 unit/integration tests, production
  build, and all three tours with the non-modal panel at all four viewport sizes.
- Phase B: **278 tests in 33 files passed**, including the retained legacy
  explorer regressions. TypeScript and Vite production build passed.
- Production Chromium: all three workflows in both renderers at 1440×900,
  1024×768, 390×844 and 320×480; additional complete reduced-motion runs at
  1440×900 and 390×844. Console warnings/errors: zero.
- Browser checks cover independent saved cameras, selection and Inspector,
  repeated mode changes, completed artifact frames, fixed geometry, filtered
  directed paths, a single traveler, busy-switch locking, cancellation and
  effective hidden-canvas opacity/hit testing even with explicitly visible nodes.
- Additional Chromium touch emulation checks drag, two-finger pinch, explicit
  Overview and changing CSS offset-distance of the moving signal.
- Screenshots cover overview, the same Store image step, artifact frames,
  Inspector and both themes. The 20-second WebM alternates renderers through one
  Upload workflow. Local gallery: `artifacts.local/atlas-v1.4.2/index.html`.

Screenshots and video were visually reviewed. Mobile validation is emulation,
not physical-device testing; other browser engines and large architecture
datasets were not benchmarked. No new automatic layout, workflows or fixtures.
