import type { Rect } from '@xyflow/react'
import type { Atlas } from '../model'
import type { ArtifactTimeline } from '../artifacts/model'
import { artifactMarkers } from '../artifacts/markers'
import type { City } from './geometry'
type Point = number[]

/** Screen-facing annotation reservations, independent of the current step.
 * Reserve every frame of the selected tour so routes never jump on arrival. */
export function annotationBoxes(
  atlas: Atlas,
  city: City,
  artifact?: ArtifactTimeline,
): Rect[] {
  const boxes = atlas.graph.nodes.map((n) => {
    const p = city.buildings.get(n.id)!.label,
      width = Math.min(216, n.component.name.length * 10 + 8)
    return { x: p.x - width / 2, y: p.y - 21, width, height: 26 }
  })
  for (const d of city.districts) {
    const width = d.name.length * 8 + 8
    boxes.push({
      x: d.label.x - width / 2,
      y: d.label.y - 16,
      width,
      height: 21,
    })
  }
  const markerWidths = new Map<string, number>()
  artifact?.frames.forEach((_, i) => {
    for (const [id, markers] of artifactMarkers(artifact, i)) {
      const width = Math.min(
        204,
        markers.reduce((sum, m) => sum + m.label.length * 9 + 32, 0) +
          (markers.length - 1) * 5,
      )
      markerWidths.set(id, Math.max(width, markerWidths.get(id) ?? 0))
    }
  })
  for (const [id, width] of markerWidths) {
    const p = city.buildings.get(id)!.marker
    boxes.push({ x: p.x - width / 2, y: p.y - 2, width, height: 30 })
  }
  return boxes
}
const inside = (p: Point, b: Rect) =>
  p[0] > b.x + 0.001 &&
  p[0] < b.x + b.width - 0.001 &&
  p[1] > b.y + 0.001 &&
  p[1] < b.y + b.height - 0.001
/** Liang–Barsky clipping against the open interior, including diagonal paths. */
export function intersectsAnnotation(a: Point, b: Point, r: Rect) {
  let low = 0,
    high = 1
  for (const [start, delta, min, max] of [
    [a[0], b[0] - a[0], r.x + 0.001, r.x + r.width - 0.001],
    [a[1], b[1] - a[1], r.y + 0.001, r.y + r.height - 0.001],
  ]) {
    if (Math.abs(delta) < 0.000001) {
      if (start <= min || start >= max) return false
      continue
    }
    const u = (min - start) / delta,
      v = (max - start) / delta
    low = Math.max(low, Math.min(u, v))
    high = Math.min(high, Math.max(u, v))
    if (low >= high) return false
  }
  return high > 0 && low < 1
}
/** A tiny visibility graph detours only obstructed projected segments around
 * annotation corners. Everything else keeps the authored route geometry. */
export function annotationRouter(boxes: Rect[]) {
  const padded = boxes.map((b) => ({
      x: b.x - 3,
      y: b.y - 3,
      width: b.width + 6,
      height: b.height + 6,
    })),
    clear = (a: Point, b: Point) =>
      !padded.some((r) => intersectsAnnotation(a, b, r)),
    corners = padded
      .flatMap((r) => [
        [r.x, r.y],
        [r.x + r.width, r.y],
        [r.x + r.width, r.y + r.height],
        [r.x, r.y + r.height],
      ])
      .filter((p) => !padded.some((b) => inside(p, b))),
    distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    links = corners.map((a, i) =>
      corners.flatMap((b, j) =>
        i !== j && clear(a, b) ? [{ to: j, cost: distance(a, b) }] : [],
      ),
    )
  const detour = (a: Point, b: Point): Point[] => {
    if (clear(a, b)) return [a, b]
    if (padded.some((r) => inside(a, r) || inside(b, r)))
      throw Error('City roof port overlaps an annotation')
    const points = [...corners, a, b],
      start = points.length - 2,
      end = start + 1,
      graph = [...links.map((es) => [...es]), [], []] as {
        to: number
        cost: number
      }[][]
    for (const i of [start, end])
      for (let j = 0; j < corners.length; j++)
        if (clear(points[i], points[j])) {
          const cost = distance(points[i], points[j])
          graph[i].push({ to: j, cost })
          graph[j].push({ to: i, cost })
        }
    const distances = points.map(() => Infinity),
      previous = points.map(() => -1),
      done = new Set<number>()
    distances[start] = 0
    for (let n = 0; n < points.length; n++) {
      let best = -1
      for (let i = 0; i < points.length; i++)
        if (!done.has(i) && (best < 0 || distances[i] < distances[best]))
          best = i
      if (best === end) break
      if (best < 0 || !Number.isFinite(distances[best]))
        throw Error('No clear city annotation route')
      done.add(best)
      for (const e of graph[best])
        if (distances[best] + e.cost < distances[e.to]) {
          distances[e.to] = distances[best] + e.cost
          previous[e.to] = best
        }
    }
    const result = [b]
    let i = end
    while (i !== start) {
      i = previous[i]
      if (i < 0) throw Error('No clear city annotation route')
      result.unshift(points[i])
    }
    return result
  }
  return (path: Point[]) => {
    const anchors = path.filter(
      (p, i) =>
        i === 0 || i === path.length - 1 || !padded.some((b) => inside(p, b)),
    )
    return anchors
      .slice(1)
      .reduce(
        (result, p, i) => [...result, ...detour(anchors[i], p).slice(1)],
        [anchors[0]],
      )
  }
}
