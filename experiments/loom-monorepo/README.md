# Loom scanner evaluation

The [completed Groma evaluation](evaluation/REPORT.md) includes the raw and curated maps, all three validated flows, browser captures and the controlled change results.

This fictional npm workspace gives Groma and Architecture Explorer the same document editor to describe. The reference has 29 components, 31 directed signals and five depths. Compare source ownership, runtime boundaries and the three authored walkthroughs separately. [Reference model](../../src/model/architecture.json) · [Architecture audit](../../docs/DEMO_ARCHITECTURE.md) · [Guided workflows](../../src/workflows)

## Package map and dependency graph

Each row is one npm workspace. Read the last column from left to right as consumer → direct provider. All names have the `@loom/` scope. The 23 edges across 21 packages include the type-only Document state → client-api edge. The private workspace root and development compiler are excluded from both counts.

| Conceptual area / component | Package | Direct internal dependencies |
| --- | --- | --- |
| Clients / Web app / Application shell | web | client-api, document-state, interface, scene-graph |
| Clients / Desktop | desktop | client-api |
| Clients / Mobile app | mobile | client-api |
| Shared client HTTP adapter (implementation detail) | client-api | — |
| Editor / Interface | interface | authoring |
| Editor / Authoring | authoring | document-state, history |
| Editor / Document state | document-state | client-api (document type) |
| Editor / History | history | document-state |
| Rendering / Scene graph | scene-graph | text-layout, image-layers, composition |
| Rendering / Text layout | text-layout | — |
| Rendering / Image layers | image-layers | — |
| Rendering / Composition | composition | — |
| App services / API Gateway | api-gateway | document-service, uploads |
| App services / Document service | document-service | documents, live-sessions, notifications |
| Asset services / Uploads | uploads | files, processing |
| Asset services / Processing | processing | files, catalog |
| Asset services / Catalog | catalog | — |
| Data storage / Documents | documents | — |
| Data storage / Files | files | — |
| Collaboration / Live sessions | live-sessions | — |
| Collaboration / Notifications | notifications | — |

Clients groups the three apps. Web owns its shell and uses the Editor libraries. Rendering groups four of those libraries. Cloud groups App services, Asset services, Data storage and Collaboration. All eight group names describe ownership or responsibility. The cloud modules run together in the fixture. Maps store documents and files, and strings stand in for images.

## Run the fixture

From the repository root, using Node 24 (verified with 24.16.0 and npm 11.16.0):

```sh
cd experiments/loom-monorepo
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
```

The local lockfile installs TypeScript 5.9.3 and links the workspaces. Verification checks package identity, versions, Node entry resolution, imports against manifests, cycles and baseline counts. The workflow tests exercise these paths through a mocked fetch transport. Only the test harness imports both sides. It passes standard Request and Response objects in memory.

- **Open a document.** A client requests a document. The gateway calls Document service, which reads Documents. The web shell copies the model and renders its text and image layers.
- **Save changes.** Interface delegates the edit to Authoring, which checkpoints the previous state. After persistence the service records the session revision and creates a notification. The web interface displays the receipt returned over HTTP. Live sessions models revision tracking only.
- **Upload an image.** The gateway dispatches the request to Uploads. Processing reads the stored original, writes a preview and publishes its key through Catalog. The key returns to the client in the upload response.

## What Groma can evaluate

