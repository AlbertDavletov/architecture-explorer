import type { Rect, Viewport, XYPosition } from '@xyflow/react'
import type { Size } from '../../graph/layout'
import type { Atlas } from '../model'
import type { CityCurve } from './curves'
import { ISLANDS, PLATFORM_PADDING, BUILDING_PITCH } from './layout'

// Decorative dimensions, equal for all components. No metrics are encoded.
export const BUILDING_HEIGHT = 72
export const FOOTPRINT = { width: 84, height: 68 }
export const PLATFORM_DEPTH = 9
const COS = Math.cos(Math.PI / 6)
export function project(x: number, y: number, z = 0): XYPosition {
  return { x: (x - y) * COS, y: (x + y) / 2 - z }
}
// Buildings and platforms use the same world-space axes.
export function footprint(center: XYPosition): Rect {
  return {
    x: center.x - FOOTPRINT.width / 2,
    y: center.y - FOOTPRINT.height / 2,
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
/** Grid lines are clipped by construction to the rectangle in world space. */
export function platformGrid(box: Rect, spacing = 40) {
  const lines: XYPosition[][] = []
  for (let x = box.x + spacing; x < box.x + box.width; x += spacing)
    lines.push([project(x, box.y), project(x, box.y + box.height)])
  for (let y = box.y + spacing; y < box.y + box.height; y += spacing)
    lines.push([project(box.x, y), project(box.x + box.width, y)])
  return lines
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
    label: { x: top.x, y: top.y + 48 },
    depth: center.x + center.y,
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
/** Projected building silhouettes for collision checks, never platform shapes. */
export function convexHull(points: XYPosition[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y),
    cross = (a: XYPosition, b: XYPosition, c: XYPosition) =>
      (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x),
    half = (ps: XYPosition[]) => {
      const out: XYPosition[] = []
      for (const p of ps) {
        while (
          out.length > 1 &&
          cross(out[out.length - 2], out[out.length - 1], p) <= 0
        )
          out.pop()
        out.push(p)
      }
      return out.slice(0, -1)
    }
  return [...half(sorted), ...half([...sorted].reverse())]
}
export function createCity(atlas: Atlas) {
  const buildings = new Map<
    string,
    ReturnType<typeof building> & {
      district: string
      nameBox: Rect
      marker: XYPosition
    }
  >()
  const districts = atlas.groups.map((group) => {
    const layout = ISLANDS[group.id]
    if (!layout || layout.slots.length !== group.members.length)
      throw Error(`Missing city slots: ${group.id}`)
    group.members.forEach((id, i) => {
      const [x, y] = layout.slots[i],
        b = building(
          footprint({
            x:
              layout.x +
              PLATFORM_PADDING +
              x * BUILDING_PITCH +
              FOOTPRINT.width / 2,
            y:
              layout.y +
              PLATFORM_PADDING +
              y * BUILDING_PITCH +
              FOOTPRINT.height / 2,
          }),
        ),
        name = atlas.graph.nodes.find((n) => n.id === id)!.component.name,
        width = Math.max(106, name.length * 12 + 22),
        nameBox = {
          x: b.label.x - width / 2,
          y: b.label.y - 23,
          width,
          height: 32,
        }
      buildings.set(id, {
        ...b,
        district: group.id,
        nameBox,
        marker: { x: b.label.x, y: nameBox.y + nameBox.height + 4 },
      })
    })
    const box = {
        x: layout.x,
        y: layout.y,
        width:
          2 * PLATFORM_PADDING +
          FOOTPRINT.width +
          Math.max(...layout.slots.map(([x]) => x)) * BUILDING_PITCH,
        height:
          2 * PLATFORM_PADDING +
          FOOTPRINT.height +
          Math.max(...layout.slots.map(([, y]) => y)) * BUILDING_PITCH,
      },
      platform = corners(box),
      label = {
        x: platform[2].x + (layout.titleOffset?.x ?? 0),
        y: platform[2].y + (layout.titleOffset?.y ?? 62),
      }
    return {
      id: group.id,
      name: group.name,
      box,
      platform,
      grid: platformGrid(box),
      label,
      titleBox: {
        x: label.x - group.name.length * 6.5 - 12,
        y: label.y - 23,
        width: group.name.length * 13 + 24,
        height: 30,
      },
    }
  })
  const ordered = [...buildings.keys()].sort(
    (a, b) =>
      buildings.get(a)!.depth - buildings.get(b)!.depth || a.localeCompare(b),
  )
  return { buildings, districts, ordered }
}
export type City = ReturnType<typeof createCity>
/** Explicit framing includes actual curves plus fixed label/marker reservations.
 * Only Overview/Home applies these bounds; playback never moves the camera. */
export function sceneBounds(
  _atlas: Atlas,
  city: City,
  routes?: Map<string, CityCurve>,
) {
  const points = city.districts.flatMap((d) => [
    ...d.platform,
    ...d.platform.map((p) => ({ x: p.x + 6, y: p.y + PLATFORM_DEPTH + 7 })),
    { x: d.titleBox.x, y: d.titleBox.y },
    { x: d.titleBox.x + d.titleBox.width, y: d.titleBox.y + d.titleBox.height },
  ])
  for (const b of city.buildings.values())
    points.push(
      ...b.base,
      ...b.roof,
      { x: b.nameBox.x, y: b.nameBox.y },
      { x: b.nameBox.x + b.nameBox.width, y: b.nameBox.y + b.nameBox.height },
      { x: b.marker.x - 126, y: b.marker.y },
      { x: b.marker.x + 126, y: b.marker.y + 34 },
    )
  for (const curve of routes?.values() ?? []) points.push(...curve.samples)
  return boundsOf(points)
}
export function overview(
  atlas: Atlas,
  size: Size,
  city = createCity(atlas),
  fit = false,
  routes?: Map<string, CityCurve>,
): Viewport {
  const b = sceneBounds(atlas, city, routes),
    zoom = Math.max(
      fit ? 0.05 : size.width < 600 ? 0.62 : 0.05,
      Math.min(1.2, (size.width - 48) / b.width, (size.height - 48) / b.height),
    ),
    entry = city.buildings.get(atlas.groups[0].members[0])!,
    cropped =
      b.width * zoom > size.width - 24 || b.height * zoom > size.height - 24
  return {
    zoom,
    x: size.width / 2 - (cropped ? entry.label.x : b.x + b.width / 2) * zoom,
    y:
      size.height / 2 -
      (cropped ? (entry.label.y + entry.base[2].y) / 2 : b.y + b.height / 2) *
        zoom,
  }
}
export function zoomAt(
  view: Viewport,
  point: XYPosition,
  factor: number,
): Viewport {
  const zoom = Math.max(0.05, Math.min(1.8, view.zoom * factor)),
    ratio = zoom / view.zoom
  return {
    zoom,
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
  }
}
