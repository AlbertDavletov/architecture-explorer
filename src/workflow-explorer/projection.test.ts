import { expect, it } from 'vitest'
import { architecture, createArchitecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { projectWorkflow } from './projection'
import { layoutWorkflow, workflowViewport } from './layout'
import { intersectsInterior } from '../graph/routing.test-utils'

const workflows = createWorkflowCatalog(architecture)
it.each(workflows)(
  'projects every exact participant of $name, without parents or unrelated edges',
  (workflow) => {
    const before = JSON.stringify(workflow)
    const graph = projectWorkflow(workflow, architecture)
    expect(graph.nodes.map((n) => n.id)).toEqual([
      ...new Set(workflow.steps.flatMap((s) => [s.from, s.to])),
    ])
    expect(graph.steps.map((s) => s.id)).toEqual(
      workflow.steps.map((s) => s.id),
    )
    expect(
      graph.nodes.some((n) => n.id === 'clients' || n.id === 'cloud'),
    ).toBe(false)
    expect(graph.edges).toHaveLength(
      new Set(graph.steps.map((s) => s.edgeId)).size,
    )
    for (const step of graph.steps)
      expect(graph.edges.find((e) => e.id === step.edgeId)).toMatchObject({
        from: step.from,
        to: step.to,
        kind: step.kind,
      })
    expect(JSON.stringify(workflow)).toBe(before)
  },
)
it('deduplicates repeated interactions but keeps independent ordered steps', () => {
  const w = workflows[0]
  const graph = projectWorkflow(
    { ...w, steps: [w.steps[0], { ...w.steps[0], id: 'again' }] },
    architecture,
  )
  expect(graph.nodes.map((n) => n.id)).toEqual(['shell', 'gateway'])
  expect(graph.edges).toHaveLength(1)
  expect(graph.steps.map((s) => s.id)).toEqual(['request', 'again'])
  expect(graph.steps[0].edgeId).toBe(graph.steps[1].edgeId)
})
it('keeps an explicitly authored parent and its child as separate participants', () => {
  const step = {
    id: 'nested',
    from: 'rendering',
    to: 'compositor',
    kind: 'data' as const,
  }
  const model = createArchitecture({
    components: [...architecture.components.values()],
    relationships: [...architecture.relationships, step],
  })
  const graph = projectWorkflow({ ...workflows[0], steps: [step] }, model)
  expect(graph.nodes.map((n) => n.id)).toEqual(['rendering', 'compositor'])
  expect(graph.edges).toHaveLength(1)
  expect(graph.nodes[1].context).toBe('Clients / Web app / Editor / Rendering')
})
it.each([
  { from: 'missing' },
  { to: 'missing' },
  { kind: 'event' as const },
  { from: 'gateway', to: 'shell' },
])('rejects invalid interactions: %j', (change) => {
  expect(() =>
    projectWorkflow(
      { ...workflows[0], steps: [{ ...workflows[0].steps[0], ...change }] },
      architecture,
    ),
  ).toThrow()
})
it.each(workflows)(
  'lays out mixed-depth $name deterministically without card intersections',
  (workflow) => {
    const graph = projectWorkflow(workflow, architecture)
    for (const compact of [false, true]) {
      const layout = layoutWorkflow(graph, compact)
      expect(layoutWorkflow(graph, compact)).toEqual(layout)
      const boxes = [...layout.places.values()].map((p) => p.box)
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => {
          expect(
            a.x + a.width + 60 <= b.x ||
              b.x + b.width + 60 <= a.x ||
              a.y + a.height + 60 <= b.y ||
              b.y + b.height + 60 <= a.y,
          ).toBe(true)
        }),
      )
      for (const edge of layout.edges) {
        const points = edge.route.map(([x, y]) => [
          edge.origin.x + x,
          edge.origin.y + y,
        ])
        for (let i = 1; i < points.length; i++)
          for (const box of boxes)
            expect(intersectsInterior(points[i - 1], points[i], box)).toBe(
              false,
            )
      }
      const view = workflowViewport(layout.bounds, {
        width: compact ? 320 : 1024,
        height: compact ? 220 : 768,
      })
      expect(Object.values(view).every(Number.isFinite)).toBe(true)
      expect(view.zoom).toBeGreaterThanOrEqual(0.72)
    }
  },
)
it('separates reverse directions and does not confuse typed parallel edges', () => {
  const graph = projectWorkflow(workflows[1], architecture)
  const layout = layoutWorkflow(graph, false)
  const forward = layout.edges.find(
    (e) => e.from === 'document-service' && e.to === 'records',
  )!
  const reverse = layout.edges.find(
    (e) => e.from === 'records' && e.to === 'document-service',
  )!
  expect(forward.backwards).not.toBe(reverse.backwards)
  expect(forward.route).not.toEqual(reverse.route)
})
