# PR Impact Analysis implementation handoff

Use this specification to answer a reviewer's question before merge: **Which authored workflows merit review for this PR, and what evidence connects them to the change?** The result is a revision-bound report that both existing Atlas renderers can display.

## Required reading order

1. [Vision](VISION.md) introduces the fictional Loom upload change that runs through the handoff.
2. [Requirements](REQUIREMENTS.md) sets mandatory principles P1–P10 and the read-only service boundary.
3. [Analysis](ANALYSIS.md) defines the comparison, classification thresholds, matching rules and limits on propagation.
4. [Data contract](DATA-CONTRACT.md) defines the versioned analyzer output, identifiers, evidence and count invariants. Read its three examples below before writing an adapter.
5. [UX design](UX-DESIGN.md) specifies request states, report interactions, visual precedence, storyboard and Inspector behavior.
6. [Roadmap](ROADMAP.md) assigns work and exit gates to each phase. Begin future implementation with the trusted change inventory in v2.1, validate workflow matches in v2.2, then bind that report to Atlas in v2.3.
7. [Acceptance walkthrough](ACCEPTANCE.md) defines the release checks and positive, negative and partial-result demonstrations.

The principles, analysis rules, wire invariants, interaction behavior and acceptance gates are mandatory for the corresponding phases. The integration team chooses its approved Git, symbol, graph and drift adapters, authorization and storage services, and operating budgets. v2.4 PR review integration is optional. Deeper dependency traversal, automated tour discovery, before/after visualization and the other research topics listed in the roadmap are outside the PoC.

## Example reports

| Input | Expected review |
| --- | --- |
| [PR 42 · Implementation change](examples/impact-report.json) | Request upload has a source match. Open a document has component-level evidence. The drift detector returned zero discrepancies. |
| [PR 43 · Test-only change](examples/no-matching-impact.json) | Count the test file and package. Explain the absence of modeled workflow matches. |
| [PR 44 · Partial evidence](examples/partial-analysis.json) | Retain supported package findings. Expose the unbound file, unresolved anchor and missing drift snapshot. |

Component, workflow and step IDs refer to the public Loom model. PRs, revisions, package bindings, source anchors and documentation references are fictional examples for implementers.

## Visual references

The [existing Atlas screenshots](../reference-screenshots/README.md) establish the v1.6.3 geography, materials, controls and themes. The static studies below add the proposed impact layer. The report and overview embed public baseline images to preserve the surrounding UI.

| Study | Design decision illustrated |
| --- | --- |
| [01 · PR entry](mockups/01-pr-input.svg) | Locate Analyze alongside the existing header controls. |
| [02 · Analysis report](mockups/02-analysis-report.svg) · [PNG](mockups/02-analysis-report.png) | Review counts, evidence scope and limitations before choosing a workflow. |
| [03 · 2D component states](mockups/03-component-states-2d.svg) | Compare ordinary, changed and selected cards. |
| [04 · 3D component states](mockups/04-component-states-3d.svg) | Compare face outlines and combine change, selection, execution and artifacts. |
| [05 · Impact overview](mockups/05-impact-overview.svg) · [PNG](mockups/05-impact-overview.png) | See the changed shell, its Original artifact and the affected upload step together. |
| [06 · Workflow storyboard](mockups/06-affected-workflow.svg) | Compare a step annotation with a workflow-wide component review. |
| [07 · Component Inspector](mockups/07-component-inspector.svg) | Trace a finding to its file, symbol, diff and supporting document. |
