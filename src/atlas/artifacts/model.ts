import type { ArchitectureModel, Workflow } from '../../workflows/model'

export const operations = [
  'create',
  'transfer',
  'copy',
  'transform',
  'store',
  'reference',
] as const
export type ArtifactOperation = (typeof operations)[number]
// One logical artifact, several explicitly authored representations/locations.
export interface ArtifactLocation {
  id: string
  component: string
  representation: string
}
export interface ArtifactEffect {
  step: string
  operation: ArtifactOperation
  source?: string
  retainSource?: boolean
  result: ArtifactLocation
  explanation: string
}
export interface ArtifactTour {
  workflow: string
  artifact: { id: string; name: string }
  initial: ArtifactLocation[]
  explanation: string
  effects: ArtifactEffect[]
}
export interface LocatedArtifact extends ArtifactLocation {
  form: 'content' | 'reference'
  stored: boolean
}
export interface ArtifactFrame {
  locations: LocatedArtifact[]
  effect?: ArtifactEffect
}
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0
const location = (v: unknown): v is ArtifactLocation =>
  record(v) && text(v.id) && text(v.component) && text(v.representation)

function apply(
  locations: LocatedArtifact[],
  effect: ArtifactEffect,
): LocatedArtifact[] {
  const source = locations.find((l) => l.id === effect.source)
  if (effect.operation === 'create') {
    if (effect.source !== undefined || effect.retainSource !== undefined)
      throw Error('Create cannot consume a source.')
  } else {
    if (!source || typeof effect.retainSource !== 'boolean')
      throw Error('Artifact source or explicit retention is missing.')
    if (
      ['copy', 'reference'].includes(effect.operation) &&
      !effect.retainSource
    )
      throw Error('Copy and reference must retain their source.')
    if (effect.operation === 'transfer' && effect.retainSource)
      throw Error('Use copy when the transfer retains its source.')
    if (effect.operation !== 'reference' && source.form === 'reference')
      throw Error('A reference is not transferable content.')
    if (
      effect.operation !== 'transform' &&
      effect.result.representation !== source.representation
    )
      throw Error('Only transform can change a representation.')
    if (
      effect.operation === 'transform' &&
      effect.result.representation === source.representation
    )
      throw Error('Transform needs a new representation.')
  }
  return [
    ...locations.filter(
      (l) => effect.retainSource !== false || l.id !== effect.source,
    ),
    {
      ...effect.result,
      form: effect.operation === 'reference' ? 'reference' : 'content',
      stored: effect.operation === 'store',
    },
  ]
}

// Validate optional JSON once, then compile a frame for each completed step.
// Playback owns completion/cancellation; artifact state has no timers or callbacks.
export function compileArtifactTour(
  value: unknown,
  workflow: Workflow,
  model: ArchitectureModel,
) {
  if (
    !record(value) ||
    value.workflow !== workflow.id ||
    !record(value.artifact) ||
    !text(value.artifact.id) ||
    !text(value.artifact.name) ||
    !text(value.explanation) ||
    !Array.isArray(value.initial) ||
    !value.initial.length ||
    !value.initial.every(location) ||
    !Array.isArray(value.effects)
  )
    throw Error('Invalid artifact tour header or initial locations.')
  for (const e of value.effects) {
    if (
      !record(e) ||
      !text(e.step) ||
      !operations.includes(e.operation as ArtifactOperation) ||
      !location(e.result) ||
      !text(e.explanation) ||
      (e.source !== undefined && !text(e.source))
    )
      throw Error('Invalid artifact effect.')
  }
  const tour = value as unknown as ArtifactTour
  const ids = new Set<string>(),
    steps = new Set<string>()
  for (const l of [...tour.initial, ...tour.effects.map((e) => e.result)]) {
    if (ids.has(l.id)) throw Error(`Duplicate artifact location: ${l.id}`)
    if (!model.components.has(l.component))
      throw Error(`Unknown artifact component: ${l.component}`)
    ids.add(l.id)
  }
  for (const e of tour.effects) {
    const step = workflow.steps.find((s) => s.id === e.step)
    if (!step || steps.has(e.step))
      throw Error(`Unknown or duplicate artifact step: ${e.step}`)
    if (e.result.component !== step.from && e.result.component !== step.to)
      throw Error(
        'Artifact result must belong to an authored step participant.',
      )
    steps.add(e.step)
  }
  const frames: ArtifactFrame[] = [
    {
      locations: tour.initial.map((l) => ({
        ...l,
        form: 'content',
        stored: false,
      })),
    },
  ]
  for (const step of workflow.steps) {
    const previous = frames[frames.length - 1],
      effect = tour.effects.find((e) => e.step === step.id)
    frames.push(
      effect
        ? { locations: apply(previous.locations, effect), effect }
        : previous,
    )
  }
  return { tour, frames }
}
export type ArtifactTimeline = ReturnType<typeof compileArtifactTour>
export function artifactFrame(
  timeline: ArtifactTimeline,
  completedCount: number,
) {
  const index = Number.isFinite(completedCount)
    ? Math.max(
        0,
        Math.min(timeline.frames.length - 1, Math.floor(completedCount)),
      )
    : 0
  return timeline.frames[index]
}
