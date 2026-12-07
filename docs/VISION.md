# Architecture Explorer

## Product Vision & Design Principles

**A living, zoomable map of software architecture — with a flat view of how operations work.**

### Mission

Make complex software systems easy to understand, explore, and explain. People should be able to discover both what a system is made of and what happens during an operation without advanced training.

**Our philosophy: The more complex the system, the simpler it should be to explore.**

The current Loom example is a fictional collaborative document editor. Clients use application and asset services, which own document/file storage. The web editor separates interface, authoring, state, rendering, and history; collaboration groups live sessions and notifications. Upload, open, and save are authored illustrative scenarios. Inspector metadata is fictional. No private architecture or production telemetry is included.

## Two Modes, One Product

**Architecture Explorer — Explore the system.** Navigate architectural levels through Semantic Zoom, preserving parent outlines, spatial context, breadcrumbs, and saved views. Connections are static.

**Workflow Explorer — Understand an operation.** Choose a scenario and see every explicitly referenced participant alongside the complete ordered step list. Start and Next explain one interaction at a time on a stationary flat canvas.

Both perspectives share one architecture model, workflow catalog, visual language, and Component Inspector. They have independent camera state; switching perspectives does not replace the user's architectural context.

## Dual Explorer Principles

### P1 — Two Modes, One Product

Use two complementary views inside the same application. Do not create independent applications or duplicate architecture data.

### P2 — Architecture Preserves Semantic Zoom

Show one architectural level at a time. Zoom reveals internal structure rather than merely scaling identical cards. Preserve selection, breadcrumbs, spatial continuity, zoom boundaries, and history.

### P3 — Every Workflow Participant Is Rendered

Every component explicitly referenced as a step's source or destination appears in the selected workflow graph. No automatic aggregation, hidden participants, or selective expansion. All rendered participants fitting in the current viewport is a separate, best-effort goal.

### P4 — One Component, One Node

Repeated appearances share one visual card. Repeated directed endpoint/type relationships share one visual edge, while each authored step remains independently represented in the ordered sequence.

### P5 — Flat Workflow Layout

Components from any architectural depth coexist in one coordinate system. An explicitly referenced parent is a normal participant, not an instruction to expand. Lightweight ancestry labels supply context without extra executable nodes, grouping edges, or aggregation.

### P6 — Stable Workflow Layout

Start, Next, Replay, and completion never reposition nodes or recenter the camera. Playback has no automatic hierarchy navigation. Initial framing belongs to workflow selection; manual pan and zoom remain available between steps.

Use authored connections to place workflow participants close together, with a clear initial left-to-right interaction. Architectural ownership stays visible in ancestry labels. Prefer measured improvements in crossings, route length, and framing over decorative grouping; preserve every participant even when the viewport requires panning. The v1.1 comparison and routing limitations are documented in [Workflow layout](WORKFLOW_LAYOUT.md).

### P7 — Full Ordered Step Visibility

Keep the entire read-only sequence accessible, including step numbers, names, endpoints, and current/completed/upcoming states. A compact scrollable list on mobile must leave a useful canvas. Do not introduce step jumping or a timeline scrubber.

### P8 — User-Paced Execution

One Start/Next action corresponds to one step: focus, signal, arrival feedback, then wait. No autoplay, automatic progression, or looping. Replay is explicit. Switching modes cancels a partial visual action; returning requires explicit input to repeat that same logical step, never silently complete it.

### P9 — Truthful Relationships

Draw only explicitly authored workflow interactions validated against the allowed directed relationships. Do not infer runtime dependencies from imports or ancestry, invent intermediary components, or fabricate missing graph data. Invalid references produce an explicit error. Illustrative logical interactions are not packet traces or telemetry.

### P10 — Details on Demand

Only explicitly configured leaves have Inspector. The info action is visible before selection, opens directly, and preserves workflow progress, camera, and selection. Parents and unconfigured leaves have no Inspector; never generate placeholder ownership, links, flags, or metrics.

### P11 — The Author Owns Complexity

The architect selects meaningful participants. Architecture Mode manages complexity with hierarchical abstraction; Workflow Mode preserves all authored endpoints. Do not silently remove or aggregate participants to make a workflow look simpler.

### P12 — Minimal UI

Keep the canvas primary, with a compact mode switch, workflow selector, and step list. Avoid dashboards, minimaps, new navigation modes, speed sliders, and large configuration panels. Simplicity and truthful visualization take priority over supporting every topology.

## Shared Design Commitments

**Simplicity and progressive disclosure.** Each architecture level should be understandable without specialized knowledge. Aggregate relationships only in Architecture Mode. Technical details belong in Inspector, not protocol labels such as GET, POST, or AUTH on graph edges. Progressive disclosure hides details, not the existence of available information.

**Spatial continuity and intuitive navigation.** Entering an architectural component should feel like moving inside it. Outward zoom restores its parent context, and breadcrumbs reach ancestors. The workflow camera remains separate. Ordinary workflow pan/zoom changes the viewport, never the participants or logical step.

**Restrained, meaningful signals.** Blue means request, green data/file transfer, and orange event/notification. Architecture is static; a workflow animates exactly one current interaction. Signals use adaptive durations of roughly 650-1800 ms with subtle arrival feedback. Respect reduced motion with immediate architecture navigation and a stationary workflow signal. Do not confuse illustrative playback with verified runtime activity.

**Show cause and effect honestly.** The list explains the authored execution order. v1.0 executes sequences only; it does not simulate branches or parallel scheduling. Backward connections and repeated interactions do not authorize invented ordering or concurrent execution.

**Separate models and responsibilities.** Structural components/relationships, authored workflow steps, graph projection/layout, camera/navigation, playback, and optional metadata remain distinct. Do not add a global framework to connect them. Both views use the same public data and Inspector.

**Context and lifecycle safety.** Each mode retains its own viewport and selection. Hidden views are inert. No playback continues after a mode switch; late callbacks cannot complete another step. Inspector is a floating desktop dialog or mobile bottom sheet outside the canvas, with optional sections, keyboard focus management, and no graph reframe. Close it to resume interaction. Busy workflow phases temporarily hide Inspector actions.

**Public demo safety.** Loom ownership, metrics, flags, and behavior are fictional. Use actual public destinations clearly labeled for their purpose, or omit links. Never include employer-specific architecture, employee identities, internal URLs, secrets, proprietary packages, or actual service measurements.

**Scale for comprehension.** Architecture may grow through deeper meaningful levels. A selected workflow is an author-curated operation, not a full-system flat graph. Keep every participant and allow pan/zoom rather than silently hiding complexity. Large systems are not yet benchmarked.

**Traffic awareness remains future work.** If introduced later, it belongs to Architecture Mode with defined metrics and measurement windows, consistent colors, and minimal clutter. It is not a third mode or part of the current PoC.

## Product Experience

A user should be able to understand the overview, explore several architecture levels, switch to a workflow and see its whole participant set, advance the operation at their own pace, inspect optional technical details, and return to their saved architecture context.

## Guiding Rule for New Features

Every proposal should make the system easier to understand without making the main canvas more complicated. Features that add visual complexity without improving comprehension do not belong in the default experience.

**One product. Two perspectives. No hidden participants.**
