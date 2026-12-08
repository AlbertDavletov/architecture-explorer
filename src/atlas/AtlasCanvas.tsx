import { useState } from 'react'
import {
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  type NodeProps,
  type Node,
} from '@xyflow/react'
import { Icon } from '../ui/Icon'
import { SignalEdge } from '../graph/SignalEdge'
import { SignalLegend } from '../ui/SignalLegend'
import type { Component } from '../model/architecture'
import type { Size } from '../graph/layout'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import { atlasViewport, type Atlas } from './model'
import { atlasScene } from './scene'

function AtlasNode({
  data,
}: NodeProps<
  Node<{
    component: Component
    context: string
    emphasis: string
    selected: boolean
    arriving: boolean
    interactive: boolean
    inspect: (id: string, trigger: HTMLButtonElement) => void
  }>
>) {
  return (
    <>
      <Handle
        id="out"
        type="source"
        position={Position.Right}
        isConnectable={false}
      />
      <Handle
        id="in"
        type="target"
        position={Position.Left}
        isConnectable={false}
      />
      <button
        className={`atlas-node nopan nodrag ${data.component.color} ${data.emphasis}${data.selected ? ' selected' : ''}${data.arriving ? ' arriving' : ''}`}
        aria-label={data.component.name}
        aria-pressed={data.selected}
        aria-haspopup="dialog"
        disabled={!data.interactive}
        onClick={(e) => data.inspect(data.component.id, e.currentTarget)}
      >
        <span className="atlas-node-icon">
          <Icon name={data.component.icon} size={20} />
        </span>
        <span>
          <strong>{data.component.name}</strong>
          <small>{data.context}</small>
        </span>
      </button>
    </>
  )
}
function Region({ data }: NodeProps<Node<{ name: string; context: string }>>) {
  return (
    <div className="atlas-region">
      <strong>{data.name}</strong>
      <span>{data.context}</span>
    </div>
  )
}
const nodeTypes = { atlas: AtlasNode, region: Region },
  edgeTypes = { signal: SignalEdge }
export function AtlasCanvas({
  atlas,
  workflow,
  playback,
  size,
  selected,
  onInspect,
}: {
  atlas: Atlas
  workflow?: WorkflowGraph
  playback: WorkflowPlayback
  size: Size
  selected?: string
  onInspect: (id: string, trigger: HTMLButtonElement) => void
}) {
  const [home] = useState(() => atlasViewport(atlas, size))
  const scene = atlasScene(atlas, workflow, playback, selected, onInspect)
  return (
    <ReactFlowProvider>
      <ReactFlow
        nodes={scene.nodes}
        edges={scene.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={home}
        minZoom={0.3}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        panOnDrag={!playback.busy}
        zoomOnScroll={!playback.busy}
        zoomOnPinch={!playback.busy}
        zoomOnDoubleClick={false}
        onlyRenderVisibleElements={false}
        proOptions={{ hideAttribution: true }}
      />
      <div className="atlas-map-caption">
        Loom · {atlas.graph.nodes.length} components{' '}
        <span>Pan & zoom · Select to inspect</span>
      </div>
      <SignalLegend />
    </ReactFlowProvider>
  )
}
