# Architecture Explorer

One product, two perspectives on a software system:

- **Architecture Explorer — Explore the system.** Navigate its hierarchy through spatial Semantic Zoom.
- **Workflow Explorer — Understand an operation.** See every authored participant and the complete step sequence on one stable 2D canvas.

Both modes share the architecture, three workflow definitions, signal colors, and Component Inspector. Loom is a **fictional** collaborative document editor. All relationships, workflow sequences, ownership, flags, and metrics are authored demo content. No production telemetry, employer architecture, backend, or private infrastructure is used.

## Quick Start

Use Node.js **22.12+ (22.x) or 24.x** and npm. The demo is validated with Node 24.16.0.

```sh
git clone https://github.com/AlbertDavletov/architecture-explorer.git
cd architecture-explorer
npm ci
npm run dev
```

Open the local URL printed by Vite. For an existing checkout with dependencies installed, run `npm run dev`.

```sh
npm test
npm run build
npm run preview
```

Build type-checks and writes `dist/`. Preview serves that production bundle and prints its URL. Keep the terminal running during a presentation.

## Two explorer modes

Use the two compact buttons at the top to switch perspectives.

**Architecture Explorer** opens at Clients and Cloud. Click a component to select it, then use its magnifier, Enter, or an inward wheel/trackpad gesture to explore. Drag empty canvas to pan. Outward zoom past the current boundary returns to the saved parent view; breadcrumbs reach any ancestor. System overview also recenters the root. Escape clears selection or returns one level. Architecture edges remain static; workflow controls live exclusively in Workflow Explorer.

**Workflow Explorer** initially has no selected workflow and creates no participant graph. Choose Upload an image, Open a document, or Save changes. Every component explicitly referenced by a step appears once, even if it is a parent or comes from a different architectural depth. Only authored workflow interactions are drawn; repeated directed endpoint/type combinations share one visual edge. Repeated logical steps remain distinct entries.

| Workflow        | Unique participants | Ordered steps |
| --------------- | ------------------: | ------------: |
| Upload an image |                   5 |             5 |
| Open a document |                   6 |             6 |
| Save changes    |                   7 |             6 |

Start and Next each run one step: highlight the source/destination, briefly focus them, animate one signal, show arrival feedback, then wait. Replay resets progress. The full numbered list stays accessible, with names, endpoints, and completed/current/upcoming states; it is read-only. Desktop also shows concise descriptions. On mobile the list scrolls in a compact bottom section.

Blue means request, green data transfer, and orange event. The camera never moves automatically during playback. Pan and zoom manually between steps. Reduced motion replaces the animated signal with a stationary marker. Close clears the selected workflow and returns focus to the dropdown; Escape in its controls also closes it. Changing the workflow, including during a signal, cancels the old activity and frames the new graph in Preview.

### Switching modes and lifecycle

Each mode keeps its own mounted, independently sized React Flow canvas. The inactive mode is hidden and inert. Returning to Architecture restores its level, selection, history, and viewport (normal resize handling still applies). A navigation already requested in Architecture may finish while that mode is hidden.

Workflow selection, camera, selection, and completed progress remain in memory across mode switches. Switching away during focus or animation cancels that visual action and marks the same logical step as interrupted. Returning never autoplays: Start (first step) or Next (later steps) repeats the interrupted step from its beginning. Completed steps are not repeated. Run tokens reject obsolete animation callbacks and duration measurements. Close or reload clears workflow state.

### Flat layout and context

Each authored participant appears once on a flow-oriented grid: two columns on compact canvases, three on desktop. The first interaction reads left to right at the top; the remaining cards are placed to keep connected participants close, avoiding blocked direct paths. A workflow-specific orthogonal router chooses clear card-side connections and separates reverse/typed edges. Parent paths remain secondary labels, with no extra group nodes, aggregation, selective expansion, or participant hiding.

This approach was selected over subsystem columns after comparing all three unchanged Loom workflows. Desktop crossings fell from 1/2/1 to zero; Open and Save routes became substantially shorter. See the [layout comparison](docs/WORKFLOW_LAYOUT.md) for measurements, screenshots reproduction, and tradeoffs.

The layout is computed when a workflow is selected and stays fixed through Start, Next, Replay, mode switching, and resizing. Changing workflows can choose a new layout. The initial camera tries to fit the complete graph while preserving readable labels. **Every participant is rendered; every participant fitting in the current viewport is best-effort.** On small screens, use ordinary pan and zoom. The list scrolls to the current step without moving the canvas.

## Component Inspector

Processing, Documents, Composition, and Notifications have an info action whenever they are visible and interactive. Click it directly without first selecting the card. Unconfigured leaves have no action. Parents never have Inspector, even when explicitly included in a workflow (for example, Rendering in Open a document); flat parent cards do not expand.

