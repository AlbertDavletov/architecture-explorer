# From diff to review candidates

| Stage | Input → output and decision |
| --- | --- |
| 1. Identify | Parse submitted URL into an approved provider, repository and PR identifier. |
| 2. Retrieve | Trusted reader obtains title, canonical link, target/base and head. Resolve the merge base and use its tree versus head for the diff. Reject a mismatched or moving snapshot. |
| 3. Inventory | Normalize repository-relative paths case-sensitively. Preserve old/new paths for renames and old/new hunk ranges. Resolve each side to the most specific reviewed package path binding at that revision. Ambiguous ownership emits an unresolved diagnostic. |
| 4. Classify | Classify individual changed regions using diff, source parser and file role. Aggregate all supported types per logical file. |
| 5. Integrate drift | Ask the existing detector for revision/model-bound discrepancies, endpoints, edge kind, direction, evidence and whether introduced by this change. Pre-existing drift is context only. Missing detector or incompatible snapshot is a coverage limitation. Reuse detector output for structural facts. |
| 6. Enrich | Optional graph adapter supplies revisioned ownership, symbol, handler and dependency facts with provenance. Accept a fact only for its declared scope. |
| 7. Read context | Retrieve bounded package README, AGENTS and DESIGN sections at known revisions. README explains responsibility, AGENTS engineering constraints, DESIGN contracts and critical behavior. Cite path, heading/range, revision and freshness. Missing, stale or conflicting context is a limitation. Corroborate every behavioral assertion with source or reviewed bindings. |
| 8. Match | Join eligible production changes to authored component membership, step anchors, handlers and interactions. Apply the rules below. |
| 9. Assemble | Emit the versioned contract with observations, matches, summary, coverage and diagnostics. Validate cross-references before publication. |
| 10. Display | Deliver one report for the pinned PR. Atlas indexes findings by canonical IDs, applies annotations and opens the report. |

The required adapter inputs are PR identity/URL, repository, exact revisions, diff inventory and ranges, package-to-component bindings and the authored workflow catalog/anchors. Drift, dependency/ownership enrichment and documentation may be unavailable. Each adapter returns data plus revision, scope and completeness. Provider choices are local deployment decisions.

## Classify each changed region

| Type | Evidence threshold | Default review treatment |
| --- | --- | --- |
| formatting-comment | Parser confirms executable structure and significant directives unchanged | Low |
| documentation | Documentation-only file/region with no runtime loading | Low, statistics only |
| test-only | Reviewed test role, outside shipped runtime | Low, statistics only |
| supporting | Confirmed development tooling or support material | Low for development-only edits. Reclassify a production build/runtime condition as configuration |
| implementation | Executable logic or data processing changed within an existing responsibility | Medium |
| contract | Source-supported public API, serialized shape or required invariant changed | High |
| dependency | Changed manifest, import or wiring supported by precise diff | Medium for attributable production edits, High for a supported material architectural relationship change |
| registration | Production handler binding added, removed or replaced | High with registration evidence |
| configuration | Changed execution condition or routing flag governing production behavior | High when behavior gate is identified |
| unknown | Binary, unsupported syntax, ambiguous role, incomplete diff or unresolved significance | Unknown, preserve diagnostic |

File counts include every logical changed file once, even if excluded from workflow matching. For mixed changes retain all types. Only eligible production evidence feeds workflow matching. Confirmed cosmetic production edits may carry Low component review; ambiguous files never silently become cosmetic. A one-line handler replacement can merit High while a large reformat merits Low. Levels describe review significance. Keep unresolved evidence alongside the highest supported level.

## Authored matches

A step anchor records repository, workflow ID, step ID, owning component, relative path and qualified symbol or registered handler identity. Version it with the catalog. Resolve symbols to ranges for base and head separately. Intersect deletions with base ranges and additions with head ranges (one-based inclusive). Record the intersection and side. Pure rename with identical content is a path identity change, not evidence of edited logic. For moves use verified rename/symbol mapping or retain an unresolved anchor. An edit elsewhere in the same file does not match its function. A broad file anchor requires an explicit file-scope declaration; disclose file scope and avoid attributing changes to individual functions.

| Match | Rule and illustrative example | Display scope |
| --- | --- | --- |
| direct | Changed executable lines inside proposed `Upload.prepareRequest` anchor for `upload-image/request` in `shell` | Name the step, resolved symbol, side and range |
| relationship | Detector/source shows production binding for the exact authored `gateway → uploads` data interaction changed. A generic package import alone is insufficient | Annotate `upload-image/transfer` with edge direction/kind or matched handler ID |
| component | A changed production package binds to `shell`, a participant in `open-document`. No source intersection for this tour | Workflow-wide banner, no attributed step |
| indirect | A production package consumed by `processing` changes a decoder contract. Evidence identifies the changed export and its direct use by the preview participant | Review on participant and workflow; step only with separate exact evidence |
| no match | Only a test harness changed or a mapped production component participates in no modeled tour | Show coverage and “No matching evidence found” |

Limit indirect traversal to one verified producer→consumer dependency, requiring usage relevant to the authored tour. Infer relevance explicitly and cite both the changed contract and consumer evidence. Drift alone can identify a relationship candidate if its baseline comparison, PR attribution and authored interaction match. Unattributed drift has a Drift marker and Inspector context only.

Deduplicate by canonical IDs; deduplicate evidence by kind, repository, revision, locator/range and observed fact. Preserve distinct reasons. Aggregate matches by workflow, then step if present. A component may contribute to multiple tours; a tour may have several affected steps. Keep the most specific evidence visible first, followed by other reasons including component-level context. Summary priorities use High > Medium > Low, or Unknown when no supported level exists. Track unresolved records independently even when a known level wins. Sort workflows by priority then stable ID; keep storyboard steps in authored order.