The TypeScript scanner selects named manifests, resolves package exports to source and reads compiler configuration. This fixture uses explicit workspace paths, unique names and ordinary exported functions. The named root manifest can also enter package discovery. Check source membership separately from npm's count. Default filters cover TypeScript and manifests and exclude installed modules, build output and the root test directory. Keep the installed scanner's include/exclude settings with the results. [TypeScript scanner](https://github.com/MrLesk/Groma.md/blob/main/docs/scanners/typescript/index.md) · [Scanner configuration](https://github.com/MrLesk/Groma.md/blob/main/docs/scanners/index.md)

The shared adapter uses the documented global fetch pattern with literal methods. The gateway uses a plain Request handler and has no framework route registrations. Matching endpoints may therefore require curation. Groma core selects architectural relationships from scanner evidence. Package folders, type usage and helper calls alone cannot establish deployments or business event delivery. Record each derived edge with its endpoints and mechanism. [Relationship inference](https://github.com/MrLesk/Groma.md/blob/main/docs/relationship-inference.md)

### Reproducing the isolated scan

The measured run used the following releases. Public npm metadata reviewed on 2026-11-30 listed `groma.md@0.8.0` (CLI shim plus optional platform binaries), `groma.md-windows-x64@0.8.0` and `@groma/scanner-typescript@0.2.6` (executable plugin entry `./src/index.js`). Those three manifests declared no install or postinstall scripts. The platform executable and plugin still run code. This metadata review does not audit their binary contents. Backlog and AI integrations are unnecessary. [Upstream installation](https://github.com/MrLesk/Groma.md#readme) · [Scanner setup](https://github.com/MrLesk/Groma.md/blob/main/docs/scanners/setup.md)

1. Export just this directory into an empty standalone checkout inside a disposable environment. For example, from the original repository run `git archive --format=zip -o "$TMPDIR/loom.zip" HEAD:experiments/loom-monorepo` in a shell with a writable TMPDIR. Extract it into an empty directory in the disposable environment and run `git init` there. Mount only the extracted experiment. Confirm `git rev-parse --show-toplevel` names the extracted directory. Keep the home directory, caches, package downloads and tool prefix disposable and separate from scanned sources.
2. After approving the exact packages for that platform, install the CLI into a separate empty tools directory with `npm install --prefix "$TOOLS" --ignore-scripts --no-audit --no-fund groma.md@0.8.0`. Set TOOLS to an absolute path and add its `node_modules/.bin` to PATH for this shell. This writes a tools manifest, lock, executable shim, platform package and npm cache. Inspect the resolved package inventory and exact plugin artifact before loading either.
3. In the extracted fixture run `groma init 'Loom' --directory groma`. Decline automatic scanner selection and optional integrations. Add only the reviewed release with `groma plugin add @groma/scanner-typescript@0.2.6` (confirm syntax with the pinned CLI's help). Setup can download modules and run an initial scan. It can create architecture Markdown, config and agent instructions. Keep generated project files in the extracted fixture. Permit downloads only during approved setup, then switch off network access for both measurements to prevent background updates.
4. Run `groma scanner check` and `groma scan` there. Save the CLI and scanner versions, config, selected paths, diagnostics, warnings, inferred relationships and filesystem diff. Treat readiness failures and unresolved imports as results. Compare with the table below before editing generated Markdown.

### Expected versus observed

On 2026-11-30, Groma 0.8.0 with TypeScript scanner 0.2.6 scanned an archive of commit `d871376` on Windows x64. The archive contained only the synthetic workspace and had its own Git root. The CLI and plugin were installed in a sibling temporary tools directory with npm lifecycle scripts disabled. Both measurements used the same local plugin under restricted network access. The application checkout was outside the scan root.

| Area | Expected conceptual architecture | Groma discovered | Manual curation required |
| --- | --- | --- | --- |
| Packages | 21 npm workspace members | All 21 entry files had distinct component records. Every title was `Index`. | Name components and describe their responsibilities. Package coverage was verified from file paths. |
| Dependencies | 23 declared edges, including one type-only edge | Zero persisted relationships. | Select meaningful collaborations from the source and document their mechanisms. |
| Runtime boundaries | Three clients and a cloud gateway | Zero C4 containers. All 21 components had the system as their direct parent. | Assign runtime ownership and describe HTTP exchanges. |
| Hierarchy | Five semantic depths | One system named Loom, supplied during initialization, with one level of components. | Represent Editor, Rendering and the cloud groups where meaningful. |
| Workflows | Open, save and upload | Zero ordered flows. | Author sequence, responses and save confirmation. |

**Configuration and output.** Noninteractive initialization also suggested JavaScript for the two verification files. Only TypeScript was enabled. The measured command was `groma plugin add ../tools/node_modules/@groma/scanner-typescript` after installing both pinned packages in that tools prefix. The plugin retained its default inclusion patterns for TS, TSX, tsconfigs, named manifests, HTML and framework config files, and its default exclusions for spec/test files, the root test directory, dependencies, builds and coverage. Work sources were empty. No Groma annotations were added. The baseline had no installed application dependencies.

`groma scanner check` found the plugin and reported project readiness as unchecked because the plugin supplies no readiness hook. The first `groma scan` reported `created 22, refreshed 0, matched 0`. Neither scan printed warnings or errors. Initialization and scanning wrote `AGENTS.md` and 27 files under `groma/`, including config, project/index Markdown, one system, 21 component files and two internal state files. Each component's Code reference pointed to its workspace entry. These generated files stayed in the disposable repository.

### Change detection

**Measured result.** Adding the dependency from Mobile to Text layout in the disposable copy increased the verified internal dependency count to 24. Type-checking and all three workflow tests passed. The second scan reported `created 0, refreshed 21, matched 0`. The authored sentence in Mobile survived. Compared with the baseline, the only content changes were that sentence and Groma's internal write revision. The generated Code reference still named `readDocument`; neither a new relationship nor a flow appeared. The second run had installed fixture dependencies, which the scanner configuration excludes. Live watch was not tested.

1. In the disposable fixture, save the first scan output and commit the baseline. Give the mobile component a distinctive authored description and commit it separately.
2. Add `@loom/text-layout` at version `0.0.0` to Mobile's dependencies. Import `layoutText` in its entry and add an exported `readLines(id: string)` that returns `layoutText(await readDocument(id))`. Leave the existing reader available.
3. Refresh the fixture lock with `npm install --ignore-scripts --no-audit --no-fund`, change the verification script's expected edge count to 24 and repeat typecheck and tests. Keep the same scanner version, source selection and configuration.
4. Run `groma scan` again. Compare both architecture snapshots, including newly linked files, changes to derived relationships, unchanged relationships, diagnostics and the authored description. Record an absent derived edge if the additional dependency produces none. A second manual scan measures reconciliation. Testing live synchronization requires a separate watch run.
