# Loom in Groma and Architecture Explorer

Groma recovered source ownership for all 21 package entry files. The raw map gave all of them the title **Index**, under one system, with no containers or relationships. After curation the web viewer could traverse all **17 authored steps**. The ordered list made both endpoints readable even when the map zoomed too far to show the whole route. Architecture Explorer used fewer visible siblings at a time and moved the camera between contexts. Both tools needed the scenario order supplied by an author.

## A. Environment and reproduction

The input was PR #5 at `58d2736b163622fd4de9ccbafb9e484bec4470cb`. The Linux run used Groma **0.8.0**, **@groma/scanner-typescript 0.2.6**, Node **24.23.0**, npm **11.21.3** and fixture TypeScript **5.9.3**. The web observations used headless Chromium 140 at 1440 × 900. A separate browser container served the production build of Architecture Explorer with reduced motion enabled.

The [Dockerfile](Dockerfile) pins the base digest and direct tool versions. The only build input was that file. Network access was available for installation. npm metadata for the CLI, Linux x64 executable package and plugin declared no lifecycle hooks. The CLI launches a platform binary and the plugin executes its bundled JavaScript. npm lifecycle scripts were disabled. At runtime the non-root container had no network interface beyond loopback, no published ports, no added capabilities, no credential mounts and one bind mount for the exported fixture. HOME and the writable npm cache were temporary. No work-source or AI integration was enabled. The generated agent instructions stayed in the disposable copy.

To repeat the measurements from a Linux shell, create a writable temporary directory for the fixture. These commands reproduce the archive, runtime and scan. On Linux, give the container's `node` user write access to the extracted files. The original run used Docker Desktop's writable bind mount. Keep the source commit fixed when comparing runs.

```sh
fixture=$(mktemp -d)
git archive 58d2736:experiments/loom-monorepo | tar -x -C "$fixture"
git -C "$fixture" init
docker build -t loom-eval-local:0.8.0 - < experiments/loom-monorepo/evaluation/Dockerfile
docker run --rm -it --user node --network none --cap-drop ALL \
  --security-opt no-new-privileges --mount "type=bind,source=$fixture,target=/loom" \
  loom-eval-local:0.8.0 sh
```

Inside the container the measured setup and validation commands were:

```sh
mkdir -p "$HOME"
git config --global --add safe.directory /loom
test "$(git rev-parse --show-toplevel)" = /loom
cp -r /opt/npm-cache /tmp/npm-cache
export npm_config_cache=/tmp/npm-cache npm_config_offline=true
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
groma --version
groma --help
groma init --help
groma plugin add --help
groma web --help
groma init Loom --directory groma
groma plugin add /opt/tools/node_modules/@groma/scanner-typescript
```

Set `automaticUpdates` to false in the generated config. Its plugin path is an image path shared by every reproduction. TypeScript inputs were the 21 entries, 22 package manifests including the root, and one tsconfig. The two JavaScript test files triggered an optional scanner suggestion. Only TypeScript was selected. The exact include/exclude lists and empty work sources are preserved in the [baseline config](baseline/config.json).

```sh
groma scanner check
groma scan
# Snapshot groma/ before starting the web viewer, which scans on startup.
groma web --port 4747
```

Use a browser on the container's loopback interface. The measurement used Playwright Core and the bundled Chromium from the Dockerfile. For the curated run, stop the viewer and copy the contents of [curated](curated) over the architecture directory in a fresh copy of the fixture with an empty `groma/`. These snapshots are deployment bundles: source links resolve when the bundle is installed as `/loom/groma`. Validate with `groma view upload-image --plain`, `groma view open-document --plain` and `groma view save-changes --plain`, then reopen the web viewer.

## B. Raw scan

| Evidence | Measured result |
| --- | --- |
| npm workspace | 21 members and 23 distinct directed manifest dependencies. The verification script checked each against imports in the entry file. One is type-only. |
| Source ownership | 21 generated component documents, covering 21 distinct entry files in 21 distinct workspace members. The CLI did not print a separate module-root count. |
| C4 output | One system named during initialization, zero containers, 21 components, zero persisted relationships and zero flows. CLI summary: `created 22, refreshed 0, matched 0`. |
| Runtime evidence | Three fixture tests exercised open, upload and save. Groma did not emit a per-call evidence inventory or a matched HTTP edge. Runtime evidence recognized internally is unmeasured. |
| Diagnostics | No scan warnings, errors or unresolved counts printed. The readiness check said the plugin has no readiness hook. TypeScript resolved the imports; an unresolved count from Groma is unavailable. |

