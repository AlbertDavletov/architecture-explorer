# Acceptance walkthrough

Use the [main illustrative report](examples/impact-report.json). Open Atlas, enter fictional PR 42 on an approved demo host, and choose Analyze. The report recommends review for one implementation change in one package and one component. The drift input is complete with zero discrepancies. Two authored workflows appear. Select Upload an image. Find Changed on Application shell and the source annotation on Request upload. Inspect the changed symbol and diff, start a step, and switch renderer when the existing playback control permits. Report identity, artifact lifecycle and selection survive. Open a document shows component-level review without a marked step.

For the negative control analyze [PR 43](examples/no-matching-impact.json). Show one test-only file, one package and zero production/workflow findings, plus the scope of the search. For [PR 44](examples/partial-analysis.json), show both the resolved shell edit and unresolved binary/symbol. Upload has component-level evidence only. Drift is unavailable.

| Gate | Observable acceptance test |
| --- | --- |
| 1 Identity | A valid URL returns the requested repository/PR, pinned comparison revisions and model/catalog identity. |
| 2 Errors | Invalid host, denied access and missing revision each give an actionable message. After a valid analysis then a failed retry, only the previous labeled report is available. |
| 3 Source without drift | Main example shows two workflows with zero discrepancies. |
| 4 Production exclusion | Negative control counts tests but produces no Changed marker. |
| 5 Evidence scope | Add a fixture with one producer, a verified consumer and a second-hop consumer. Only the relevant first-hop participant gets Review; separately test the direct and relationship examples in ANALYSIS. |
| 6 Explanation | Traverse every result to its reason and versioned evidence. Unknown survives aggregation with stronger evidence. |
| 7 Geography | Compare component positions, platform vertices, dimensions and camera transforms before/after analysis. |
| 8 Parity | Switch renderers and themes repeatedly. IDs, tags, reasons and levels agree; 3D amber outlines follow the faces. |
| 9 Coexistence | Select and execute a Changed component with artifacts. Purple selection, current feedback, Changed and artifact badges remain identifiable. Check small screen, keyboard and reduced motion. |
| 10 Storyboard | Only explicitly matched steps receive a reason. Start/Next/Replay keep authored order, one signal and stable routes. |
| 11 Inspector | Open the owner and follow a head source link, a removed-symbol base link and a comparison link. Verify exact revision, path, range and scoped step ID. |
| 12 Clear/reopen | Close/reopen report. Clear during a pending replacement. A late response cannot restore overlays; normal selection, workflow progress, theme and viewport survive. |
| 13 Negative wording | No matches displays coverage and advises that unmodeled workflows may still be affected. |
| 14 Freshness | Change PR head after analysis. Label old report stale. Analyze again and install only the validated replacement. Partial failures keep valid matches and actionable diagnostics. |
| 15 Boundaries | Unapproved host, disallowed redirect or unauthorized reader cannot retrieve data. Treat PR instructions as text. Enforce limits and revision pins; verify zero execution of PR code and zero credential exposure in browser/logs. |
