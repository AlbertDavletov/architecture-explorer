# Codebase Atlas: stable geography, workflow stories

A persistent atlas explains the fictional Loom architecture through two renderers: the default React Flow 2D map and a fixed isometric SVG view. Components remain in place across every workflow, playback step, Inspector interaction and theme change.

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

One atlas, two renderers, one workflow state. Both consume the same canonical IDs, groups, authored positions, selected workflow, completed progress, artifacts, Inspector and theme. Cameras are local and independently retained. The inactive canvas is invisible and inert, without live signals; a busy step temporarily disables switching. Neither renderer moves the camera automatically.

The alternative view uses small SVG projection functions rather than a new 3D runtime. The buildings themselves are interactive components, with equal height, distinct roof/side materials and keyboard selection. Compact screen-facing names replace cards. District platforms provide architectural context with subtle color and aligned grids. Height does not represent size, complexity, traffic, importance or execution time. Content/reference tabs remain projections of completed artifact frames. Existing routes adapt to a foreground plane with explicit roof anchors and annotation clearance; the signal component and completion contract remain shared. [The renderer decision](RENDERERS.md) and [visual redesign](ISOMETRIC-V1.5.md) record the alternatives and tradeoffs.

Fixed isometry is not a fully interactive 3D scene. It supports pan, zoom, selection and explicit Overview, without orbit, depth-buffered occlusion or metrics. Paths can cross one another; label clearance is tuned for the current authored scene, and small screens require manual exploration. The non-modal Inspector remains independently scrollable and can cover content on narrow screens.

No code scanning, employer data, automated discovery, PR impact analysis, Groma, function-level visualization, metric-driven heights or semantic drill-down. Next improvements should follow demo feedback on small-screen navigation and understanding of copied versus referenced data, rather than adding more controls or inferred behavior.
