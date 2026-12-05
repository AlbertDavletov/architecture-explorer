import type { Component, SignalKind } from '../model/architecture'
import {
  parseWorkflow,
  type ArchitectureModel,
  type Workflow,
  type WorkflowStep,
} from '../workflows/model'
import { projectInteraction } from '../workflows/projection'

export interface WorkflowGraph {
  nodes: { id: string; component: Component; context: string }[]
  edges: { id: string; from: string; to: string; kind: SignalKind }[]
  steps: (WorkflowStep & { edgeId: string })[]
}

export function projectWorkflow(
  workflow: Workflow,
  model: ArchitectureModel,
): WorkflowGraph {
  parseWorkflow(workflow, model)
  const nodes = new Map<string, WorkflowGraph['nodes'][number]>()
  const edges = new Map<string, WorkflowGraph['edges'][number]>()
  const steps = workflow.steps.map((step) => {
    const interaction = projectInteraction(step, model)
    if (interaction.status !== 'visible')
      throw new Error('Unable to project workflow interaction.')
    for (const id of [step.from, step.to]) {
      if (!nodes.has(id))
        nodes.set(id, {
          id,
          component: model.components.get(id)!,
          context:
            model
              .ancestry(id)
              .slice(0, -1)
              .map((c) => c.name)
              .join(' / ') || 'System',
        })
    }
    edges.set(interaction.edgeId, {
      id: interaction.edgeId,
      from: step.from,
      to: step.to,
      kind: step.kind,
    })
    return { ...step, edgeId: interaction.edgeId }
  })
  return { nodes: [...nodes.values()], edges: [...edges.values()], steps }
}
