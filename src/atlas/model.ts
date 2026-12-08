import type { ArchitectureModel, Workflow } from '../workflows/model'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import { projectWorkflow } from '../workflow-explorer/projection'
import type { Place, Size } from '../graph/layout'
import { routedLayout } from '../workflow-explorer/layout'

import fixture from './atlas.json'
import { parseAtlasConfig } from './config'

export const ATLAS_CARD = { width: 208, height: 96 }
export function createAtlas(
  model: ArchitectureModel,
  workflows: Workflow[],
  configuration: unknown = fixture,
) {
  const { regions, spacing } = parseAtlasConfig(configuration)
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
        x:
          region.x +
          spacing.paddingX +
          (i % region.columns) * (ATLAS_CARD.width + spacing.columnGap),
        y:
          region.y +
          spacing.paddingTop +
          Math.floor(i / region.columns) * (ATLAS_CARD.height + spacing.rowGap),
        ...ATLAS_CARD,
      }
      places.set(id, { box, inside: box, scale: 1, childScale: 1 })
    })
    const rows = Math.ceil(region.members.length / region.columns)
    return {
      ...region,
      context: region.description,
      width:
        2 * spacing.paddingX +
        region.columns * ATLAS_CARD.width +
        (region.columns - 1) * spacing.columnGap,
      height:
        spacing.paddingTop +
        rows * ATLAS_CARD.height +
        (rows - 1) * spacing.rowGap +
        spacing.paddingBottom,
    }
  })
  for (let i = 0; i < groups.length; i++)
    for (const other of groups.slice(i + 1)) {
      const a = groups[i]
      if (
        a.x < other.x + other.width &&
        a.x + a.width > other.x &&
        a.y < other.y + other.height &&
        a.y + a.height > other.y
      )
        throw Error(`Overlapping atlas regions: ${a.id}, ${other.id}`)
    }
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
  const entry = atlas.layout.places.values().next().value!.box
  // Frame the authored entry card on short screens without moving any nodes.
  const entryBottom = entry.y + entry.height - b.y
  return {
    zoom,
    x:
      b.width * zoom > size.width - 64
        ? 32 - b.x * zoom
        : size.width / 2 - (b.x + b.width / 2) * zoom,
    y:
      b.height * zoom > size.height - 96
        ? Math.min(56, size.height - entryBottom * zoom - 12) - b.y * zoom
        : (size.height - 24) / 2 - (b.y + b.height / 2) * zoom,
  }
}
