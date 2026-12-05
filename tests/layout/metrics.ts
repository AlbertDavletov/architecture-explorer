import type { WorkflowLayout } from '../../src/workflow-explorer/layout'
import {
  crossesRect,
  pathLength,
  segmentOverlap,
  segments,
  type Point,
} from '../../src/workflow-explorer/geometry'

// Every orthogonal segment is checked. Intersections at polyline bends count;
// shared route endpoints do not. Count each coordinate once per edge pair.
export function metrics(layout: WorkflowLayout) {
  const boxes = [...layout.places.values()].map((p) => p.box)
  const paths = layout.edges.map((e) =>
    e.route.map(([x, y]) => [x + e.origin.x, y + e.origin.y] as Point),
  )
  let nodeOverlap = 0,
    nodeIntersections = 0,
    crossings = 0,
    sharedLength = 0
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      if (
        a.x < b.x + b.width &&
        b.x < a.x + a.width &&
        a.y < b.y + b.height &&
        b.y < a.y + a.height
      )
        nodeOverlap++
    }),
  )
  paths.forEach((p) =>
    boxes.forEach((b) => {
      if (segments(p).some(([a, c]) => crossesRect(a, c, b)))
        nodeIntersections++
    }),
  )
  const equal = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]
  const within = (n: number, a: number, b: number) =>
    n >= Math.min(a, b) && n <= Math.max(a, b)
  paths.forEach((p, i) =>
    paths.slice(i + 1).forEach((q) => {
      const hits = new Set<string>()
      for (const [a, b] of segments(p))
        for (const [c, d] of segments(q)) {
          sharedLength += segmentOverlap(a, b, c, d)
          let point: Point | undefined
          if (
            a[0] === b[0] &&
            c[1] === d[1] &&
            within(a[0], c[0], d[0]) &&
            within(c[1], a[1], b[1])
          )
            point = [a[0], c[1]]
          else if (
            a[1] === b[1] &&
            c[0] === d[0] &&
            within(c[0], a[0], b[0]) &&
            within(a[1], c[1], d[1])
          )
            point = [c[0], a[1]]
          if (
            point &&
            !(
              [p[0], p.at(-1)!].some((a) => equal(a, point!)) &&
              [q[0], q.at(-1)!].some((a) => equal(a, point!))
            )
          )
            hits.add(point.join(','))
        }
      crossings += hits.size
    }),
  )
  return {
    nodeOverlap,
    nodeIntersections,
    crossings,
    sharedLength: Math.round(sharedLength),
    length: Math.round(paths.reduce((sum, p) => sum + pathLength(p), 0)),
    longest: Math.round(Math.max(0, ...paths.map(pathLength))),
    backward: layout.edges.filter((e) => e.backwards).length,
    width: Math.round(layout.bounds.width),
    height: Math.round(layout.bounds.height),
  }
}
