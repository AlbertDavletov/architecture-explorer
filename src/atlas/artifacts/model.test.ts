import { expect, it } from 'vitest'
import { architecture } from '../../model/architecture'
import { createWorkflowCatalog } from '../../workflows/catalog'
import fixture from './upload-image.json'
import { artifactFrame, compileArtifactTour, type ArtifactTour } from './model'

const workflow = createWorkflowCatalog(architecture).find(
  (w) => w.id === 'upload-image',
)!
const compile = (value: unknown = fixture) =>
  compileArtifactTour(value, workflow, architecture)
const editable = () => structuredClone(fixture) as ArtifactTour
it('derives explicit image states from completed steps without mutating authored data', () => {
  const before = JSON.stringify(fixture),
    timeline = compile()
  expect(artifactFrame(timeline, 0).locations.map((l) => l.id)).toEqual([
    'original',
  ])
  expect(artifactFrame(timeline, 1)).toEqual(artifactFrame(timeline, 0))
  expect(artifactFrame(timeline, 2).locations.map((l) => l.id)).toEqual([
    'original',
    'uploaded',
  ])
  const preview = artifactFrame(timeline, 3)
  expect(preview.locations.map((l) => l.id)).toEqual([
    'original',
    'uploaded',
    'preview',
  ])
  expect(preview.locations[2]).toMatchObject({
    component: 'processing',
    representation: 'Preview',
    form: 'content',
  })
  expect(artifactFrame(timeline, 4).locations[3]).toMatchObject({
    component: 'catalog',
    representation: 'Preview',
    form: 'reference',
  })
  expect(artifactFrame(timeline, 5).locations[4]).toMatchObject({
    component: 'shell',
    representation: 'Preview',
    form: 'content',
  })
  expect(artifactFrame(timeline, 5).locations[0]).toEqual(
    artifactFrame(timeline, 0).locations[0],
  )
  expect(JSON.stringify(fixture)).toBe(before)
})
it('applies transfer, store and create only when explicitly authored', () => {
  const data = editable()
  data.effects = [
    {
      step: 'request',
      operation: 'create',
      result: {
        id: 'ticket',
        component: 'gateway',
        representation: 'Upload ticket',
      },
      explanation: 'Create ticket.',
    },
    {
      step: 'transfer',
      operation: 'transfer',
      source: 'original',
      retainSource: false,
      result: {
        id: 'moved',
        component: 'uploads',
        representation: 'Original image',
      },
      explanation: 'Move original.',
    },
    {
      step: 'process',
      operation: 'store',
      source: 'moved',
      retainSource: false,
      result: {
        id: 'stored',
        component: 'uploads',
        representation: 'Original image',
      },
      explanation: 'Store original.',
    },
  ]
  const timeline = compile(data)
  expect(artifactFrame(timeline, 1).locations.map((l) => l.id)).toEqual([
    'original',
    'ticket',
  ])
  expect(artifactFrame(timeline, 2).locations.map((l) => l.id)).toEqual([
    'ticket',
    'moved',
  ])
  expect(artifactFrame(timeline, 3).locations[1]).toMatchObject({
    id: 'stored',
    stored: true,
    form: 'content',
  })
})
it.each([
  (d: ArtifactTour) => {
    d.workflow = 'open-document'
  },
  (d: ArtifactTour) => {
    d.initial[0].component = 'nonexistent'
  },
  (d: ArtifactTour) => {
    d.effects[0].step = 'not-a-step'
  },
  (d: ArtifactTour) => {
    d.effects[1].step = d.effects[0].step
  },
  (d: ArtifactTour) => {
    d.effects[0].source = 'preview'
  },
  (d: ArtifactTour) => {
    d.effects[0].result.id = 'original'
  },
  (d: ArtifactTour) => {
    delete d.effects[0].retainSource
  },
  (d: ArtifactTour) => {
    d.effects[0].retainSource = false
  },
  (d: ArtifactTour) => {
    d.effects[0].result.representation = 'Invented transformation'
  },
  (d: ArtifactTour) => {
    d.effects[1].result.representation = 'Original image'
  },
  (d: ArtifactTour) => {
    d.effects[0].result.component = 'files'
  },
  (d: ArtifactTour) => {
    d.effects[3].source = 'catalog-reference'
  },
])('rejects inconsistent artifact authorship (%#)', (change) => {
  const data = editable()
  change(data)
  expect(() => compile(data)).toThrow()
})
it('follows workflow order and never derives lifecycle semantics from signal colors', () => {
  const data = editable()
  data.effects.reverse()
  const timeline = compile(data)
  const recolored = {
    ...workflow,
    steps: workflow.steps.map((s) => ({ ...s, kind: 'request' as const })),
  }
  expect(compileArtifactTour(data, recolored, architecture).frames).toEqual(
    timeline.frames,
  )
  expect(timeline.frames).toEqual(compile().frames)
})
it('resets by completion count without retaining state from a previous run', () => {
  const timeline = compile()
  expect(artifactFrame(timeline, 5).locations).toHaveLength(5)
  for (const count of [0, -1, NaN])
    expect(artifactFrame(timeline, count).locations).toHaveLength(1)
  expect(artifactFrame(timeline, 2).locations).toHaveLength(2)
  expect(artifactFrame(timeline, 100)).toBe(artifactFrame(timeline, 5))
})