Inspector opens as a floating dialog on desktop or a bottom sheet on mobile. It preserves camera, selection, and workflow progress. Close or Escape restores focus to the info action. Close the dialog before switching modes or advancing a step. Details are authored and optional, and public links point to this demo's real resources. Metrics and flags describe examples; they do not report live values or control services.

## Demo in 3 Minutes

Use a 1024 x 768 or larger desktop window.

1. **0:00 — Architecture.** Explain Clients and Cloud, then enter **Clients > Web app > Editor > Rendering**. Show Scene graph, Text layout, Image layers, and Composition.
2. **0:45 — Switch perspectives.** Choose **Workflow Explorer**, then **Upload an image**. Point out all five participants, their architectural paths, and the complete ordered step list.
3. **1:10 — Follow the operation.** Click **Start**, wait for arrival, then **Next** twice. The camera stays still while the steps explain Request upload, Store image, and Prepare preview.
4. **1:45 — Inspect.** While waiting, open the info action on **Processing**. Expand Metrics, explain that the metadata is fictional, then close with Escape. Progress and camera remain unchanged.
5. **2:15 — Finish.** Click Next twice to complete the workflow; show Replay. Switch to **Architecture Explorer**: you are still inside Rendering at the saved viewport.
6. **2:40 — Reset.** Click System overview and empty canvas. Switch to Workflow Explorer, close the workflow, then return to Architecture Explorer.

For an interrupted demonstration, close Inspector first. Close the workflow to clear its progress, then return to Architecture and use System overview. Reloading also resets the app.

## Edit the demo

- [Architecture fixture](src/model/architecture.json): 29 components, 31 relationships, five depths. Component IDs are unique; parents must exist and be acyclic. Relationships have valid endpoints and request/data/event kinds. The overview is Clients / Cloud; populated areas have 2-5 siblings.
- [Workflow catalog](src/workflows/catalog.ts): the three existing JSON definitions are separate from architecture and must reference real directed relationships. Array order determines execution; steps are illustrative logical interactions, not complete network traces.
- [Inspector metadata](src/inspector/details.json): explicit leaf entries with optional summary, owner, source, documentation, usedBy, featureFlags, metrics, tests, and resources. Invalid entries are unavailable; absolute HTTP(S) links must not contain credentials or whitespace.

See [the product vision](docs/VISION.md) and [the Loom architecture audit](docs/DEMO_ARCHITECTURE.md).

## Implementation and regression coverage

Architecture model and Semantic Zoom remain separate from workflow projection and playback. [ArchitectureExplorer](src/graph/ArchitectureExplorer.tsx) owns the existing hierarchy/camera. [projectWorkflow](src/workflow-explorer/projection.ts) validates exact authored endpoints and deduplicates participants/visual edges without altering ordered steps. [layoutWorkflow](src/workflow-explorer/layout.ts) combines deterministic [placement](src/workflow-explorer/placement.ts) and isolated [workflow routing](src/workflow-explorer/routing.ts); Architecture routing is unchanged. [WorkflowCanvas](src/workflow-explorer/WorkflowCanvas.tsx) renders the fixed graph with existing signal SVGs; [WorkflowStepList](src/workflow-explorer/WorkflowStepList.tsx) explains progress.

The shared playback hook accepts no navigation adapter in Workflow Explorer, so it projects exact endpoints and cannot call a camera. Its optional hierarchical adapter remains covered by the existing cancellation/navigation regressions; it is not used by either v1.0 product mode. The obsolete floating workflow controls were removed; their selection, keyboard-cancellation, and focus-return tests were migrated to the actual mode UI.

`npm test` covers model validation, flat projection, repeated interactions, layout/routing, playback, mode lifecycle, Inspector, and the existing architecture/history/gesture regressions. Synthetic tests retain eight-sibling and seven-level stress cases. The dense fixture remains available in development at `?fixture=dense` and excluded from production; its architecture exploration still works, while the Loom workflow catalog reports an explicit mismatch instead of inventing participants.

## Limits

This PoC supports authored sequential workflows, not branching execution or parallel scheduling. Relationships may go backward or form cycles. Small graphs (up to eight participants) compare bounded grid assignments using a distance/obstruction heuristic; larger graphs use at most twelve improvement passes. Routing checks complete segments against cards, but does not globally minimize crossings or guarantee clear spacing for arbitrarily dense graphs. The author owns workflow complexity: the UI never removes participants to simplify it. Large graphs and small viewports require pan/zoom; there is no automatic camera follow. Layout orientation is chosen at selection time, so close and select the workflow again if you want it reframed after a major window-size change.

No extraction, editing/persistence, telemetry, or backend integration is implemented. Chromium checks supplement the automated tests; physical touch/trackpad devices, screen readers, and non-Chromium browsers need separate evaluation.
