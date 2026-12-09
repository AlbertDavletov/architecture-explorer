import { expect, it, vi } from 'vitest'
import { createAtlasData } from '../data'
import { architecture } from '../../model/architecture'
import { projectWorkflow } from '../../workflow-explorer/projection'
import { atlasScene } from '../scene'
import {
  annotationBoxes,
  annotationRouter,
  intersectsAnnotation,
} from './annotations'
import type { WorkflowPlayback } from '../../workflows/useWorkflow'
import {
  BUILDING_HEIGHT,
  building,
  createCity,
  sceneBounds,
  footprint,
  overview,
  project,
  projectEdge,
  zoomAt,
} from './geometry'

const { atlas, workflows, artifact } = createAtlasData()
const city = createCity(atlas)
const playback = {
  status: 'animating',
  index: 0,
  completedCount: 0,
  token: 'one',
  busy: true,
  reduced: false,
  measure: vi.fn(),
  finish: vi.fn(),
} as unknown as WorkflowPlayback
it('preserves canonical identities, stable geography and equal decorative heights across all tours', () => {
  const initial = [...atlas.layout.places].map(([id, p]) => [
    id,
    building(p.box),
  ])
  for (const workflow of [undefined, ...workflows]) {
    const graph = workflow && projectWorkflow(workflow, architecture)
    const scene = atlasScene(atlas, graph, playback, 'shell', vi.fn(), artifact)
    expect(scene.components).toHaveLength(15)
    expect(scene.edges.map((e) => e.id).sort()).toEqual(
      (graph?.edges.map((e) => e.id) ?? []).sort(),
    )
    for (const n of scene.components)
      expect(n.data.component).toBe(architecture.components.get(n.id))
    expect(
      [...atlas.layout.places].map(([id, p]) => [id, building(p.box)]),
    ).toEqual(initial)
    expect(
      new Set(
        [...atlas.layout.places.values()].map((p) => building(p.box).height),
      ),
    ).toEqual(new Set([BUILDING_HEIGHT]))
  }
})
it('projects every route endpoint onto the roof plane without reversing directed relationships or parallel lanes', () => {
  for (const workflow of workflows) {
    const scene = atlasScene(
      atlas,
      projectWorkflow(workflow, architecture),
      playback,
      undefined,
      vi.fn(),
    )
    for (const edge of scene.edges) {
      const projected = projectEdge(edge, city),
        d = edge.data!,
        result = projected.data!
      expect(projected.id).toBe(edge.id)
      expect([
        projected.source,
        projected.target,
        result.backwards,
        result.kind,
        result.signal,
      ]).toEqual([edge.source, edge.target, d.backwards, d.kind, d.signal])
      const start = city.buildings.get(edge.source)!.ports.out,
        end = city.buildings.get(edge.target)!.ports.in
      expect(result.route![0]).toEqual([start.x, start.y])
      expect(result.route!.at(-1)).toEqual([end.x, end.y])
      expect(result.route!.every((p) => p.every(Number.isFinite))).toBe(true)
    }
  }
})
it('gates inactive signal and arrival callbacks while preserving selection and artifact frames', () => {
  const graph = projectWorkflow(workflows[0], architecture)
  const live = atlasScene(
      atlas,
      graph,
      playback,
      'shell',
      vi.fn(),
      artifact,
      true,
    ),
    hidden = atlasScene(
      atlas,
      graph,
      playback,
      'shell',
      vi.fn(),
      artifact,
      false,
    )
  expect(live.edges.filter((e) => e.data?.signal)).toHaveLength(1)
  expect(hidden.edges.some((e) => projectEdge(e, city).data?.signal)).toBe(
    false,
  )
  expect(
    hidden.components.some((n) => n.data.interactive || n.data.arriving),
  ).toBe(false)
  expect(
    hidden.components.map((n) => [n.id, n.data.markers, n.data.selected]),
  ).toEqual(live.components.map((n) => [n.id, n.data.markers, n.data.selected]))
})
it('zooms about a stationary pointer, clamps extremes and keeps default labels legible', () => {
  const view = overview(atlas, { width: 390, height: 350 }),
    pointer = { x: 180, y: 100 },
    next = zoomAt(view, pointer, 1.3)
  expect(next.zoom).toBeGreaterThanOrEqual(0.72)
  expect((pointer.x - next.x) / next.zoom).toBeCloseTo(
    (pointer.x - view.x) / view.zoom,
  )
  expect((pointer.y - next.y) / next.zoom).toBeCloseTo(
    (pointer.y - view.y) / view.zoom,
  )
  expect(zoomAt(view, pointer, 100).zoom).toBe(1.8)
  expect(zoomAt(view, pointer, 0.001).zoom).toBe(0.3)
})
it('uses a balanced orthographic projection and compact cubic proportions', () => {
  const x = project(100, 0),
    y = project(0, 100)
  expect(x.x).toBeCloseTo(-y.x)
  expect(x.y).toBe(y.y)
  expect(Math.hypot(x.x, x.y)).toBeCloseTo(Math.hypot(y.x, y.y))
  for (const p of atlas.layout.places.values()) {
    const box = footprint(p.box),
      b = building(box)
    expect(box.width).toBeLessThan(p.box.width)
    expect(b.height / box.width).toBeGreaterThan(0.8)
    for (let i = 0; i < 4; i++)
      expect(b.base[i].y - b.roof[i].y).toBe(BUILDING_HEIGHT)
  }
})
it('derives districts, footprints and deterministic center-depth order solely from the atlas', () => {
  expect(createCity(atlas)).toEqual(city)
  const reversed = {
    ...atlas,
    layout: {
      ...atlas.layout,
      places: new Map([...atlas.layout.places].reverse()),
    },
  }
  expect(createCity(reversed).ordered).toEqual(city.ordered)
  expect(city.ordered).toHaveLength(15)
  for (let i = 1; i < city.ordered.length; i++)
    expect(city.buildings.get(city.ordered[i])!.depth).toBeGreaterThanOrEqual(
      city.buildings.get(city.ordered[i - 1])!.depth,
    )
  for (const group of atlas.groups) {
    const district = city.districts.find((d) => d.id === group.id)!
    for (const id of group.members) {
      const b = city.buildings.get(id)!.box
      expect(b.x).toBeGreaterThan(district.box.x)
      expect(b.y).toBeGreaterThan(district.box.y)
      expect(b.x + b.width).toBeLessThan(district.box.x + district.box.width)
      expect(b.y + b.height).toBeLessThan(district.box.y + district.box.height)
    }
  }
})
it('frames roofs, platform depth, reserved labels, markers and the entire authored route union', () => {
  const b = sceneBounds(atlas, city),
    inside = (x: number, y: number) => {
      expect(x).toBeGreaterThanOrEqual(b.x - 0.001)
      expect(x).toBeLessThanOrEqual(b.x + b.width + 0.001)
      expect(y).toBeGreaterThanOrEqual(b.y - 0.001)
      expect(y).toBeLessThanOrEqual(b.y + b.height + 0.001)
    }
  for (const shape of city.buildings.values()) {
    for (const p of [...shape.base, ...shape.roof, shape.label, shape.marker])
      inside(p.x, p.y)
    inside(shape.marker.x - 102, shape.marker.y)
    inside(shape.marker.x + 102, shape.marker.y + 28)
  }
  for (const workflow of workflows)
    for (const edge of atlasScene(
      atlas,
      projectWorkflow(workflow, architecture),
      playback,
      undefined,
      vi.fn(),
    ).edges)
      for (const [x, y] of projectEdge(edge, city).data!.route!) inside(x, y)
  const size = { width: 1136, height: 760 },
    view = overview(atlas, size, city)
  expect(b.x * view.zoom + view.x).toBeGreaterThanOrEqual(0)
  expect((b.x + b.width) * view.zoom + view.x).toBeLessThanOrEqual(size.width)
  expect(b.y * view.zoom + view.y).toBeGreaterThanOrEqual(0)
  expect((b.y + b.height) * view.zoom + view.y).toBeLessThanOrEqual(size.height)
})
it('detours around names and all artifact frames without moving roof anchors or reversing paths', () => {
  for (const workflow of workflows) {
    const timeline =
        workflow.id === artifact?.tour.workflow ? artifact : undefined,
      boxes = annotationBoxes(atlas, city, timeline),
      route = annotationRouter(boxes),
      graph = projectWorkflow(workflow, architecture)
    for (const edge of atlasScene(atlas, graph, playback, undefined, vi.fn())
      .edges) {
      const original = projectEdge(edge, city).data!.route!,
        path = route(original)
      expect(path[0]).toEqual(original[0])
      expect(path.at(-1)).toEqual(original.at(-1))
      for (let i = 1; i < path.length; i++)
        for (const box of boxes)
          expect(intersectsAnnotation(path[i - 1], path[i], box), edge.id).toBe(
            false,
          )
    }
  }
})