The [unmodified architecture](baseline) contains the 25 durable output files. Local lock/revision state is excluded from both snapshots. Initialization also created `AGENTS.md` outside the bundle. The [21 component records](baseline/systems/loom/components) are the component-to-source inventory: each contains the exact source path, scanner ID and any retained symbol. For example, `processing-src-index` owns `packages/assets/processing/src/index.ts`. Groma preserved distinct identities even when the titles collided.

**Raw viewer observation.** All components shared the zone **Unidentified container**. There were no connection lines to interpret. Repeated Index labels were the main obstacle. The system details listed the components, and choosing a component then **How it's built** exposed its code path. The screenshots use known component IDs to select representative client and cloud records. The original map had no selectable client/editor or cloud/services areas. [Overview](screenshots/raw-overview.png) · [Web](screenshots/raw-web.png) · [Document service](screenshots/raw-cloud.png) · [Processing source](screenshots/raw-processing.png)

## C. Manual curation

[View the curated system overview](screenshots/curated-overview.jpg).

- Retained all 21 stable IDs and source references. Renamed the records and used the package READMEs for responsibility descriptions. Web's entry became Application shell, Desktop's became Desktop workspace, and Mobile's became Mobile reader.
- Added four conceptual runtime boundaries: Web app, Desktop, Mobile app and Cloud. These reflect the clients and the common cloud handler in the synthetic scenarios. There are no deployed processes to discover. The shared client HTTP adapter remained directly under Loom to avoid assigning a library used by three clients to one runtime.
- Added six non-overlapping groups: Editor and Rendering inside Web, plus App services, Asset services, Data storage and Collaboration inside Cloud. Editor and Rendering are peers here. Explorer nests Rendering under Editor. Clients is implicit in the three client containers. Storage and collaboration remain in-memory modules.
- Authored the minimum 14 distinct directed relationships needed by the three flows. The 17 rows reuse three endpoint pairs. Descriptions in the component records distinguish direct calls, data and logical transport through intermediaries. Other source dependencies are deliberately outside the flow overlay. No scanner-derived row existed to replace.
- Groma initially rejected a group whose filename differed from its ID. Aligning the filenames and IDs resolved the load error. [Curated records](curated) · [Groma Markdown contract](https://github.com/MrLesk/Groma.md/blob/v0.8.0/docs/component-markdown.md)

## D. Workflows

Every row below was checked against the original JSON, Groma's loaded Markdown and the web viewer's source and destination buttons. The browser selected the first action and advanced using Next; each expected action acquired the current-step marker. Previous moved back before each screenshot. All three flows are authored; each has zero derived steps.

| Scenario | Directed steps, in the reference order | Mapping and visual result |
| --- | --- | --- |
| [Upload an image](curated/flows/upload-image.md) · 5 | Shell → Gateway → Uploads → Processing → Catalog → Shell | Store image includes the original-file write inside Uploads. Catalog's return to Shell summarizes the reply through Processing, Uploads, gateway and adapter. No extra Files step was inserted. [Viewer](screenshots/upload-image.jpg) |
| [Open a document](curated/flows/open-document.md) · 6 | Shell → Gateway → Document service → Documents → Document service → Document state → Scene graph | Documents returning the model has its own direction. The shell receives and snapshots the response, then calls render. Scene graph is the callable entry for the reference's Rendering group. [Viewer](screenshots/open-document.jpg) |
| [Save changes](curated/flows/save-changes.md) · 6 | Authoring → Document state → Gateway → Document service → Documents; then Document service → Notifications → Interface | The shell submits the state through the client adapter. The receipt returns to the interface through the shell. After the storage write, the next row starts at Document service as in the reference. No event broker or push channel is implied. [Viewer](screenshots/save-changes.jpg) |

All three loaded and retained step order. The [sampled upload walkthrough](screenshots/upload-walkthrough.gif) displays five actual browser frames at a fixed pace. It samples focused steps and does not measure animation timing.

## E. Change detection

In the disposable fixture, Mobile gained a `0.0.0` dependency on Text layout and a real `readLines(id)` operation calling `layoutText(await readDocument(id))`. The old reader remained. The fixture lockfile and graph assertion were updated locally. The variant type-checked, passed all three tests, and had 24 direct edges and zero cycles. The committed application source is the original baseline.

| Measurement | Before | After |
| --- | --- | --- |
| Workspace members / declared edges | 21 / 23 | 21 / 24 |
| Components / authored / derived relationships | 21 / 14 / 0 | 21 / 14 / 0 |
| Curated descriptions, groups and flows | Six groups, three valid flows | All 38 durable bundle files byte-identical by SHA-256, all three flows loaded again |
| Mobile code reference | Entry file, symbol `readDocument` | Same file and symbol. No persisted mention of `readLines` or Mobile → Text layout |
| Explicit scan | Original raw run created 22 records | `created 0, refreshed 21, matched 0`; internal write revision advanced from 5 to 6. No warning or semantic diff. |

**Watch observation.** The live viewer was open during the edit. More than two minutes after the source write, the internal revision was still 5 and the viewer log contained only its startup address. We observed no visible change or completed reconciliation during this interval on the Docker Desktop bind mount. We then stopped the server before the explicit scan. The experiment cannot distinguish a missed filesystem event from an update that produced no visible architecture change.

## F. Workflow UX

These observations come from one desktop viewport, one operator and the three fixture scenarios. Action counts describe the tested route through the controls. They are not timings or user-study scores.

| Question | Groma web | Architecture Explorer |
| --- | --- | --- |
| Full path and direction | One selection opened the complete numbered list, including both endpoints of every step. The list stayed visible across runtime boundaries. Focusing a step zoomed the map to a subset of the route. | The control showed the active action and its fraction, such as 1/5. The canvas followed the current interaction through the hierarchy. The full endpoint list was absent from the tested playback view. |
| Progress and navigation | One selection to read the list. One first-step selection and 4/5/5 Next actions to inspect all upload/open/save steps. Previous and Clear focus were available. Each row linked to its endpoints. | Open Workflows, select scenario, Start, then 4/5/5 Next actions. No manual level changes were necessary during playback. Breadcrumbs and changing siblings showed which context was active. |
| Context and density | Curation made client and cloud zones identifiable. In the isometric focused view the details pane occupied the right side; small map labels and lines competed for space. The numbered pane stayed legible. | Upload moved from Clients/Cloud through Cloud to Asset services. Save started in Editor. The smaller sibling sets reduced visual competition, while cross-boundary steps showed aggregated endpoints at higher levels. |
| Inspection | A component and its How it's built tab exposed the source file. The raw map required an ID or path to distinguish the Index labels. | Explorer's inspector supplies authored context for selected examples, including Processing. Its source link identifies the demo fixture. The root tests cover inspection and camera restoration. |

## G. Assessment

1. **Automatic reconstruction.** Groma supplied a stable, traceable inventory across every entry. In this fixture it recovered none of the reference's runtime boundaries or directed collaborations as persisted edges.
2. **Maintenance.** Source ownership survived a real import change. Human work supplied 21 names and descriptions, four boundaries, six groups, 14 relationships and three ordered flows. A valid rescan can leave a stale explanation untouched; preservation and correctness are separate questions.
3. **C4 fit.** The model can express the client/cloud split and the three logical scenarios. Single-container ownership and non-nested groups make it a partial representation of the five-depth editor hierarchy.
4. **Complete-path comprehension.** For checking order, return directions and what follows the storage write, Groma's persistent list was easier for this reviewer. Seeing every physical route simultaneously was unnecessary for those questions.
5. **Semantic Zoom.** Explorer made it easier to explain *where* a step takes place by changing the visible sibling set. Tracing several steps back-to-back required remembering earlier contexts.
6. **Hybrid option.** Use Groma's source references, IDs and curated flow records as candidate input, then project selected scenarios into Explorer's hierarchy. A small read-only adapter could test whether the extra hierarchy and mapping work pays for itself.
7. **Scanner decision.** This experiment establishes no technical need for a second TypeScript scanner. The limiting evidence was semantic ownership, the unmodelled HTTP handler, and business ordering. A decision to adopt or extend Groma should also test a representative framework router and richer file naming, and measure ongoing author effort on more than one change. This fixture alone cannot settle a product-wide choice.

**Validation.** The clean baseline install, both fixture type-checks and both sets of three workflow tests passed. Architecture Explorer passed 167 tests across 18 files and its production build. The browser exercised all 17 Explorer steps as well as all 17 Groma steps. The committed changes are confined to the synthetic experiment. No downloaded executables, npm modules, generated agent instructions, runtime state, host-specific home paths or caches are included.
