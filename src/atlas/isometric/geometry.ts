import type { Rect, Viewport, XYPosition } from '@xyflow/react'
import type { Size } from '../../graph/layout'
import type { MapEdge } from '../../graph/SignalEdge'
import type { Atlas } from '../model'

// Decorative dimensions, equal for all components. No metrics are encoded.
export const BUILDING_HEIGHT = 72
export const FOOTPRINT = { width: 84, height: 68 }
export const PLATFORM_DEPTH = 9
const COS = Math.cos(Math.PI / 6),
  ROUTE_LIFT = 16
export function project(x: number, y: number, z = 0): XYPosition {
  return { x: (x - y) * COS, y: (x + y) / 2 - z }
}
// One deterministic presentation transform; no alternate component dataset.
export function cityPoint(x: number, y: number) {
  return { x: x * 0.56, y: y * 0.64 }
}
export function footprint(box: Rect): Rect {
  const c = cityPoint(box.x + box.width / 2, box.y + box.height / 2)
  return {
    x: c.x - FOOTPRINT.width / 2,
    y: c.y - FOOTPRINT.height / 2,
    ...FOOTPRINT,
  }
}
export function corners(box: Rect, height = 0) {
  return [
    project(box.x, box.y, height),
    project(box.x + box.width, box.y, height),
    project(box.x + box.width, box.y + box.height, height),
    project(box.x, box.y + box.height, height),
  ]
}
export function polygon(points: XYPosition[]) {
  return points.map((p) => `${p.x},${p.y}`).join(' ')
}
export function building(box: Rect, height = BUILDING_HEIGHT) {
  const base = corners(box),
    roof = corners(box, height),
    center = { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    top = project(center.x, center.y, height)
  return {
    box,
    base,
    roof,
    height,
    front: [roof[2], roof[3], base[3], base[2]],
    side: [roof[1], roof[2], base[2], base[1]],
    label: { x: top.x, y: roof[0].y - 12 },
    marker: { x: top.x, y: top.y + 40 },
    depth: center.x + center.y,
    ports: {
      out: project(box.x + box.width, center.y, height),
      in: project(box.x, center.y, height),
    },
  }
}
export function projectEdge(edge: MapEdge, city: City): MapEdge {
  const data = edge.data!,
    from = city.buildings.get(edge.source)!,
    to = city.buildings.get(edge.target)!,
    start = from.ports.out,
    end = to.ports.in,
    points = (data.route ?? []).slice(1, -1).map(([x, y]) => {
      const p = cityPoint(x + data.origin.x, y + data.origin.y)
      return project(p.x, p.y, BUILDING_HEIGHT + ROUTE_LIFT)
    })
  return {
    ...edge,
    data: {
      ...data,
      origin: { x: 0, y: 0 },
      scale: 1,
      route: [
        start,
        { x: start.x, y: start.y - ROUTE_LIFT },
        ...points,
        { x: end.x, y: end.y - ROUTE_LIFT },
        end,
      ].map((p) => [p.x, p.y]),
    },
  }
}
export function boundsOf(points: XYPosition[]): Rect {
  const x = Math.min(...points.map((p) => p.x)),
    y = Math.min(...points.map((p) => p.y))
  return {
    x,
    y,
    width: Math.max(...points.map((p) => p.x)) - x,
    height: Math.max(...points.map((p) => p.y)) - y,
  }
}
export function createCity(atlas: Atlas) {
  const buildings = new Map(
      [...atlas.layout.places].map(([id, p]) => [
        id,
        building(footprint(p.box)),
      ]),
    ),
    districts = atlas.groups.map((group, index) => {
      const members = group.members.map((id) => buildings.get(id)!),
        b = boundsOf(
          members.flatMap((m) => [
            { x: m.box.x, y: m.box.y },
            { x: m.box.x + m.box.width, y: m.box.y + m.box.height },
          ]),
        ),
        box = {
          x: b.x - 22,
          y: b.y - 22,
          width: b.width + 44,
          height: b.height + 64,
        },
        label = { x: members[0].label.x, y: members[0].label.y - 30 }
      return { id: group.id, name: group.name, index, box, label }
    }),
    ordered = [...buildings.keys()].sort(
      (a, b) =>
        buildings.get(a)!.depth - buildings.get(b)!.depth || a.localeCompare(b),
    )
  return { buildings, districts, ordered }
}
export type City = ReturnType<typeof createCity>
/** Bounds reserve every marker slot and every authored route even in overview.
 * Workflow/arrival/selection never change framing or presentation geometry. */
export function sceneBounds(atlas: Atlas, city: City) {
  const points = city.districts.flatMap((d) => [
    ...corners(d.box),
    ...corners(d.box, -PLATFORM_DEPTH),
    { x: d.label.x - 105, y: d.label.y - 18 },
    { x: d.label.x + 105, y: d.label.y + 6 },
  ])
  for (const b of city.buildings.values())
    points.push(
      ...b.base,
      ...b.roof,
      { x: b.label.x - 108, y: b.label.y - 22 },
      { x: b.label.x + 108, y: b.label.y + 4 },
      { x: b.marker.x - 102, y: b.marker.y },
      { x: b.marker.x + 102, y: b.marker.y + 28 },
    )
  for (const e of atlas.layout.edges) {
    const edge: MapEdge = {
      id: e.id,
      source: e.source,
      target: e.target,
      data: {
        kind: e.kind,
        backwards: e.backwards,
        lane: 0,
        vertical: false,
        scale: 1,
        exposure: 'steady',
        origin: e.origin,
        route: e.route,
      },
    }
    points.push(
      ...projectEdge(edge, city).data!.route!.map(([x, y]) => ({ x, y })),
    )
  }
  return boundsOf(points)
}
export function overview(
  atlas: Atlas,
  size: Size,
  city = createCity(atlas),
): Viewport {
  const b = sceneBounds(atlas, city),
    zoom = Math.max(
      0.62,
      Math.min(1.2, (size.width - 48) / b.width, (size.height - 48) / b.height),
    ),
    entry = city.buildings.values().next().value!,
    entryCenter = { x: entry.label.x, y: (entry.label.y + entry.base[2].y) / 2 }
  return {
    zoom,
    x:
      b.width * zoom > size.width - 24
        ? size.width / 2 - entryCenter.x * zoom
        : size.width / 2 - (b.x + b.width / 2) * zoom,
    y:
      b.height * zoom > size.height - 24
        ? size.height / 2 - entryCenter.y * zoom
        : size.height / 2 - (b.y + b.height / 2) * zoom,
  }
}
export function zoomAt(
  view: Viewport,
  point: XYPosition,
  factor: number,
): Viewport {
  const zoom = Math.max(0.3, Math.min(1.8, view.zoom * factor)),
    ratio = zoom / view.zoom
  return {
    zoom,
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
  }
}
