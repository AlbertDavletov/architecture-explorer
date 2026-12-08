import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { createAtlas } from './model'
import uploadArtifact from './artifacts/upload-image.json'
import { compileArtifactTour, type ArtifactTimeline } from './artifacts/model'

// Optional artifact diagnostics must never discard a valid architecture/tour.
export function createAtlasData(artifactMetadata: unknown = uploadArtifact) {
  const workflows = createWorkflowCatalog(architecture)
  const atlas = createAtlas(architecture, workflows)
  let artifact: ArtifactTimeline | undefined, artifactError: string | undefined
  try {
    artifact = compileArtifactTour(
      artifactMetadata,
      workflows.find((w) => w.id === 'upload-image')!,
      architecture,
    )
  } catch (error) {
    artifactError = `Image artifact visualization unavailable: ${error instanceof Error ? error.message : String(error)}`
  }
  return { workflows, atlas, artifact, artifactError }
}
