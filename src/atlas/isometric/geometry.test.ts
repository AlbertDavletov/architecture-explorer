import { expect, it, vi } from 'vitest'
import { createAtlasData } from '../data'
import { architecture } from '../../model/architecture'
import { projectWorkflow } from '../../workflow-explorer/projection'
import { atlasScene } from '../scene'
import { annotationBoxes } from './annotations'
import { cityCurves, inBox, inPolygon } from './curves'
import type { WorkflowPlayback } from '../../workflows/useWorkflow'
import {
  BUILDING_HEIGHT,
  building,
  convexHull,
  boundsOf,
  createCity,
  sceneBounds,
  footprint,
  overview,
  project,
  zoomAt,
} from './geometry'

const { atlas, workflows, artifact } = createAtlasData()
const city = createCity(atlas)
const curves = cityCurves(atlas, city, artifact)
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
it('attaches curves to actual roof anchors and preserves directed edge identity', () => {
  for (const workflow of workflows) {
    const scene = atlasScene(
      atlas,
      projectWorkflow(workflow, architecture),
      playback,
      undefined,
      vi.fn(),
    )
    for (const edge of scene.edges) {
      const curve = curves.get(edge.id)!
      expect(city.buildings.get(edge.source)!.roof).toContainEqual(curve.start)
      expect(city.buildings.get(edge.target)!.roof).toContainEqual(curve.end)
      expect(curve.samples[0]).toEqual(curve.start)
      expect(curve.samples.at(-1)).toEqual(curve.end)
      expect(curve.path).toMatch(/[QC]/)
      expect(curve.path).not.toContain('L')
      expect(
        curve.samples.every(
          (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
        ),
      ).toBe(true)
      const relation = JSON.parse(edge.id)
      expect(
        edge.data!.backwards
          ? [edge.target, edge.data!.kind, edge.source]
          : [edge.source, edge.data!.kind, edge.target],
      ).toEqual(relation)
    }
  }
  expect(new Set([...curves.values()].map((c) => c.path)).size).toBe(
    curves.size,
  )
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
  expect(hidden.edges.some((e) => e.data?.signal)).toBe(false)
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
  expect(zoomAt(view, pointer, 0.001).zoom).toBe(0.05)
})
it('uses a balanced orthographic projection and compact cubic proportions', () => {
  const x = project(100, 0),
    y = project(0, 100)
  expect(x.x).toBeCloseTo(-y.x)
  expect(x.y).toBe(y.y)
  expect(Math.hypot(x.x, x.y)).toBeCloseTo(Math.hypot(y.x, y.y))
  for (const p of atlas.layout.places.values()) {
    const box = footprint({ x: p.box.x, y: p.box.y }),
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
      for (const p of city.buildings.get(id)!.base)
        expect(inPolygon(p, district.platform)).toBe(true)
    }
  }
})
it('frames roofs, platform depth, reserved labels, markers and the entire authored route union', () => {
  const b = sceneBounds(atlas, city, curves),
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
      for (const { x, y } of curves.get(edge.id)!.samples) inside(x, y)
  const size = { width: 1136, height: 760 },
    view = overview(atlas, size, city, true, curves)
  expect(b.x * view.zoom + view.x).toBeGreaterThanOrEqual(0)
  expect((b.x + b.width) * view.zoom + view.x).toBeLessThanOrEqual(size.width)
  expect(b.y * view.zoom + view.y).toBeGreaterThanOrEqual(0)
  expect((b.y + b.height) * view.zoom + view.y).toBeLessThanOrEqual(size.height)
})
it('keeps every sampled curve clear of labels, all artifact frames and unrelated silhouettes', () => {
  const boxes = annotationBoxes(atlas, city, artifact),
    collisions: string[] = [],
    silhouettes = [...city.buildings].map(([id, b]) => ({
      id,
      shape: convexHull([...b.base, ...b.roof]),
    }))
  for (const edge of atlas.layout.edges) {
    const curve = curves.get(edge.id)!
    if (curve.samples.some((p) => boxes.some((b) => inBox(p, b, 0))))
      collisions.push(`${edge.id}: annotation`)
    for (const b of silhouettes)
      if (
        b.id !== edge.source &&
        b.id !== edge.target &&
        curve.samples.some((p) => inPolygon(p, b.shape))
      )
        collisions.push(`${edge.id}: ${b.id}`)
  }
  expect(collisions).toEqual([])
})
it('separates projected platforms, silhouettes, names, district titles and reserved artifact slots', () => {
  const overlap = (
    a: { x: number; y: number; width: number; height: number },
    b: typeof a,
  ) =>
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  const platforms = city.districts.map((d) => boundsOf(d.platform))
  for (let i = 0; i < platforms.length; i++)
    for (const b of platforms.slice(i + 1))
      expect(overlap(platforms[i], b)).toBe(false)
  const boxes = annotationBoxes(atlas, city, artifact)
  for (let i = 0; i < boxes.length; i++)
    for (const b of boxes.slice(i + 1)) expect(overlap(boxes[i], b)).toBe(false)
  for (const [id, b] of city.buildings)
    for (const [other, c] of city.buildings)
      if (id !== other) {
        const silhouette = boundsOf([...b.base, ...b.roof])
        expect(overlap(silhouette, boundsOf([...c.base, ...c.roof]))).toBe(
          false,
        )
        expect(overlap(b.nameBox, boundsOf([...c.base, ...c.roof]))).toBe(false)
      }
})
it('ignores 2D coordinate changes and map insertion order', () => {
  const moved = {
    ...atlas,
    layout: {
      ...atlas.layout,
      places: new Map(
        [...atlas.layout.places]
          .reverse()
          .map(([id, p]) => [
            id,
            { ...p, box: { ...p.box, x: p.box.x + 9999 } },
          ]),
      ),
    },
  }
  expect(createCity(moved)).toEqual(city)
})
it('fits the full curve and annotation union in a narrow Inspector viewport on demand', () => {
  const size = { width: 390, height: 550 },
    b = sceneBounds(atlas, city, curves),
    view = overview(atlas, size, city, true, curves)
  expect(b.x * view.zoom + view.x).toBeGreaterThanOrEqual(20)
  expect((b.x + b.width) * view.zoom + view.x).toBeLessThanOrEqual(
    size.width - 20,
  )
  expect(b.y * view.zoom + view.y).toBeGreaterThanOrEqual(20)
  expect((b.y + b.height) * view.zoom + view.y).toBeLessThanOrEqual(
    size.height - 20,
  )
})
