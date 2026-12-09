# Codebase Atlas — one atlas, two renderers

One stable map of the fictional Loom document editor. Architecture is always visible; connections appear only for the selected workflow. This experiment lives in `experiment/codebase-atlas`. The dual explorer on `main` remains independent.

## Run locally

Use Node.js 22.12+ (22.x) or 24.x and npm.

```sh
git clone --branch experiment/codebase-atlas https://github.com/AlbertDavletov/architecture-explorer.git
cd architecture-explorer
npm ci
npm run dev
```

Open the URL printed by Vite. Production verification and preview:

```sh
npm test
npm run build
npm run preview -- --port 4180
```

No backend, credentials, private infrastructure or new package dependencies.

## Demo walkthrough

1. The initial atlas shows fifteen components in six regions, with no connections. Pan empty space, wheel/pinch to zoom, or select a card for its Inspector.
2. Choose **Upload an image**. Only its five authored relationships appear; unrelated components remain readable and inspectable. Positions and camera stay unchanged.
3. **Start / Next** execute one logical step at a time. Progress distinguishes Preview, Running, steps completed and Completed. The read-only storyboard keeps every numbered step and its endpoints; only the current or most recent step expands its description.
4. Watch the markers: the client starts with **Original**; **Store image** adds **Copy** at Uploads; **Prepare preview** adds **Preview** at Processing; **Add to library** adds a dashed link marker, **Reference**, at Catalog; **Show image** adds a Preview at the client. Copying retains its source. A single compact state area below the list offers the authored explanation under “About this state”.
5. Select Processing to open a **non-modal** details panel. Select another visible card directly to update the same panel; workflow selection and playback remain available. It shows authored metadata, workflow participation and current artifacts. Close or Escape collapses it and clears the highlight. Desktop docks the panel; smaller screens use a compact non-modal overlay. The camera does not reset, though docking narrows the visible canvas and may require manual panning.
6. **Replay** resets the artifact lifecycle. Choose **Open a document** or **Save changes** for other paths through the same map; these workflows have no artifact metadata. The selector's **×** cancels active work, clears progress/markers/connections and returns to **Select a workflow** while retaining geography and camera.
7. Use the small **Light / Dark** button for either theme. Light is the default; theme selection is session-only.
8. Switch **2D / 3D** in the header. 2D remains the default. 3D is a **fixed isometric SVG city**: equal-height buildings with muted technical-glass faces, six separated rectangular district platforms, district colors, aligned rows/columns, a subtle isometric grid and compact nameplates. Click a building's roof or either face to inspect it; Tab then Enter/Space also selects it. Artifact tabs occupy reserved space beneath each building. It supports drag pan, wheel/pinch zoom and **Overview**. Focus its canvas for arrow-key pan, `+`/`-` zoom and `Home` to fit the scene into the currently available area, including when Inspector is open. Renderer switches wait until an active step finishes; they preserve the workflow, completed steps, markers, selection and Inspector. Both cameras are retained independently. No rotation or automatic following.

Blue = request, green = data, orange = event. One execution signal, adaptive timing, arrival feedback and reduced motion are reused from the existing engine. No autoplay or automatic camera flights. Caption and legend sit outside the pannable map so they cannot cover cards or region labels.

## Authored data and presentation

- `src/model/architecture.json`: canonical public fictional components and relationships; unchanged.
- `src/atlas/atlas.json`: stable region IDs, names/descriptions, membership, positions, column counts and spacing. `config.ts` and `model.ts` validate values, duplicate/unknown IDs, overlapping regions and missing workflow participants, then build one deterministic layout. The reviewed 208×96 cards and all fifteen positions are preserved.
- `src/workflows/*.json`: unchanged logical sequences. `scene.ts` filters visible edges only; the underlying 25 relationships and their original routing remain available. Explicit abstract participants such as Rendering retain their own identity.
- `src/atlas/artifacts/upload-image.json`: optional lifecycle companion to Upload. The existing compiler supports explicit create/transfer/copy/transform/store/reference operations and retention. Markers and the state area both derive from its **completed-step frames**, with no second state machine or clock. Content uses an image icon; references use a link icon and dashed border. Markers stay inside cards and never affect layout or ports.
- `src/atlas/data.ts`: validates optional artifacts separately. Invalid artifact JSON produces a diagnostic for the affected tour and disables only its artifact display; architecture and all workflows still work.
- `src/atlas/renderer.ts`: small shared renderer contract. `scene.ts` projects the same canonical components, workflow emphasis and artifact markers for both views. `AtlasCanvas.tsx` retains React Flow; `isometric/` uses a dedicated deterministic presentation layout and smooth SVG curves, with a local camera; identities and membership remain shared. Both reuse `SignalEdge` and the one existing workflow controller. Hidden renderers are inert, transparent and never receive a live signal.
- `src/inspector`: validated fictional metadata, with missing optional fields omitted. The old `DualExplorer` composition and its regression coverage remain available in source.

