# Isometric materials and visual hierarchy — v1.6.2

Baseline: `aeafb56662995b0a5950acc74adc0c593e8df4bc` (v1.6.1).
The only production change is `src/atlas/isometric/city.css`.

## Material comparison

The public [Groma.md reference](https://github.com/MrLesk/Groma.md) was reviewed,
including its dark browser-map image. Its restrained surfaces and purposeful
outlines informed the direction; no reference code, assets or dataset are shipped.

Both candidates use the same muted district hues, quieter platforms, reduced
shadows and state hierarchy. They were injected into the same production scene
for side-by-side screenshots, with the same camera and paused visual animations.
There is no application material selector.

| Candidate | Browser assessment |
| --- | --- |
| A — Technical Glass | Selected. Thin edges and differently shaded translucent faces retain depth while letting workflow activity stand out, especially in Dark. Light uses denser faces to remain legible on pale platforms. |
| B — Muted Solid | Clear silhouettes, but large opaque roofs still dominate the overview and compete with workflow emphasis. Kept as review evidence only. |

The final CSS consolidates candidate A into named face-opacity and outline
variables. It does not ship an additional override stylesheet. No facade stripes
were added: the existing cornice provides enough architectural detail.

## Visual hierarchy

- Overview: muted district palettes with three distinct face opacities.
- Unrelated buildings: lower face opacity and subdued edges; group opacity stays 1.
- Participants: denser material without bright activity outlines.
- Current endpoints: stronger surfaces and cyan architectural edges/cornice.
- Selection: a violet outline around all three visible faces, independent of the
  current endpoint's cyan cornice. Keyboard focus retains the dashed outline.
- Completed components: a quiet green cornice; arrival briefly strengthens it
  using the existing arrival state. No new animation or timing mechanism.

Only face fills transmit the underlying platform/grid. No back faces or duplicate
transparent shells were added. Labels, nameplates, district titles and artifact
markers remain opaque. Request/data/event colors and the signal renderer are
unchanged. Platforms use 6% district tint, softer side faces/shadows, and grid
opacity of 0.17 in Light / 0.14 in Dark.

All positions, sizes, projection, membership, routes, annotation reservations,
camera logic, selection behavior and playback code remain unchanged. The final
and baseline browser snapshots match exactly for camera, polygon points, labels,
marker bounds and route strings in all twelve captured theme/state combinations.

## v1.6.1 timeout investigation

The unmodified standard `npm test` reproduced the timeout in
`executes open-document exactly once per action while alternating renderers`
at 5,056 ms. Three following failures were cascading DOM cleanup failures after
that timed-out asynchronous test. An isolated unchanged run passed in 4,098 ms;
an inspector-profiled run took 4,162 ms.

The profile attributed approximately 747 ms to `cityCurves` and 1,102 ms to
Testing Library role queries (4,321 ms sampled overall, including profiler
overhead). Repeated whole-document queries scanned the two mounted maps and
computed accessible names for their buildings.

A same-process routing benchmark compared the original v1.6 files with v1.6.1,
using the same fixture and artifact reservations. Median of five warm runs:

| Workflow | v1.6 | v1.6.1 |
| --- | ---: | ---: |
| Upload an image | 30 ms | 124 ms |
| Open a document | 116 ms | 698 ms |
| Save changes | 382 ms | 1,044 ms |

This is **not solely resource contention**. The rectangular arrangement made the
existing bounded curve search more expensive, and the test had little headroom
for worker contention and repeated DOM accessibility computation. These are
local Node measurements, not browser latency guarantees.

The alternating-renderer test now scopes repeated button queries to the named
renderer group and workflow storyboard. It still performs every switch, disabled
button check, single-traveler check, duplicate-completion check and progress
assertion for all three tours. No test timeout, worker setting, assertion, or
production algorithm changed. The standard `npm test` then passed all 289 tests
in 33 files; Open document took 4,479 ms in that full parallel run.
The final standard run also passed 289/289 (46.71 s overall; Open document
4,657 ms). Some timing sensitivity remains; these results do not establish a
new performance budget for heavily contended machines.

## Evidence and validation

Local evidence lives in ignored `artifacts.local/atlas-v1.6.2/`:

- `index.html`: four-way comparison, both themes; overview, participants, active
  signal, selected/current component, completed artifacts and Inspector.
- `before/`, `glass/`, `solid/`, `final/`: full-size comparable screenshots.
- `glass.css`, `solid.css`: exact review-only candidate overrides.
- `before-geometry.json`, `final-geometry.json`: identical scene/camera records.
- `profile/`: CPU profile, summary and routing benchmark results.
- `atlas-renderers.webm`: 20.28-second final production walkthrough.

`tests/browser/atlas-materials.cjs` captures the final build by default. Set
`MATERIAL_CANDIDATES` to the local folder containing the two candidate CSS files
and `DEMO_URL` to the v1.6.1 preview to reproduce the comparison. It pauses visual
animations only while taking comparison screenshots; the recorded demo runs real
playback without synthetic completion events.

The hardening browser suite additionally asserts per-face transparency, opaque
groups/labels/markers, stronger participant/current contrast, and simultaneous
selection/execution. Existing workflow, route, camera and Inspector checks remain.

Production Chromium passed at 1440×900, 1024×768, 390×844 and 320×480 in
both themes. The full renderer suite passed all three workflows and both
renderers at those sizes, plus reduced motion at 1440×900 and 390×844. Browser
console warnings/errors were empty. Four settled 2D screenshots (both desktop
sizes and themes) are byte-identical to the preserved v1.6.1 production build.
The comparison images, final mobile captures and extracted video frames were
visually reviewed; all 48 images in the comparison gallery load successfully.

Production build passed: JS 470.84 kB / 151.75 kB gzip; CSS 45.65 kB / 9.26 kB
gzip. CSS adds about 1.18 kB raw / 0.19 kB gzip. No dependencies changed.

## Limitations

This is SVG translucency, not physically simulated glass or refraction. The grid
and soft ground shadows can show through faces. Small overview fits still need
zoom for reading. Mobile checks use Chromium emulation, not physical devices.
The measured routing cost remains a follow-up performance opportunity; changing
the curve algorithm or its output is outside this material-only iteration.
