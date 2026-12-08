import type { Node } from '@xyflow/react'
import type { Atlas } from './model'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import { workflowScene } from '../workflow-explorer/scene'

export function atlasScene(
  atlas: Atlas,
  workflow: WorkflowGraph | undefined,
  playback: WorkflowPlayback,
  selected: string | undefined,
  inspect: (id: string, trigger: HTMLButtonElement) => void,
) {
  const scene = workflowScene(
    { ...atlas.graph, steps: workflow?.steps ?? [] },
    atlas.layout,
    playback,
    true,
    selected,
    () => {},
    () => undefined,
    () => {},
  )
  const participants = new Set(workflow?.nodes.map((n) => n.id)),
    relationships = new Set(workflow?.edges.map((e) => e.id))
  return {
    nodes: [
      ...atlas.groups.map(
        (g) =>
          ({
            id: `region:${g.id}`,
            type: 'region',
            position: { x: g.x, y: g.y },
            width: g.width,
            height: g.height,
            zIndex: -2,
            selectable: false,
            data: { name: g.name, context: g.context },
          }) as Node,
      ),
      ...scene.nodes.map((n) => ({
        ...n,
        type: 'atlas',
        data: {
          ...n.data,
          group: atlas.membership.get(n.id),
          inspect,
          emphasis:
            workflow && !participants.has(n.id) ? 'dimmed' : n.data.emphasis,
        },
      })),
    ],
    edges: scene.edges.map((e) => ({
      ...e,
      data: {
        ...e.data!,
        emphasis:
          workflow && !relationships.has(e.id)
            ? ('dimmed' as const)
            : e.data!.emphasis,
      },
    })),
  }
}
