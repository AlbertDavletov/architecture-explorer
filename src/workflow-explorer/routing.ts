import type { Rect } from '@xyflow/react'
import {
  crossesRect,
  pathLength,
  segmentCrossing,
  segmentOverlap,
  segments,
  type Point,
} from './geometry'

function ports(r: Rect, offset: number): [Point, Point][] {
  const x = r.x + r.width / 2 + offset,
    y = r.y + r.height / 2 + offset
  return [
    [
      [r.x + r.width, y],
      [r.x + r.width + 24, y],
    ],
    [
      [x, r.y + r.height],
      [x, r.y + r.height + 24],
    ],
    [
      [r.x, y],
      [r.x - 24, y],
    ],
    [
      [x, r.y],
      [x, r.y - 24],
    ],
  ]
}

function simplify(points: Point[]) {
  const result: Point[] = []
  for (const p of points) {
    if (
      result.length &&
      result.at(-1)![0] === p[0] &&
      result.at(-1)![1] === p[1]
    )
      continue
    while (result.length > 1) {
      const a = result.at(-2)!,
        b = result.at(-1)!
      // Only collapse a straight continuation; never hide an out-and-back path.
      if (
        (a[0] === b[0] &&
          b[0] === p[0] &&
          (b[1] - a[1]) * (p[1] - b[1]) >= 0) ||
        (a[1] === b[1] && b[1] === p[1] && (b[0] - a[0]) * (p[0] - b[0]) >= 0)
      )
        result.pop()
      else break
    }
    result.push(p)
  }
  return result
}

// Small grid router for flat, equal-size cards. Try facing ports and clear L/Z
// gutters, with top/bottom perimeter fallbacks. Never alter the architecture router.
export function routeWorkflow(
  source: Rect,
  target: Rect,
  boxes: Rect[],
  lane: number,
  routed: Point[][],
): Point[] {
  const xs = [
    ...new Set(
      boxes.flatMap((r) => [
        r.x - 24 + lane / 2,
        r.x + r.width + 24 + lane / 2,
      ]),
    ),
  ]
  const ys = [
    ...new Set(
      boxes.flatMap((r) => [
        r.y - 24 + lane / 2,
        r.y + r.height + 24 + lane / 2,
      ]),
    ),
  ]
  let best: Point[] | undefined,
    bestScore = Infinity
  const previous = routed.flatMap(segments)
  const consider = (points: Point[]) => {
    const path = simplify(points),
      lines = segments(path)
    if (
      path.slice(2).some((p, i) => {
        const a = path[i],
          b = path[i + 1]
        return (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]) < 0
      })
    )
      return
    if (lines.some(([a, b]) => boxes.some((box) => crossesRect(a, b, box))))
      return
    // Favor short routes, then fewer bends. Existing crossings/shared trunks
    // cost enough to prefer an adjacent clear gutter without giant detours.
    let score = pathLength(path) + (path.length - 2) * 18
    for (const [a, b] of lines)
      for (const [c, d] of previous)
        score +=
          (segmentCrossing(a, b, c, d) ? 160 : 0) +
          segmentOverlap(a, b, c, d) * 2
    if (score < bestScore) {
      bestScore = score
      best = path
    }
  }
  for (const [a, s] of ports(source, lane))
    for (const [b, t] of ports(target, lane)) {
      consider([a, s, [t[0], s[1]], t, b])
      consider([a, s, [s[0], t[1]], t, b])
      for (const x of xs) consider([a, s, [x, s[1]], [x, t[1]], t, b])
      for (const y of ys) consider([a, s, [s[0], y], [t[0], y], t, b])
    }
  if (!best)
    throw new Error('No clear workflow route between participant cards.')
  return best
}
