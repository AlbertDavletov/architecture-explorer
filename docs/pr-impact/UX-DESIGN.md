# Applying an impact report to Atlas

Use the [1440×900 baseline captures](../reference-screenshots/README.md). Keep the 64 px header, 304 px storyboard, existing Inspector dock/overlay breakpoints, typography, controls and compact canvas legend. The PR input occupies available header space between product identity and the renderer/theme controls. Narrow screens may wrap the analysis controls to a second header row. Keep every action reachable by keyboard.

## Request and report lifecycle

| State | User-facing behavior |
| --- | --- |
| Idle | Labeled PR URL input, example placeholder and Analyze. Validate host/repo/PR shape on submission; show an inline error associated with the input and retain the text. |
| Analyzing | Show “Analyzing…” with a polite status announcement. Keep exploration usable. Give each submission a request ID. An older response cannot replace a newer submission or a cleared result. |
| Completed | Install a valid report atomically, open its dialog, show Report and Clear analysis in the header. Closing the dialog keeps annotations. |
| Partial | Same flow as completed with “Partial result”, observed counts and a visible limitations list. Keep supported evidence navigable. |
| Failed | Explain invalid input, unavailable/unauthorized PR, missing revision data or analyzer failure. Offer correction or retry. Keep any prior valid report explicitly labeled with its own PR and revision. |
| Stale | If the observed head changes, label the retained snapshot with analyzed and current revisions; offer Analyze again. Checking freshness can itself be unavailable. Suppress overlay on incompatible model/catalog. |

Clear analysis invalidates pending requests and removes report, stale indicator, storyboard notes, Inspector change sections and impact marks. Keep the existing workflow, playback position, normal Inspector selection, theme and both cameras. Repeat analysis uses the same replacement rules across PRs. New reports do not move the camera or start playback.

## Report dialog

Open a centered, scrollable dialog named “PR impact analysis”. Move focus to the heading, trap focus, close with Escape or Close, restore focus to Report (or Analyze). Show linked PR title/number, repository, short base/head with full revisions available, timestamp/status and “Review recommended” or “No matching evidence found”. Include files, packages, directly changed components and potentially affected workflow counts. Label the four review-level bins **Changed files by review level**. Follow with structural drift status, workflow results, evidence/reasons and limitations, including unmapped inputs. Distinguish zero drift after a scan from unavailable drift.

Activating a result closes the dialog, selects the existing workflow through its normal selection behavior, and focuses its storyboard heading. Preserve renderer/theme/cameras; selecting the already-active tour preserves progress. Selecting a different tour uses the existing cancel/reset behavior for that tour. Show evidence for matched steps and a separate workflow-level note for broader matches. The report can be reopened. Never auto-start a tour.

## State composition

| State | Existing signal or additional annotation |
| --- | --- |
| Normal / participant | District hue, Technical Glass faces in 3D, regular card materials in 2D. Retain existing participant contrast. |
| Current / arrived / completed | Existing cyan edge/cornice, arrival flash and quiet completion treatment. Arrow and traveler use their existing route and signal colors. |
| Selected / keyboard focus | Existing purple full-building/card edge, dashed focus treatment and ordinary non-modal Inspector. |
| Changed | Amber solid edge on the 2D card or actual roof and two visible faces, plus a compact **Changed** text badge below the name. Keep face fills. |
| Drift | Small dashed amber **Drift** badge for structural discrepancy, with details and attribution in Inspector. |
| Review | Small neutral outlined **Review** badge for an indirectly affected participant. Explain the dependency. |
| Artifacts | Existing content/reference chips, same forms, order and owner. Never use the image or link icon as an impact symbol. |

Outline precedence is selection/focus, then current execution, then Changed, then ordinary emphasis. Execution keeps the cornice in 3D and the existing execution/arrival accent in 2D. If the 2D edge is selected, preserve an inset current accent. Keep the Changed text badge through execution, completion and selection. Review significance stays in report/Inspector. Place impact badges in their own compact row directly beneath the nameplate, with artifacts immediately underneath when both exist; otherwise retain their usual position. Multiple impact badges share the row in Changed/Drift/Review order. In 2D reserve a compact internal row, retaining the existing card footprint. Tooltips and accessible names expose full state text. Reuse the existing foreground/card click target.

Determine a stable annotation envelope from report tags and the maximum artifact frame for each owner before playback. Validate available space against adjacent labels, buildings, route samples and Inspector framing. Where multiple badges do not fit, keep Changed first and use a compact “+1” for additional tags with accessible expansion in Inspector. Never hide actual artifact ownership. Route computation may account for the envelope when installing/clearing a report; step changes and transitions between current/selected states must not reroute, relayout or refit the scene.

## Storyboard and Inspector

Retain numbered rows, current-step feedback, status and Start/Next/Replay. Add a secondary line on specifically matched rows (“Source function changed”, “Handler registration changed” or “Relationship changed”). A workflow-wide “Component-level review · Application shell” belongs above the list. Other steps retain their normal appearance. Introduce review annotations through text as well as color.

Append **Code changes** to the existing component Inspector. Show the supported level and reason first, then file/symbol, change type, diff and pinned source links. Group additional rows for relevant steps, actual drift, dependency evidence, supporting README/AGENTS/DESIGN references and unresolved evidence. Omit empty groups. Include side/revision with each range and freshness for documents. Review-only components link back to the changed producer. Preserve selection, dismissal, non-modal navigation and current artifact details. The mockups illustrate one PR; comparison specimens also illustrate coexistence states independently of that PR.
