import type { Rect, Viewport, XYPosition } from '@xyflow/react'
import type { Size } from '../../graph/layout'
import type { MapEdge } from '../../graph/SignalEdge'
import type { Atlas } from '../model'

// Decorative height only. No component metrics are encoded in this view.
export const BUILDING_HEIGHT = 36
export function project(x: number, y: number, z = 0): XYPosition {
  return { x: 0.9 * x - 0.45 * y, y: 0.28 * x + 0.75 * y - z }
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
    roof = corners(box, height)
  return {
    roof,
    front: [roof[2], roof[3], base[3], base[2]],
    side: [roof[1], roof[2], base[2], base[1]],
    label: project(box.x + box.width / 2, box.y + box.height / 2, height),
    height,
  }
}
export function projectEdge(edge: MapEdge): MapEdge {
  const data = edge.data!
  return {
    ...edge,
    data: {
      ...data,
      route: data.route?.map(([x, y]) => {
        const p = project(x + data.origin.x, y + data.origin.y, BUILDING_HEIGHT)
        return [p.x, p.y]
      }),
      origin: { x: 0, y: 0 },
      scale: 1,
    },
  }
}
export function overview(atlas: Atlas, size: Size): Viewport {
  const points = atlas.groups.flatMap((g) => corners(g)),
    minX = Math.min(...points.map((p) => p.x)) - 24,
    minY = Math.min(...points.map((p) => p.y)) - 60,
    width = Math.max(...points.map((p) => p.x)) - minX + 24,
    height = Math.max(...points.map((p) => p.y)) - minY + 24,
    zoom = Math.max(
      0.72,
      Math.min(1, (size.width - 32) / width, (size.height - 24) / height),
    )
  // Keep names legible on smaller screens; frame the entry and permit manual pan.
  const entry = atlas.layout.places.values().next().value!.box,
    center = building(entry).label
  return {
    zoom,
    x:
      width * zoom > size.width
        ? size.width / 2 - center.x * zoom
        : (size.width - width * zoom) / 2 - minX * zoom,
    y:
      height * zoom > size.height
        ? Math.min(110, size.height / 2) - center.y * zoom
        : (size.height - height * zoom) / 2 - minY * zoom,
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
