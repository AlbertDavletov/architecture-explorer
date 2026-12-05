import { useMemo, useState } from 'react'
import { ReactFlow, ReactFlowProvider } from '@xyflow/react'
import { SignalEdge, type MapEdge } from '../graph/SignalEdge'
import type { Size } from '../graph/layout'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import { getComponentDetails } from '../inspector/details'
import { SignalLegend } from '../ui/SignalLegend'
import { WorkflowNode, type ParticipantNode } from './WorkflowNode'
import { layoutWorkflow, workflowViewport } from './layout'
import { workflowScene } from './scene'
import type { WorkflowGraph } from './projection'

const nodeTypes = { participant: WorkflowNode },
  edgeTypes = { signal: SignalEdge }
export function WorkflowCanvas({
  graph,
  playback,
  active,
  size,
  onInspect,
}: {
  graph: WorkflowGraph
  playback: WorkflowPlayback
  active: boolean
  size: Size
  onInspect: (id: string, trigger: HTMLButtonElement) => void
}) {
  // Chosen once per workflow selection; resizing and playback never rearrange nodes.
  const [compact] = useState(size.width < 660)
  const layout = useMemo(() => layoutWorkflow(graph, compact), [graph, compact])
  const [home] = useState(() => workflowViewport(layout.bounds, size))
  const [selected, select] = useState<string>()
  const scene = workflowScene(
    graph,
    layout,
    playback,
    active,
    selected,
    select,
    getComponentDetails,
    onInspect,
  )
  return (
    <ReactFlowProvider>
      <ReactFlow<ParticipantNode, MapEdge>
        nodes={scene.nodes}
        edges={scene.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={home}
        minZoom={0.25}
        maxZoom={1.8}
        onPaneClick={() => select(undefined)}
        panOnDrag={!playback.busy}
        zoomOnScroll={!playback.busy}
        zoomOnPinch={!playback.busy}
        zoomOnDoubleClick={false}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        onlyRenderVisibleElements={false}
        preventScrolling
        proOptions={{ hideAttribution: true }}
      />
      <span className="participant-count">
        {graph.nodes.length} participants · Pan and zoom
      </span>
      <SignalLegend />
    </ReactFlowProvider>
  )
}
