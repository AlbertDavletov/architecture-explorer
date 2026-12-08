import { expect, it } from 'vitest'
import { architecture } from '../../model/architecture'
import { createWorkflowCatalog } from '../../workflows/catalog'
import { compileArtifactTour, artifactFrame } from './model'
import { artifactMarkers } from './markers'
import fixture from './upload-image.json'
const workflow = createWorkflowCatalog(architecture).find(
  (w) => w.id === 'upload-image',
)!
it('projects every completed frame location exactly once without altering canonical data', () => {
  const timeline = compileArtifactTour(fixture, workflow, architecture)
  for (let i = 0; i <= workflow.steps.length; i++) {
    const markers = artifactMarkers(timeline, i)
    expect(
      [...markers]
        .flatMap(([component, values]) =>
          values.map((v) => [v.id, component, v.representation, v.form]),
        )
        .sort(),
    ).toEqual(
      artifactFrame(timeline, i)
        .locations.map((l) => [l.id, l.component, l.representation, l.form])
        .sort(),
    )
  }
})
it('removes a marker only after an explicitly authored transfer and never calls it a copy', () => {
  const data = structuredClone(fixture)
  data.effects[0].operation = 'transfer'
  data.effects[0].retainSource = false
  const timeline = compileArtifactTour(data, workflow, architecture)
  expect(artifactMarkers(timeline, 1).has('shell')).toBe(true)
  const after = artifactMarkers(timeline, 2)
  expect(after.has('shell')).toBe(false)
  expect(after.get('uploads')?.[0].label).toBe('Original image')
  expect(artifactMarkers(undefined, 4).size).toBe(0)
})
