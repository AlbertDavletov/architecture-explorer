# Codebase Atlas — experimental 2D explorer

One persistent map of the fictional Loom document editor. Select a workflow to see its path through the same architecture; positions and camera stay put. This branch (`experiment/codebase-atlas`) explores an alternative to the dual explorer UI on `main`. It does not replace or merge into main.

## Run locally

Use Node.js 22.12+ (22.x) or 24.x and npm.

```sh
git clone --branch experiment/codebase-atlas https://github.com/AlbertDavletov/architecture-explorer.git
cd architecture-explorer
npm ci
npm run dev
```

Open the URL printed by Vite. For a production demo:

```sh
npm test
npm run build
npm run preview
```

No backend, private infrastructure, credentials or new runtime dependencies are required.

## A two-minute walkthrough

1. Explore the shared atlas: pan empty space, wheel/pinch to zoom, click a card to inspect it.
2. Choose **Upload an image**. All five authored participants and their directed relationships are emphasized. Other components remain in place.
3. Read the full numbered storyboard. **Start** executes one step; **Next** executes the following step. Wait for the signal and arrival feedback. There is no autoplay. **Replay** starts again.
4. Select a component between steps. Its Inspector overlays the right side without resizing the map. Available responsibility, context, metadata and workflow participation appear; Escape or Close returns focus to the card.
5. Choose **Open a document**, then **Save changes**. Geography and camera stay unchanged; each selection resets progress to Preview. Changing selection during a signal cancels the obsolete step.
6. Choose **Explore the atlas** for static architectural relationships.

Signals illustrate logical interactions, not live network traffic: blue requests, green data transfers, orange events. One moving signal per step, adaptive timing, static feedback with reduced motion. The camera never follows playback automatically.

## Model and layout

- `src/model/architecture.json`: canonical fictional architecture, reused without duplication.
- `src/atlas/model.ts`: curated membership, deterministic placement and one shared routed layout. Fifteen canonical components: the twelve participants across all workflows, plus Files, History and Live sessions for context.
- Six visual regions: Client application, Editor subsystems, Application services, Asset services, Storage, Collaboration. These groupings are presentation context, not inferred execution threads or executable containers.
- Explicit abstract participants (such as Rendering) have their own card; descendants are not substituted. Parent hierarchy containers not needed by the tours are omitted.
- `src/workflows/*.json`: the three existing authored sequences; unchanged. Selection only projects emphasis onto the shared atlas.
- `src/atlas/scene.ts`: maps shared geometry, selection and playback to React Flow nodes/edges. All 25 canonical relationships between included endpoints remain mounted.
- `src/workflows/useWorkflow.ts` and `src/graph/SignalEdge.tsx`: existing cancellation tokens, logical step state, adaptive duration, arrival and reduced-motion behavior.
- `src/inspector`: existing validated metadata. Missing optional fields are omitted; canonical responsibility/context is still available for components without enriched details.

`src/DualExplorer.tsx` retains the previous composition for regression tests. The application entry point renders only `AtlasApp`, a single persistent React Flow instance. Ordinary zoom changes scale, not architectural detail.

## Validation and limitations

`npm test` covers canonical data validation, geometry and routing, navigation/playback engines, legacy dual-mode behavior, the shared atlas, cancellation and Inspector state. `npm run build` runs TypeScript and Vite.

The atlas is intentionally curated, not automatically discovered. Static relationship crossings remain in this dense graph; workflow emphasis narrows attention. Laptop/mobile screens may need pan/zoom to reach distant groups; readable cards take priority over fitting the whole map into a tiny viewport. Mobile puts the scrollable storyboard below the canvas. Inspector is modal and available between execution steps. Source links and ownership are authored fictional examples, not evidence from a repository scan.

No semantic drill-down, 3D, function-level view, autoplay, advanced playback controls, automatic aggregation or PR integration. Optional themes are deferred. Artifact lifecycle is planned as a separate, explicitly authored model in the second sub-iteration.
