import type { ArchitectureModel, Workflow } from '../workflows/model'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import { projectWorkflow } from '../workflow-explorer/projection'
import type { Place, Size } from '../graph/layout'
import { routedLayout } from '../workflow-explorer/layout'

// Presentation membership is separate from identity; these are not threads.
export const regions = [
  {
    id: 'client',
    name: 'Client application',
    context: 'Web workspace',
    x: 0,
    y: 0,
    columns: 1,
    members: ['shell'],
  },
  {
    id: 'editor',
    name: 'Editor subsystems',
    context: 'Working document',
    x: 0,
    y: 224,
    columns: 2,
    members: ['ui', 'authoring', 'rendering', 'document-state', 'history'],
  },
  {
    id: 'services',
    name: 'Application services',
    context: 'Requests & documents',
    x: 584,
    y: 0,
    columns: 1,
    members: ['gateway', 'document-service'],
  },
  {
    id: 'assets',
    name: 'Asset services',
    context: 'Images & previews',
    x: 888,
    y: 0,
    columns: 1,
    members: ['uploads', 'processing', 'catalog'],
  },
  {
    id: 'storage',
    name: 'Storage',
    context: 'Saved models & files',
    x: 584,
    y: 392,
    columns: 1,
    members: ['records', 'files'],
  },
  {
    id: 'collaboration',
    name: 'Collaboration',
    context: 'Sessions & notifications',
    x: 888,
    y: 560,
    columns: 1,
    members: ['sessions', 'notifications'],
  },
] as const
export const ATLAS_CARD = { width: 208, height: 96 }
export function createAtlas(model: ArchitectureModel, workflows: Workflow[]) {
  const places = new Map<string, Place>(),
    membership = new Map<string, string>()
  const groups = regions.map((region) => {
    region.members.forEach((id, i) => {
      if (!model.components.has(id))
        throw new Error(`Atlas component is unavailable: ${id}`)
      if (membership.has(id))
        throw new Error(`Duplicate atlas membership: ${id}`)
      membership.set(id, region.name)
      const box = {
        x: region.x + 24 + (i % region.columns) * 280,
        y: region.y + 72 + Math.floor(i / region.columns) * 168,
        ...ATLAS_CARD,
      }
      places.set(id, { box, inside: box, scale: 1, childScale: 1 })
    })
    const rows = Math.ceil(region.members.length / region.columns)
    return {
      ...region,
      width: 48 + region.columns * 208 + (region.columns - 1) * 72,
      height: 72 + rows * 96 + (rows - 1) * 72 + 24,
    }
  })
  for (const workflow of workflows)
    for (const node of projectWorkflow(workflow, model).nodes)
      if (!places.has(node.id))
        throw new Error(`Workflow participant missing from atlas: ${node.id}`)
  const graph: WorkflowGraph = {
    nodes: [...places.keys()].map((id) => ({
      id,
      component: model.components.get(id)!,
      context: model
        .ancestry(id)
        .slice(0, -1)
        .map((c) => c.name)
        .join(' / '),
    })),
    edges: [
      ...new Map(
        model.relationships
          .filter((r) => places.has(r.from) && places.has(r.to))
          .map((r) => {
            const id = JSON.stringify([r.from, r.kind, r.to])
            return [id, { ...r, id }]
          }),
      ).values(),
    ],
    steps: [],
  }
  const layout = routedLayout(graph, places)
  const x = Math.min(layout.bounds.x, ...groups.map((g) => g.x)),
    y = Math.min(layout.bounds.y, ...groups.map((g) => g.y))
  const bounds = {
    x,
    y,
    width:
      Math.max(
        layout.bounds.x + layout.bounds.width,
        ...groups.map((g) => g.x + g.width),
      ) - x,
    height:
      Math.max(
        layout.bounds.y + layout.bounds.height,
        ...groups.map((g) => g.y + g.height),
      ) - y,
  }
  return { graph, layout: { ...layout, bounds }, groups, membership }
}
export type Atlas = ReturnType<typeof createAtlas>
export function atlasViewport(atlas: Atlas, size: Size) {
  const b = atlas.layout.bounds,
    zoom = Math.max(
      0.72,
      Math.min(1, (size.width - 64) / b.width, (size.height - 96) / b.height),
    )
  return {
    zoom,
    x:
      b.width * zoom > size.width - 64
        ? 32 - b.x * zoom
        : size.width / 2 - (b.x + b.width / 2) * zoom,
    y:
      b.height * zoom > size.height - 96
        ? 56 - b.y * zoom
        : (size.height - 24) / 2 - (b.y + b.height / 2) * zoom,
  }
}
