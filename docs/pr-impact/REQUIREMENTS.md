# Mandatory product and operating requirements

| Principle | Required behavior |
| --- | --- |
| P1 Evidence over assumptions | Every finding cites a traceable observation and explains its relevance. Unsupported runtime behavior must never enter the map. |
| P2 Potential impact | Say “Potentially affected workflow”, “Review recommended” or “No matching evidence found”. Explain the coverage behind a negative result. Never certify a merge. |
| P3 Code and drift | Evaluate source changes even with zero structural drift. Distinguish unavailable drift data from a detector that ran and found zero discrepancies. |
| P4 Explainable classification | Keep change type, review significance and provenance separate. Omit confidence percentages and line-count severity. |
| P5 Existing visual language | Use the Atlas header, storyboard, Inspector, district palettes, Technical Glass materials and interaction colors. |
| P6 Stable geography | Preserve positions, footprints, platform axes, camera controls and selected route identity. |
| P7 Shared state | A single validated report feeds both renderers, the report dialog, storyboard and Inspector. |
| P8 Normal exploration | Dismiss to explore with annotations. Clear to remove them while retaining selection, workflow progress, cameras and theme. |
| P9 Human ownership | Version, author and review workflows, step anchors and package bindings. An analyzer may flag missing evidence for an author. |
| P10 Security and reproducibility | Restrict reads to authorized repositories, pin every finding to immutable inputs and expose missing coverage. |

## Service boundary

Accept HTTPS PR URLs on configured host/repository allowlists. Parse an exact provider PR path with a valid numeric identifier. Reject credentials, alternate ports, arbitrary file or network paths and redirects outside policy. Resolve the repository and enforce caller authorization again at retrieval and report access. Keep credentials, provider requests and raw diff processing in the trusted local/internal service. Return only authorized, minimal evidence excerpts and validated HTTPS source links to the browser.

Read blobs and metadata only. Never execute a PR's code, hooks, builds, tools or instructions. Treat documentation, filenames, diff text and PR descriptions as untrusted text, including instructions embedded in Markdown. Escape displayed values. Bound files, bytes, graph depth, runtime and concurrent requests by service policy. Record applied limits and skipped inputs. Keep private inputs, logs, cached reports and enrichment requests within approved systems and access controls. Recheck permission on reopen. Do not reveal private PR existence through authorization errors.

Pin repository, merge base, head, model, catalog, bindings, analyzer rules and enrichment snapshots. Invalidate freshness on observed head change. Bound cache retention by deployment policy. Access denial or invalid revision identity fails the request. Bounded or missing evidence after identity is verified yields a partial report with explicit diagnostics.
