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
4. After **Store image**, the contextual image card shows the retained client original and its uploaded copy. After **Prepare preview**, it adds the preview representation; **Add to library** adds a reference, and **Show image** makes a preview copy available to the client.
5. Select a component between steps. Its Inspector overlays the right side without resizing the map. Available responsibility, context, metadata and workflow participation appear; Escape or Close returns focus to the card.
6. Choose **Open a document**, then **Save changes**. Geography and camera stay unchanged; each selection resets progress to Preview. Changing selection during a signal cancels the obsolete step. These workflows have no artifact metadata or artifact UI.
7. Choose **Explore the atlas** for static architectural relationships.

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

## Explicit artifact lifecycle

`src/atlas/artifacts/upload-image.json` adds optional data to the Upload tour without changing the canonical workflow JSON. One fictional `demo-image` has an authored starting location and effects keyed by existing step IDs. Each effect declares its operation, source location ID, result location/representation, source retention and explanation. Locations distinguish content copies from references. The compact card appears inside the current storyboard row; the full list remains scrollable.

The small validator/compiler supports create, transfer, copy, transform, store and reference. Copy/reference must retain the source; transfer explicitly removes that location; transform changes the representation with explicit retention; store marks its result as stored. Only copy, transform and reference are needed by this tour. A reference cannot be consumed as though it contained image bytes. Invalid IDs, participants, duplicate locations/steps and inconsistent operations fail validation.

Frames are derived from **completed** logical steps. No extra artifact clock, particle engine or callbacks: a moving signal leaves the previous artifact state visible until arrival. Replay restores the initial state; changing workflow cancels unfinished work. Colors never imply lifecycle operations. The authored Prepare preview step includes the processing result after the trigger; its orange event is not a file transfer. These are illustrative logical locations and outcomes, not a physical network/storage trace or a claim about when asynchronous processing really finishes. No extra Files interaction is invented.

## Validation and limitations

`npm test` covers canonical data validation, geometry and routing, navigation/playback engines, legacy dual-mode behavior, the shared atlas, cancellation and Inspector state. `npm run build` runs TypeScript and Vite.

With a production preview running, `node tests/browser/atlas.cjs` checks all three workflows, exact active participants, one signal, fixed coordinates/camera, real Inspector clicks, cancellation, pan/zoom, artifacts and reduced motion at desktop/laptop/mobile sizes. Supply `PLAYWRIGHT_MODULE` (module path/name) and `CHROMIUM_EXECUTABLE` for an existing Playwright/Chromium installation, and optionally `DEMO_URL` (default `http://127.0.0.1:4180`). Browser tooling is not a package dependency. Screenshots, a desktop WebM and the JSON result report are written under ignored `artifacts.local/atlas/`. `ATLAS_QUICK=1` runs desktop only. Legacy browser scripts target the dual-mode UI on main; the atlas has its own browser suite.

Iteration 1 verification: v1.1 passed 225 tests and its production build before being committed. v1.2 passed 243 tests across 28 files and its production build. Production Chromium completed all three workflows with normal and reduced motion at 1440×900, 1024×768, 390×844 and 320×480, with no console warnings/errors. Screenshots were visually reviewed; Processing's authored owner/source metadata was also checked in the actual Inspector. Mobile testing uses browser emulation, not physical devices.

The atlas is intentionally curated, not automatically discovered. Static relationship crossings remain in this dense graph; workflow emphasis narrows attention. Laptop/mobile screens may need pan/zoom to reach distant groups; readable cards take priority over fitting the whole map into a tiny viewport. Mobile puts the scrollable storyboard below the canvas. Inspector is modal and available between execution steps. Source links and ownership are authored fictional examples, not evidence from a repository scan.

No semantic drill-down, 3D, function-level view, autoplay, advanced playback controls, automatic aggregation or PR integration. Optional themes are deferred. Artifacts are limited to one authored image and one effect per relevant step; no separate moving artifact marker or multi-object simulation.
