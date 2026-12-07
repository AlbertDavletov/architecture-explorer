import { expect, it } from 'vitest'
import { writeFileSync, mkdirSync } from 'node:fs'
import { architecture } from '../../src/model/architecture'
import { createWorkflowCatalog } from '../../src/workflows/catalog'
import { projectWorkflow } from '../../src/workflow-explorer/projection'
import { workflowViewport } from '../../src/workflow-explorer/layout'
import { layoutWorkflow as baseline } from './baseline'
import { flowPlaces, subsystemPlaces, routedLayout } from './candidates'
import { metrics } from './metrics'

it('compares the same authored graph under baseline, flow, and subsystem layouts', () => {
  const report = []
  for (const workflow of createWorkflowCatalog(architecture)) {
    const graph = projectWorkflow(workflow, architecture)
    const layouts = {
      baseline: baseline(graph, false),
      flow: routedLayout(graph, flowPlaces(graph, false)),
      subsystem: routedLayout(graph, subsystemPlaces(graph)),
    }
    for (const [strategy, layout] of Object.entries(layouts)) {
      expect([...layout.places.keys()].sort()).toEqual(
        graph.nodes.map((n) => n.id).sort(),
      )
      expect(layout.edges.map((e) => e.id)).toEqual(
        graph.edges.map((e) => e.id),
      )
      const measurement = metrics(layout)
      expect(measurement.nodeOverlap).toBe(0)
      expect(measurement.nodeIntersections).toBe(0)
      const viewport = workflowViewport(layout.bounds, {
        width: 1136,
        height: 842,
      })
      report.push({
        workflow: workflow.id,
        strategy,
        metrics: { ...measurement, zoom: viewport.zoom },
        viewport,
        nodes: [...layout.places].map(([id, p]) => ({ id, ...p.box })),
        edges: layout.edges,
      })
    }
  }
  if (process.env.LAYOUT_REPORT) {
    mkdirSync('artifacts.local/v1.1', { recursive: true })
    writeFileSync(
      'artifacts.local/v1.1/layouts.json',
      JSON.stringify(report, null, 2),
    )
    console.table(
      report.map(({ workflow, strategy, metrics }) => ({
        workflow,
        strategy,
        ...metrics,
      })),
    )
  }
})
