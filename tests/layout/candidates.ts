import type { Place } from '../../src/graph/layout'
import type { WorkflowGraph } from '../../src/workflow-explorer/projection'
export { flowPlaces } from '../../src/workflow-explorer/placement'
export { routedLayout } from '../../src/workflow-explorer/layout'
const width = 224,
  height = 112,
  dx = width + 72,
  dy = height + 72

export function subsystemPlaces(graph: WorkflowGraph) {
  const groups = new Map<string, string[]>()
  for (const n of graph.nodes) {
    const group = n.context.split(' / ').slice(0, 2).join(' / ')
    groups.set(group, [...(groups.get(group) ?? []), n.id])
  }
  const places = new Map<string, Place>()
  ;[...groups.values()].forEach((ids, column) =>
    ids.forEach((id, row) => {
      const box = { x: column * dx, y: row * dy, width, height }
      places.set(id, { box, inside: box, scale: 1, childScale: 1 })
    }),
  )
  return places
}
