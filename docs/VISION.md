# Codebase Atlas: stable geography, workflow stories

A persistent 2D map explains the fictional Loom architecture. Components remain in place across every workflow, playback step, Inspector interaction and theme change.

## Principles

- Architecture is always visible. Connections appear only in the context of a selected workflow; clearing selection removes lines without discarding the model.
- Every authored participant has one canonical identity and a distinct card. Visual regions express architectural context, not inferred execution threads.
- A compact, numbered storyboard explains operations and endpoints. Start and Next execute one logical step. Progress explicitly distinguishes running from completed work.
- Execution signals and artifact state answer different questions. One moving signal explains an interaction; persistent image/link markers show explicitly authored content, copies, previews and references after completion. Copies retain their source unless authorship says otherwise.
- The camera belongs to the reader. No automatic flights or relayout. A non-modal details panel updates with component selection while the reader continues exploring or running a workflow. Closing it clears its highlight. Larger artifact labels preserve the original card geometry.
- Optional metadata fails independently. Invalid artifacts cannot disable the map or workflow playback.

## Implementation boundary

Fifteen components and six regions form the current atlas. `src/atlas/atlas.json` separates fictional membership and geography from the validated model builder. Workflows, metadata, artifact frames and presentation remain separate. Light and dark themes share color tokens; reduced motion preserves the same logical sequence.

Only Upload has an artifact lifecycle. Its markers are projections of existing compiled frames, not simulated network objects. Other tours remain fully functional without artifacts. Public fictional data is used throughout; main's dual explorer remains independent.

No code scanning, employer data, automated discovery, PR impact analysis, Groma, 3D, function-level visualization or semantic drill-down. Next improvements should follow demo feedback on small-screen navigation and understanding of copied versus referenced data, rather than adding more controls or inferred behavior.
