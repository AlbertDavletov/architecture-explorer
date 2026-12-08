import { architecture } from '../../model/architecture'
import type { WorkflowPlayback } from '../../workflows/useWorkflow'
import { artifactFrame, type ArtifactTimeline } from './model'

export function ArtifactState({
  timeline,
  playback: p,
}: {
  timeline: ArtifactTimeline
  playback: WorkflowPlayback
}) {
  const frame = artifactFrame(timeline, p.completedCount)
  const representations = [
    ...new Set(frame.locations.map((l) => l.representation)),
  ]
  return (
    <section
      className="artifact-state"
      aria-label="Image artifact state"
      aria-live="polite"
      data-completed={p.completedCount}
    >
      <div className="artifact-heading">
        <span aria-hidden="true">◇</span>
        <strong>{timeline.tour.artifact.name}</strong>
        <span>
          {p.busy
            ? 'Before arrival'
            : (frame.effect?.operation ?? 'Selected image')}
        </span>
      </div>
      {representations.map((representation) => {
        const copies = frame.locations.filter(
          (l) => l.representation === representation && l.form === 'content',
        )
        const references = frame.locations.filter(
          (l) => l.representation === representation && l.form === 'reference',
        )
        const names = (items: typeof copies) =>
          items
            .map(
              (l) =>
                architecture.components.get(l.component)!.name +
                (l.stored ? ' (stored)' : ''),
            )
            .join(', ')
        return (
          <div className="artifact-location" key={representation}>
            <strong>{representation}</strong>
            <span>{names(copies)}</span>
            {references.length > 0 && (
              <span>Referenced by {names(references)}</span>
            )}
          </div>
        )
      })}
      <details>
        <summary>About this state</summary>
        <p>{frame.effect?.explanation ?? timeline.tour.explanation}</p>
        {p.busy && <small>State updates when this step finishes.</small>}
      </details>
    </section>
  )
}
