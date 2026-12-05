import { Position } from '@xyflow/react'
import type { MapEdge } from '../graph/SignalEdge'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import type { Emphasis } from '../workflows/overlay'
import type { ComponentDetails } from '../inspector/model'
import type { WorkflowGraph } from './projection'
import type { WorkflowLayout } from './layout'
import type { ParticipantNode } from './WorkflowNode'

export function workflowScene(
  graph: WorkflowGraph,
  layout: WorkflowLayout,
  playback: WorkflowPlayback,
  active: boolean,
  selected: string | undefined,
  select: (id: string) => void,
  details: (id: string) => ComponentDetails | undefined,
  inspect: (id: string, trigger: HTMLButtonElement) => void,
) {
  const current =
    playback.status === 'focusing' || playback.status === 'animating'
      ? graph.steps[playback.index]
      : undefined
  const completed = graph.steps.slice(0, playback.completedCount)
  const doneNodes = new Set(completed.flatMap((s) => [s.from, s.to]))
  const doneEdges = new Set(completed.map((s) => s.edgeId))
  const nodes: ParticipantNode[] = graph.nodes.map((node) => {
    const box = layout.places.get(node.id)!.box
    return {
      id: node.id,
      type: 'participant',
      position: { x: box.x, y: box.y },
      width: box.width,
      height: box.height,
      handles: [
        {
          id: 'out',
          type: 'source',
          position: Position.Right,
          x: box.width,
          y: box.height / 2,
          width: 0,
          height: 0,
        },
        {
          id: 'in',
          type: 'target',
          position: Position.Left,
          x: 0,
          y: box.height / 2,
          width: 0,
          height: 0,
        },
      ],
      zIndex: 3,
      data: {
        ...node,
        selected: selected === node.id,
        interactive: active && !playback.busy,
        select,
        emphasis:
          current && [current.from, current.to].includes(node.id)
            ? 'current'
            : doneNodes.has(node.id)
              ? 'done'
              : 'related',
        arriving: active && playback.arrival?.component === node.id,
        inspect: details(node.id)
          ? (trigger) => inspect(node.id, trigger)
          : undefined,
      },
    }
  })
  const edges: MapEdge[] = layout.edges.map((edge) => {
    const isCurrent = current?.edgeId === edge.id
    return {
      id: edge.id,
      type: 'signal',
      source: edge.source,
      target: edge.target,
      sourceHandle: 'out',
      targetHandle: 'in',
      ariaLabel: `${edge.kind} from ${edge.from} to ${edge.to}`,
      data: {
        kind: edge.kind,
        backwards: edge.backwards,
        lane: 0,
        vertical: false,
        scale: 1,
        exposure: 'steady',
        route: edge.route,
        origin: edge.origin,
        emphasis: (isCurrent
          ? 'current'
          : doneEdges.has(edge.id)
            ? 'done'
            : 'related') as Emphasis,
        signal:
          active && isCurrent && playback.status === 'animating'
            ? {
                token: playback.token,
                reduced: playback.reduced,
                measure: playback.measure,
                finish: playback.finish,
              }
            : undefined,
      },
    }
  })
  return { nodes, edges }
}
