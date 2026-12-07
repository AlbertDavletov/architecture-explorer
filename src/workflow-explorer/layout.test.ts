import { expect, it } from 'vitest'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { intersectsInterior } from '../graph/routing.test-utils'
import { projectWorkflow, type WorkflowGraph } from './projection'
import { layoutWorkflow, workflowViewport } from './layout'
import {
  crossesRect,
  pathLength,
  segmentCrossing,
  segmentOverlap,
  type Point,
} from './geometry'
import { metrics } from '../../tests/layout/metrics'

const workflows = createWorkflowCatalog(architecture)
function validate(graph: WorkflowGraph, compact: boolean) {
  const layout = layoutWorkflow(graph, compact)
  expect(layoutWorkflow(graph, compact)).toEqual(layout)
  expect([...layout.places.keys()]).toEqual(graph.nodes.map((n) => n.id))
  expect(layout.edges.map((e) => e.id)).toEqual(graph.edges.map((e) => e.id))
  const measured = metrics(layout)
  expect(measured.nodeOverlap).toBe(0)
  expect(measured.nodeIntersections).toBe(0)
  for (const edge of layout.edges) {
    const points = edge.route.map(
      ([x, y]) => [x + edge.origin.x, y + edge.origin.y] as Point,
    )
    const directed = edge.backwards ? [...points].reverse() : points
    const onBoundary = (p: Point, id: string) => {
      const b = layout.places.get(id)!.box
      return (
        ((p[0] === b.x || p[0] === b.x + b.width) &&
          p[1] >= b.y &&
          p[1] <= b.y + b.height) ||
        ((p[1] === b.y || p[1] === b.y + b.height) &&
          p[0] >= b.x &&
          p[0] <= b.x + b.width)
      )
    }
    expect(onBoundary(directed[0], edge.from)).toBe(true)
    expect(onBoundary(directed.at(-1)!, edge.to)).toBe(true)
    expect(pathLength(points)).toBeGreaterThan(0)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      expect(a[0] === b[0] || a[1] === b[1]).toBe(true)
      for (const place of layout.places.values())
        expect(intersectsInterior(a, b, place.box)).toBe(false)
      // Every routed segment fits the declared bounds used by the camera.
      for (const p of [a, b]) {
        expect(p[0]).toBeGreaterThanOrEqual(layout.bounds.x - 1e-8)
        expect(p[1]).toBeGreaterThanOrEqual(layout.bounds.y - 1e-8)
        expect(p[0]).toBeLessThanOrEqual(
          layout.bounds.x + layout.bounds.width + 1e-8,
        )
        expect(p[1]).toBeLessThanOrEqual(
          layout.bounds.y + layout.bounds.height + 1e-8,
        )
      }
    }
  }
  return layout
}
it.each(workflows)(
  '$name has deterministic, directed, obstacle-free routes at both responsive layouts',
  (workflow) => {
    for (const compact of [false, true])
      validate(projectWorkflow(workflow, architecture), compact)
  },
)
it.each(workflows)(
  '$name has no crossings or shared trunks in its desktop layout',
  (workflow) => {
    const m = metrics(
      layoutWorkflow(projectWorkflow(workflow, architecture), false),
    )
    expect(m.crossings).toBe(0)
    expect(m.sharedLength).toBe(0)
  },
)
it.each([
  [1136, 842],
  [720, 710],
  [390, 511],
  [320, 274],
])(
  'frames complete bounds when readable at %ix%i, otherwise preserves the readable floor',
  (width, height) => {
    for (const w of workflows) {
      const layout = layoutWorkflow(
        projectWorkflow(w, architecture),
        width < 660,
      )
      const view = workflowViewport(layout.bounds, { width, height })
      expect(workflowViewport(layout.bounds, { width, height })).toEqual(view)
      expect(view.zoom).toBeGreaterThanOrEqual(0.72)
      expect(view.zoom).toBeLessThanOrEqual(1)
      expect(Object.values(view).every(Number.isFinite)).toBe(true)
      if (
        Math.min(
          (width - 64) / layout.bounds.width,
          (height - 84) / layout.bounds.height,
        ) >= 0.72
      ) {
        expect(view.x + layout.bounds.x * view.zoom).toBeGreaterThanOrEqual(
          32 - 1e-8,
        )
        expect(
          view.x + (layout.bounds.x + layout.bounds.width) * view.zoom,
        ).toBeLessThanOrEqual(width - 32 + 1e-8)
        expect(view.y + layout.bounds.y * view.zoom).toBeGreaterThanOrEqual(
          30 - 1e-8,
        )
        expect(
          view.y + (layout.bounds.y + layout.bounds.height) * view.zoom,
        ).toBeLessThanOrEqual(height - 54 + 1e-8)
      }
    }
  },
)
it('supports cycles, branches, reverse and typed parallel edges without losing participants', () => {
  const base = projectWorkflow(workflows[0], architecture)
  const nodes = Array.from({ length: 9 }, (_, i) => ({
    ...base.nodes[0],
    id: String(i),
    component: { ...base.nodes[0].component, id: String(i) },
  }))
  const pairs = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [2, 6],
    [6, 8],
    [8, 1],
    [4, 7],
    [7, 5],
    [5, 3],
    [1, 0],
    [0, 1],
  ]
  const edges = pairs.map(([from, to], i) => ({
    id: String(i),
    from: String(from),
    to: String(to),
    kind: i === 12 ? ('event' as const) : ('data' as const),
  }))
  const graph = { nodes, edges, steps: [] }
  for (const compact of [false, true]) {
    const layout = validate(graph, compact)
    expect(layout.edges[0].route).not.toEqual(layout.edges[11].route)
    expect(layout.edges[0].route).not.toEqual(layout.edges[12].route)
  }
})
it('measures entire segments, strict crossings and shared length independently', () => {
  const box = { x: 10, y: 10, width: 20, height: 20 }
  expect(crossesRect([0, 20], [40, 20], box)).toBe(true)
  expect(crossesRect([20, 0], [20, 40], box)).toBe(true)
  expect(crossesRect([0, 10], [40, 10], box)).toBe(false)
  expect(segmentCrossing([0, 20], [40, 20], [20, 0], [20, 40])).toBe(true)
  expect(segmentCrossing([0, 20], [20, 20], [20, 20], [20, 40])).toBe(false)
  expect(segmentOverlap([0, 20], [40, 20], [10, 20], [30, 20])).toBe(20)
})
