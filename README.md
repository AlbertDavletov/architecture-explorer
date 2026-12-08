# Codebase Atlas — experimental 2D explorer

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

Blue = request, green = data, orange = event. One execution signal, adaptive timing, arrival feedback and reduced motion are reused from the existing engine. No autoplay or automatic camera flights. Caption and legend sit outside the pannable map so they cannot cover cards or region labels.

## Authored data and presentation

- `src/model/architecture.json`: canonical public fictional components and relationships; unchanged.
- `src/atlas/atlas.json`: stable region IDs, names/descriptions, membership, positions, column counts and spacing. `config.ts` and `model.ts` validate values, duplicate/unknown IDs, overlapping regions and missing workflow participants, then build one deterministic layout. The reviewed 208×96 cards and all fifteen positions are preserved.
- `src/workflows/*.json`: unchanged logical sequences. `scene.ts` filters visible edges only; the underlying 25 relationships and their original routing remain available. Explicit abstract participants such as Rendering retain their own identity.
- `src/atlas/artifacts/upload-image.json`: optional lifecycle companion to Upload. The existing compiler supports explicit create/transfer/copy/transform/store/reference operations and retention. Markers and the state area both derive from its **completed-step frames**, with no second state machine or clock. Content uses an image icon; references use a link icon and dashed border. Markers stay inside cards and never affect layout or ports.
- `src/atlas/data.ts`: validates optional artifacts separately. Invalid artifact JSON produces a diagnostic for the affected tour and disables only its artifact display; architecture and all workflows still work.
- `src/inspector`: validated fictional metadata, with missing optional fields omitted. The old `DualExplorer` composition and its regression coverage remain available in source.

The lifecycle describes authored logical outcomes, not a physical storage/network trace. The preview step includes the result after an event triggers processing; the orange signal is not an image file. No state is inferred from signal color, and cancelled steps cannot add markers.

## Validation and limitations

`npm test` covers geometry/routing, unchanged geography, core and legacy playback, exact workflow edges, clear/switch cancellation, markers/retention, optional-data failure, Inspector, progress and themes. `npm run build` runs TypeScript and Vite.

With production preview running, use `node tests/browser/atlas.cjs`. Point `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE` at an existing Playwright/Chromium installation; optional `DEMO_URL` defaults to `http://127.0.0.1:4180`. The suite exercises all tours, normal/reduced motion, both themes, actual Inspector clicks, pan/zoom, marker geometry and cancellation at 1440×900, 1024×768, 390×844 and 320×480. Screenshots, WebM and results go to ignored `artifacts.local/atlas-v1.3/`. `ATLAS_QUICK=1` runs desktop only. `node tests/browser/atlas-demo.cjs` records a short, focused Upload walkthrough with the same environment settings. Legacy browser scripts target the old UI on main.

Artifact icons and labels are larger and use stronger contrast in both themes. They retain the existing card dimensions, coordinates, ports and compiled-frame semantics. The storyboard omits the explanatory footer; Loom remains an authored fictional illustration, not a runtime recording.

This is a curated map, not repository scanning. Selected routes can still cross. Small screens need manual pan/zoom and scrolling; mobile checks use browser emulation, not physical devices. The Inspector overlay may cover surrounding content, and docking can crop part of the saved viewport without changing its camera. Artifact markers currently target this one authored image; they are not a general multi-object visualization. No semantic drill-down, function view, 3D, new workflows, advanced playback or PR integration.
