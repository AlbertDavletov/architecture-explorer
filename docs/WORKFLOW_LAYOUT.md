# Workflow layout comparison — v1.1

Compared against merged v1.0 (`07a01f9`), including canvas isolation. All variants use the same unmodified Loom participants, directed typed relationships, labels, cards (224 × 112), and ordered steps. No extra nodes or connections are introduced. Desktop captures use 1440 × 900, with a 1136 × 842 canvas beside the existing step list.

## Baseline audit

The alternating-row placement has no overlapping cards or card-interior crossings. Its hierarchy-oriented router can nevertheless approach the wrong side of a flat card and take a long detour. Upload's return crosses its outward request; Open's service-to-editor route crosses both storage directions and measures 832 units; Save routes the notification around Documents and leaves Interface alone on a third row. Labels and initial desktop framing are already readable, so card size and typography are preserved.

## Candidates and choice

**A — Flow-oriented (selected).** Keep the first source/destination at the top left. Start from first-appearance order, then compare grid assignments using estimated boundary-to-boundary distance, diagonal bends, intervening cards, and a small upward-direction penalty. At up to eight participants, at most 5,040 assignments are considered; larger graphs use up to twelve deterministic move/swap passes. Ties preserve the existing arrangement. This optimizes a placement heuristic, not a global crossing minimum.

**B — Subsystem-oriented.** Collect participants by their first two ancestry segments, ordered by first appearance. Each ownership group gets a column, with its participants in first-appearance order. Groups influence positions only; no group cards, containers, or relationships are added.

Both candidates use the same new workflow router. It evaluates four card sides, L/Z paths, and row/column gutters; rejects any complete segment entering any card; and scores route length, bends, crossings, and shared trunks. Stable lane offsets separate opposite directions and edge types. Actual logical direction still drives the existing static arrow and one-signal renderer. Architecture routing is untouched.

## Geometry measurements

World units at zoom 1, independent of screenshots. Length is the sum of all routed polyline segments. Crossings count distinct intersection coordinates per edge pair, including bends but excluding shared route endpoints. Collinear shared length is measured separately. All nine cases have **zero overlapping cards, zero card-interior intersections, and zero collinear shared length**.

| Workflow | Layout       | Crossings | Total length | Longest edge | Backward edges\* | Bounds     | Initial zoom |
| -------- | ------------ | --------: | -----------: | -----------: | ---------------: | ---------- | -----------: |
| Upload   | Baseline     |         1 |          544 |          256 |                2 | 816 × 296  |         1.00 |
| Upload   | A: flow      |         0 |          544 |          256 |                2 | 816 × 296  |         1.00 |
| Upload   | B: subsystem |         0 |         1024 |          736 |                1 | 816 × 480  |         1.00 |
| Open     | Baseline     |         2 |         1192 |          832 |                2 | 860 × 296  |         1.00 |
| Open     | A: flow      |         0 |          432 |           72 |                2 | 816 × 296  |         1.00 |
| Open     | B: subsystem |         0 |          800 |          256 |                2 | 816 × 480  |         1.00 |
| Save     | Baseline     |         1 |          884 |          524 |                2 | 816 × 480  |         1.00 |
| Save     | A: flow      |         0 |          432 |           72 |                2 | 816 × 480  |         1.00 |
| Save     | B: subsystem |         0 |         2344 |         1136 |                3 | 1112 × 480 |         0.96 |

\*Backward means the destination precedes the source in geometric row/column reading order. It is not an error or an invented interaction; reverse/repeated authored steps remain intact.

Flow reduces Open's total route length by 64% and Save's by 51%, while retaining Upload's length and removing its crossing. All participants fit at full scale in these desktop captures. The same fixed bounds are used for initial camera framing, including any external route segments.

## Visual observations (not numeric scores)

- All variants start at the upper left; the numbered list remains the authoritative execution order.
- Flow makes Open's storage round trip two short parallel connections beside Document service. Its final Rendering interaction points upward; this is a conscious tradeoff for a compact graph, with a visible arrow and ordered list.
- Save places Documents and Notifications beside their shared source, so the storage branch no longer obstructs the notification path. Some blank grid cells remain; filling every cell is less important than readable branches.
- Subsystem columns make ownership easy to scan, but Upload's return is much longer. Save spreads across four ownership columns and routes the final notification back across most of the diagram. This is why ownership remains a secondary ancestry label rather than the primary placement rule.

## Reproduce evidence

Run `npm test` and `npm run build`, then serve the production bundle with `npm run preview -- --port 4180`.

Set `LAYOUT_REPORT=1` and run `npm test -- tests/layout/comparison.test.js`. This writes `artifacts.local/v1.1/layouts.json` with positions, paths, camera, and measurements. The frozen baseline and subsystem candidate live under `tests/layout/`; they are excluded from the product bundle.

With an externally available `playwright-core` and Chromium, run:

```sh
node tests/browser/layout-comparison.cjs
node tests/browser/workflow-layout.cjs
node tests/browser/mode-isolation.cjs
```

`PLAYWRIGHT_MODULE` can name an absolute installed module path; `CHROMIUM_EXECUTABLE` can select an installed browser. No dependency installation is required by the application. `DEMO_URL` overrides the default preview URL.

The comparison script renders the reported static geometry into the same production cards, edge renderer, and step list; it does not add a product layout selector or simulate candidate playback. It captures `baseline-`, `flow-`, and `subsystem-` screenshots for each workflow. The separate production workflow test captures `final-{width}-{workflow}.png` and executes every step at 1440 × 900, 1024 × 768, 390 × 844, and 320 × 480, checking direction, arrival, Replay, stable positions/camera, resizing, Inspector, and mobile access. The existing isolation test checks cancellation, reduced motion, repeated switches, gestures, and preserved architecture state.

## Validation

`npm test`: 211 tests in 25 files passed, including segment geometry, directed endpoints, responsive bounds, cycles/branches/typed parallel edges, and the existing playback/Inspector/architecture/isolation regressions. TypeScript and the production Vite build passed.

Production Chromium completed all three workflows at all four sizes, with one signal per step, correct rendered source/destination, arrival feedback, Replay, and unchanged coordinates/camera through playback and resizing. Every mobile participant was reached by panning. Inspector, repeated mode switches, cancellation, reduced motion, wheel navigation, and exact architecture viewport restoration passed. No console warnings or errors were observed. Screenshots and numeric/browser results are saved locally under `artifacts.local/v1.1/`.

## Limits

This is an equal-card grid heuristic for curated workflows, not a general graph framework. Larger/dense graphs may have crossings or tightly spaced ports; routes are chosen in authored order rather than jointly optimized. The small assignment search optimizes its heuristic only, with a capped local fallback beyond eight participants. There is no branching scheduler or inferred relationship.

All participants remain rendered exactly once. Initial fitting never shrinks below zoom 0.72; narrow screens require pan/zoom and list scrolling. Changing steps, modes, or viewport dimensions does not recompute positions or reset progress. After a major resize, close and reselect to choose fresh initial framing. Physical devices and non-Chromium browsers require separate validation.
