import type { Rect, XYPosition as Point } from '@xyflow/react'
import type { Atlas } from '../model'
import { convexHull, type City } from './geometry'
import { annotationBoxes } from './annotations'
import type { ArtifactTimeline } from '../artifacts/model'

export type CityCurve = {
  path: string
  samples: Point[]
  start: Point
  end: Point
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function inPolygon(p: Point, polygon: Point[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i],
      b = polygon[j]
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside
  }
  return inside
}
export function inBox(p: Point, b: Rect, padding = 3) {
  return (
    p.x > b.x - padding &&
    p.x < b.x + b.width + padding &&
    p.y > b.y - padding &&
    p.y < b.y + b.height + padding
  )
}
export function quadratic(a: Point, c: Point, b: Point): CityCurve {
  // Control-polygon length bounds the curve length. Samples are <= 3 units apart.
  const count = Math.ceil((2 * (distance(a, c) + distance(c, b))) / 3),
    samples = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count,
        u = 1 - t
      return {
        x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      }
    })
  return {
    path: `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`,
    samples,
    start: a,
    end: b,
  }
}
export function cubic(
  a: Point,
  c: Point,
  d: Point,
  b: Point,
  subdivisions?: number,
): CityCurve {
  const count =
      subdivisions ??
      Math.ceil(distance(a, c) + distance(c, d) + distance(d, b)),
    samples = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count,
        u = 1 - t
      return {
        x:
          u * u * u * a.x +
          3 * u * u * t * c.x +
          3 * u * t * t * d.x +
          t * t * t * b.x,
        y:
          u * u * u * a.y +
          3 * u * u * t * c.y +
          3 * u * t * t * d.y +
          t * t * t * b.y,
      }
    })
  return {
    path: `M ${a.x} ${a.y} C ${c.x} ${c.y} ${d.x} ${d.y} ${b.x} ${b.y}`,
    samples,
    start: a,
    end: b,
  }
}
/** A bounded search for a short clear elevated arc, not a graph detour.
 * Reservations include all marker slots, even with no workflow selected. Thus
 * geometry depends only on the city and relation ID, never playback or arrivals. */
export function cityCurves(
  atlas: Atlas,
  city: City,
  artifact?: ArtifactTimeline,
  visible?: ReadonlySet<string>,
) {
  const annotations = annotationBoxes(atlas, city, artifact),
    silhouettes = [...city.buildings].map(([id, b]) => ({
      id,
      polygon: convexHull([...b.base, ...b.roof]),
    }))
  const result = new Map<string, CityCurve>()
  for (const edge of [...atlas.layout.edges].sort((a, b) =>
    a.id.localeCompare(b.id),
  )) {
    if (visible && !visible.has(edge.id)) continue
    const from = city.buildings.get(edge.source)!,
      to = city.buildings.get(edge.target)!,
      obstacles = silhouettes.filter(
        (b) => b.id !== edge.source && b.id !== edge.target,
      ),
      siblings = atlas.layout.edges
        .filter(
          (e) =>
            [e.source, e.target].sort().join('/') ===
            [edge.source, edge.target].sort().join('/'),
        )
        .sort((a, b) => a.id.localeCompare(b.id)),
      lane = siblings.findIndex((e) => e.id === edge.id),
      // Shift even the first lane: every relationship remains a genuine curve.
      offsets = [
        24 + lane * 22,
        -24 - lane * 22,
        ...Array.from(
          { length: 24 },
          (_, i) => (i + 1) * 60 + lane * 22,
        ).flatMap((n) => [n, -n]),
      ]
    let best: CityCurve | undefined,
      cost = Infinity
    const clear = (curve: CityCurve) =>
      !curve.samples.some(
        (p) =>
          annotations.some((r) => inBox(p, r)) ||
          obstacles.some((o) => inPolygon(p, o.polygon)),
      )
    for (const a of from.roof)
      for (const b of to.roof) {
        if (annotations.some((r) => inBox(a, r) || inBox(b, r))) continue
        const dx = b.x - a.x,
          dy = b.y - a.y,
          length = Math.hypot(dx, dy)
        for (const offset of offsets) {
          const c = {
              x: (a.x + b.x) / 2 - (dy / length) * offset,
              y: (a.y + b.y) / 2 + (dx / length) * offset,
            },
            candidateCost = distance(a, c) + distance(c, b)
          if (candidateCost >= cost) continue
          const curve = quadratic(a, c, b)
          if (!clear(curve)) continue
          best = curve
          cost = candidateCost
        }
      }
    // Independent endpoint tangents can clear a roof's own nameplate and bend
    // through a corridor where a single symmetric arc cannot. Still one curve.
    const directions = [
      { x: 0, y: -1 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
    ]
    // Oblique corridors between rectangular districts may need tilted endpoint
    // tangents. Keep existing routes when cardinal tangents already work.
    for (const [startTilt, endTilt] of [
      [0, 0],
      [-0.6, -0.6],
      [0.6, 0.6],
      [-0.6, 0.6],
      [0.6, -0.6],
    ]) {
      if (startTilt !== 0 && best) break
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const a = from.roof[i],
            b = to.roof[j]
          if (annotations.some((r) => inBox(a, r) || inBox(b, r))) continue
          for (const h of [50, 100, 180, 280, 420, 620, 900, 1300])
            for (const k of [50, 100, 180, 280, 420, 620, 900, 1300]) {
              const c = {
                  x:
                    a.x +
                    (directions[i].x - directions[i].y * startTilt) *
                      (h + lane * 18),
                  y:
                    a.y +
                    (directions[i].y + directions[i].x * startTilt) *
                      (h + lane * 18),
                },
                d = {
                  x:
                    b.x +
                    (directions[j].x - directions[j].y * endTilt) *
                      (k + lane * 18),
                  y:
                    b.y +
                    (directions[j].y + directions[j].x * endTilt) *
                      (k + lane * 18),
                },
                estimate = cubic(a, c, d, b, 12),
                length = estimate.samples
                  .slice(1)
                  .reduce(
                    (sum, p, index) =>
                      sum + distance(estimate.samples[index], p),
                    0,
                  )
              if (length >= cost || !clear(estimate)) continue
              const curve = cubic(a, c, d, b)
              if (!clear(curve)) continue
              best = curve
              cost = length
            }
        }
    }
    if (!best) throw Error(`No clear city curve: ${edge.id}`)
    result.set(edge.id, best)
  }
  return result
}
