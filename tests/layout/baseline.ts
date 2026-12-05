// Frozen v1.0 geometry from main 07a01f9; comparison evidence only.
import type { Rect } from '@xyflow/react'
import type { Place, Size } from '../../src/graph/layout'
import { route } from '../../src/graph/routing'
import type { WorkflowGraph } from '../../src/workflow-explorer/projection'

export const WORKFLOW_CARD = { width: 224, height: 112 }

// First appearance orders unique participants. Alternating rows keep successive
// interactions close. Coordinates and corridors depend on the graph, never on a step.
export function layoutWorkflow(graph: WorkflowGraph, compact: boolean) {
  const columns = Math.min(compact ? 2 : 3, Math.max(1, graph.nodes.length))
  const places = new Map<string, Place>()
  graph.nodes.forEach((node, i) => {
    const row = Math.floor(i / columns)
    const column = row % 2 ? columns - 1 - (i % columns) : i % columns
    const box = {
      x: column * (WORKFLOW_CARD.width + 72),
      y: row * (WORKFLOW_CARD.height + 72),
      ...WORKFLOW_CARD,
    }
    places.set(node.id, { box, inside: box, scale: 1, childScale: 1 })
  })
  const ordered = graph.edges.map((e) => e.id).sort()
  const edges = graph.edges.map((edge) => {
    const from = places.get(edge.from)!,
      to = places.get(edge.to)!
    const backwards =
      from.box.y > to.box.y ||
      (from.box.y === to.box.y && from.box.x > to.box.x)
    const source = backwards ? to : from,
      target = backwards ? from : to
    const channel =
      ordered.length > 1
        ? -10 + (20 * ordered.indexOf(edge.id)) / (ordered.length - 1)
        : 0
    return {
      ...edge,
      backwards,
      source: backwards ? edge.to : edge.from,
      target: backwards ? edge.from : edge.to,
      origin: source.box,
      route: route(source, target, false, 0, channel)!,
    }
  })
  const points = [...places.values()].flatMap((p) => [
    [p.box.x, p.box.y],
    [p.box.x + p.box.width, p.box.y + p.box.height],
  ])
  for (const edge of edges)
    for (const [x, y] of edge.route)
      points.push([edge.origin.x + x, edge.origin.y + y])
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const y = Math.min(0, ...ys)
  // Balance routing gutters around the cards. At the readable zoom floor,
  // prefer centered participants rather than shifting them for one return edge.
  const cardRight = Math.max(
    0,
    ...[...places.values()].map((p) => p.box.x + p.box.width),
  )
  const gutter = Math.max(
    0,
    -Math.min(0, ...xs),
    Math.max(0, ...xs) - cardRight,
  )
  const bounds: Rect = {
    x: -gutter,
    y,
    width: cardRight + gutter * 2,
    height: Math.max(0, ...ys) - y,
  }
  return { places, edges, bounds }
}
export type WorkflowLayout = ReturnType<typeof layoutWorkflow>

export function workflowViewport(bounds: Rect, size: Size) {
  const zoom = Math.max(
    0.72,
    Math.min(
      1,
      (size.width - 64) / Math.max(1, bounds.width),
      (size.height - 84) / Math.max(1, bounds.height),
    ),
  )
  return {
    x: size.width / 2 - (bounds.x + bounds.width / 2) * zoom,
    y: (size.height - 24) / 2 - (bounds.y + bounds.height / 2) * zoom,
    zoom,
  }
}
