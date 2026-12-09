import type { Size } from '../graph/layout'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import type { Atlas } from './model'
import type { ArtifactTimeline } from './artifacts/model'

/** Shared product inputs; camera ownership stays inside each renderer. */
export interface AtlasRendererProps {
  atlas: Atlas
  workflow?: WorkflowGraph
  playback: WorkflowPlayback
  artifact?: ArtifactTimeline
  artifactReservations?: ArtifactTimeline
  size: Size
  selected?: string
  active: boolean
  onInspect: (id: string, trigger: HTMLElement | SVGElement) => void
}
