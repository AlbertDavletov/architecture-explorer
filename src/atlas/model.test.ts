import { expect, it, vi } from 'vitest'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { projectWorkflow } from '../workflow-explorer/projection'
import { intersectsInterior } from '../graph/routing.test-utils'
import { createAtlas, atlasViewport } from './model'
import { atlasScene } from './scene'
import type { WorkflowPlayback } from '../workflows/useWorkflow'

const workflows = createWorkflowCatalog(architecture),
  atlas = createAtlas(architecture, workflows)
const playback = (status = 'preview', index = 0, completedCount = 0) =>
  ({
    status,
    index,
    completedCount,
    busy: status === 'animating',
    token: 'test',
    reduced: false,
    finish: vi.fn(),
    measure: vi.fn(),
  }) as unknown as WorkflowPlayback
it('uses one canonical component per ID, complete workflow union and stable authored groups', () => {
  expect(atlas.graph.nodes).toHaveLength(15)
  expect(new Set(atlas.graph.nodes.map((n) => n.id)).size).toBe(15)
  expect(atlas.groups).toHaveLength(6)
  expect(createAtlas(architecture, [...workflows].reverse())).toEqual(atlas)
  for (const w of workflows)
    for (const n of projectWorkflow(w, architecture).nodes)
      expect(atlas.layout.places.has(n.id)).toBe(true)
  for (const n of atlas.graph.nodes)
    expect(n.component).toBe(architecture.components.get(n.id))
  expect(atlas.layout.places.has('rendering')).toBe(true)
  expect(atlas.layout.places.has('compositor')).toBe(false)
})
it('routes complete segments outside every component and keeps groups disjoint', () => {
  for (const [id, a] of atlas.layout.places)
    for (const [other, b] of atlas.layout.places)
      if (id !== other)
        expect(
          a.box.x + a.box.width <= b.box.x ||
            b.box.x + b.box.width <= a.box.x ||
            a.box.y + a.box.height <= b.box.y ||
            b.box.y + b.box.height <= a.box.y,
        ).toBe(true)
  for (const edge of atlas.layout.edges) {
    const points = edge.route.map(([x, y]) => [
      x + edge.origin.x,
      y + edge.origin.y,
    ])
    for (let i = 1; i < points.length; i++)
      for (const p of atlas.layout.places.values())
        expect(intersectsInterior(points[i - 1], points[i], p.box)).toBe(false)
  }
  atlas.groups.forEach((a, i) =>
    atlas.groups
      .slice(i + 1)
      .forEach((b) =>
        expect(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
        ).toBe(true),
      ),
  )
})
it('keeps geography and all unrelated components when selecting every workflow and returning to overview', () => {
  const positions = atlasScene(
    atlas,
    undefined,
    playback(),
    undefined,
    vi.fn(),
  ).nodes.map((n) => [n.id, n.position])
  for (const w of [...workflows, undefined]) {
    const graph = w ? projectWorkflow(w, architecture) : undefined
    const scene = atlasScene(atlas, graph, playback(), undefined, vi.fn())
    expect(scene.edges.map((e) => e.id).sort()).toEqual(
      (graph?.edges.map((e) => e.id) ?? []).sort(),
    )
    expect(atlas.graph.edges).toHaveLength(25)
    expect(scene.nodes.map((n) => [n.id, n.position])).toEqual(positions)
    for (const edge of scene.edges)
      expect(edge.data!.emphasis === 'dimmed').toBe(
        !!graph && !graph.edges.some((e) => e.id === edge.id),
      )
    expect(scene.edges.some((e) => e.data?.signal)).toBe(false)
  }
})
it.each(workflows)(
  '$name highlights the exact directed edge, one signal and correct arrival without relayout',
  (w) => {
    const graph = projectWorkflow(w, architecture),
      positions = atlasScene(
        atlas,
        graph,
        playback(),
        undefined,
        vi.fn(),
      ).nodes.map((n) => n.position)
    graph.steps.forEach((step, index) => {
      const p = { ...playback('animating', index, index), arrival: undefined }
      const scene = atlasScene(atlas, graph, p, undefined, vi.fn())
      expect(
        scene.edges.filter((e) => e.data?.signal).map((e) => e.id),
      ).toEqual([step.edgeId])
      expect(
        scene.nodes
          .filter((n) => n.data.emphasis === 'current')
          .map((n) => n.id)
          .sort(),
      ).toEqual([step.from, step.to].sort())
      expect(scene.nodes.map((n) => n.position)).toEqual(positions)
      const done = atlasScene(
        atlas,
        graph,
        {
          ...playback('waiting', index, index + 1),
          arrival: { component: step.to },
        },
        undefined,
        vi.fn(),
      )
      expect(
        done.nodes.filter((n) => n.data.arriving).map((n) => n.id),
      ).toEqual([step.to])
      expect(done.edges.some((e) => e.data?.signal)).toBe(false)
    })
  },
)
it('frames deterministically without making small-screen cards unreadable', () => {
  for (const size of [
    { width: 1136, height: 836 },
    { width: 720, height: 704 },
    { width: 390, height: 480 },
  ]) {
    const a = atlasViewport(atlas, size)
    expect(atlasViewport(atlas, size)).toEqual(a)
    expect(a.zoom).toBeGreaterThanOrEqual(0.72)
    expect(Object.values(a).every(Number.isFinite)).toBe(true)
  }
})
it('keeps the first card inside a short mobile canvas below its separate caption', () => {
  const size = { width: 320, height: 137 },
    view = atlasViewport(atlas, size),
    box = atlas.layout.places.get('shell')!.box
  expect(view.y + box.y * view.zoom).toBeGreaterThanOrEqual(0)
  expect(view.y + (box.y + box.height) * view.zoom).toBeLessThanOrEqual(
    size.height,
  )
})