The lifecycle describes authored logical outcomes, not a physical storage/network trace. The preview step includes the result after an event triggers processing; the orange signal is not an image file. No state is inferred from signal color, and cancelled steps cannot add markers.

## Validation and limitations

`npm test` covers geometry/routing, unchanged geography, core and legacy playback, exact workflow edges, clear/switch cancellation, markers/retention, optional-data failure, Inspector, progress and themes. `npm run build` runs TypeScript and Vite.

With production preview running, use `node tests/browser/atlas.cjs`. Point `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE` at an existing Playwright/Chromium installation; optional `DEMO_URL` defaults to `http://127.0.0.1:4180`. The suite exercises all tours, normal/reduced motion, both themes, actual Inspector clicks, pan/zoom, marker geometry and cancellation at 1440×900, 1024×768, 390×844 and 320×480. Screenshots, WebM and results go to ignored `artifacts.local/atlas-v1.3/`. `ATLAS_QUICK=1` runs desktop only. `node tests/browser/atlas-demo.cjs` records a short, focused Upload walkthrough with the same environment settings. Legacy browser scripts target the old UI on main.

Artifact icons and labels are larger and use stronger contrast in both themes. They retain the existing card dimensions, coordinates, ports and compiled-frame semantics. The storyboard omits the explanatory footer; Loom remains an authored fictional illustration, not a runtime recording.

The new renderer suite is `node tests/browser/atlas-renderers.cjs`, using the same environment variables and production preview. It runs all three tours in both views at 1440×900, 1024×768, 390×844 and 320×480, plus reduced-motion desktop/mobile runs; checks isolation, one signal, direction, stable geography, independent cameras, Inspector and frame preservation. Results and screenshots go to ignored `artifacts.local/atlas-v1.4.2/`. `atlas-inspector.cjs` retains the focused Phase A non-modal regression; `atlas-renderer-demo.cjs` records a short view-switching walkthrough. `atlas-camera.cjs` additionally checks real Chromium touch pan/pinch and moving SVG signals.

See [renderer decision](docs/RENDERERS.md) for the CSS/SVG, custom SVG and Three.js/R3F comparison, shared-state boundaries, dependency assessment and bundle impact. No new dependencies were added. Every building has the same decorative height: height means **neither size, complexity, traffic, importance nor duration**.

The [v1.6.2 material report](docs/ISOMETRIC-V1.6.2.md) compares Technical Glass and Muted Solid, documents the selected per-face materials and workflow emphasis, and investigates the previous test timeout. `tests/browser/atlas-materials.cjs` captures the final materials in both themes; set `ATLAS_ARTIFACT_DIR=artifacts.local/atlas-v1.6.2` for current captures and the demo.

The [v1.6.1 platform report](docs/ISOMETRIC-V1.6.1.md) describes rectangular world-space platforms, aligned buildings, updated routing and comparable evidence. The [v1.6 report](docs/ISOMETRIC-V1.6.md) retains the palette, selection and curve design rationale. `tests/browser/atlas-city.cjs` captures eight city states in both themes at desktop/laptop sizes; `CITY_STAGE=before` names a baseline run; `CITY_ROOT` optionally selects a capture folder (default `artifacts.local/atlas-v1.6.1`). `atlas-city-quality.cjs` checks rendered framing, labels, marker ownership, route clearance and keyboard building selection. `atlas-city-hardening.cjs` verifies whole-building selection, simultaneous execution emphasis, Inspector-aware Overview, all three curved graphs and their motion-path contract at all four sizes in both themes. The previous v1.6.1 gallery and recording remain in the ignored `artifacts.local/atlas-v1.6.1` folder. The [v1.5 report](docs/ISOMETRIC-V1.5.md) retains the previous iteration's evidence.

This is a curated map, not repository scanning. The alternative view is fixed isometric, not full interactive 3D: no rotation, perspective camera, physical lighting simulation or depth buffer. Directed paths intentionally use a foreground overlay with roof anchors and sampled quadratic/cubic curves; selected paths can still cross one another. Name/marker reservations are tuned and tested for this authored Loom scene, not a general arbitrary-text layout engine. Small screens need manual pan/zoom and scrolling. Mobile checks use browser emulation, not physical devices. The Inspector overlay may cover surrounding content, and docking can crop part of the saved viewport without changing its camera. In 3D, Overview explicitly fits the remaining space; small fitted scenes require zoom for reading. Artifact markers currently target this one authored image; they are not a general multi-object visualization. No semantic drill-down, function view, metric-driven heights, new workflows, advanced playback or PR integration.
