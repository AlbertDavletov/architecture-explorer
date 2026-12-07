import type { Rect } from '@xyflow/react'

export type Point = [number, number]
const between = (n: number, a: number, b: number) =>
  n > Math.min(a, b) && n < Math.max(a, b)

// Orthogonal segments, including their whole open interior, not just endpoints.
export function crossesRect(a: Point, b: Point, r: Rect) {
  return a[0] === b[0]
    ? between(a[0], r.x, r.x + r.width) &&
        Math.max(a[1], b[1]) > r.y &&
        Math.min(a[1], b[1]) < r.y + r.height
    : between(a[1], r.y, r.y + r.height) &&
        Math.max(a[0], b[0]) > r.x &&
        Math.min(a[0], b[0]) < r.x + r.width
}

// Strict crossings exclude shared segment endpoints. Collinear overlap is a
// separate quantity, so a shared trunk cannot masquerade as a crossing-free path.
export function segmentCrossing(a: Point, b: Point, c: Point, d: Point) {
  if (a[0] === b[0] && c[1] === d[1])
    return between(a[0], c[0], d[0]) && between(c[1], a[1], b[1])
  if (a[1] === b[1] && c[0] === d[0])
    return between(c[0], a[0], b[0]) && between(a[1], c[1], d[1])
  return false
}

export function segmentOverlap(a: Point, b: Point, c: Point, d: Point) {
  const axis =
    a[0] === b[0] && c[0] === d[0] && a[0] === c[0]
      ? 1
      : a[1] === b[1] && c[1] === d[1] && a[1] === c[1]
        ? 0
        : undefined
  return axis === undefined
    ? 0
    : Math.max(
        0,
        Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis])) -
          Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis])),
      )
}

export function segments(points: Point[]) {
  return points.slice(1).map((p, i) => [points[i], p] as const)
}

export function pathLength(points: Point[]) {
  return segments(points).reduce(
    (sum, [a, b]) => sum + Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]),
    0,
  )
}
