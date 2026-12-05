import type { Rect } from '@xyflow/react'
import type { Place, Size } from '../graph/layout'
import type { WorkflowGraph } from './projection'
import { flowPlaces } from './placement'
import { routeWorkflow } from './routing'
import type { Point } from './geometry'
export { WORKFLOW_CARD } from './placement'

export function layoutWorkflow(graph: WorkflowGraph, compact: boolean) {
  return routedLayout(graph, flowPlaces(graph, compact))
}
export type WorkflowLayout = ReturnType<typeof layoutWorkflow>

export function routedLayout(graph: WorkflowGraph, places: Map<string, Place>) {
  const paths: Point[][] = [],
    boxes = [...places.values()].map((p) => p.box)
  const edges = graph.edges.map((e, i) => {
    const from = places.get(e.from)!.box,
      to = places.get(e.to)!.box
    const backwards = from.y > to.y || (from.y === to.y && from.x > to.x)
    const origin = backwards ? to : from
    const path = routeWorkflow(
      origin,
      backwards ? from : to,
      boxes,
      (i - (graph.edges.length - 1) / 2) *
        Math.min(12, 48 / Math.max(1, graph.edges.length - 1)),
      paths,
    )
    paths.push(path)
    return {
      ...e,
      backwards,
      source: backwards ? e.to : e.from,
      target: backwards ? e.from : e.to,
      origin,
      route: path.map(([x, y]) => [x - origin.x, y - origin.y]),
    }
  })
  const points = [
    ...boxes.flatMap((b) => [
      [b.x, b.y],
      [b.x + b.width, b.y + b.height],
    ]),
    ...paths.flat(),
  ]
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]),
    x = Math.min(0, ...xs),
    y = Math.min(0, ...ys)
  return {
    places,
    edges,
    bounds: {
      x,
      y,
      width: Math.max(0, ...xs) - x,
      height: Math.max(0, ...ys) - y,
    },
  }
}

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
