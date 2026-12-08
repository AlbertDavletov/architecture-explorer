import { expect, it, vi } from 'vitest'
import { createAtlasData } from '../data'
import { architecture } from '../../model/architecture'
import { projectWorkflow } from '../../workflow-explorer/projection'
import { atlasScene } from '../scene'
import type { WorkflowPlayback } from '../../workflows/useWorkflow'
import {
  BUILDING_HEIGHT,
  building,
  overview,
  project,
  projectEdge,
  zoomAt,
} from './geometry'

const { atlas, workflows, artifact } = createAtlasData()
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
      const projected = projectEdge(edge),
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
      for (const i of [0, d.route!.length - 1]) {
        const [x, y] = d.route![i],
          p = project(x + d.origin.x, y + d.origin.y, BUILDING_HEIGHT)
        expect(result.route![i]).toEqual([p.x, p.y])
      }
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
  expect(hidden.edges.some((e) => projectEdge(e).data?.signal)).toBe(false)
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
