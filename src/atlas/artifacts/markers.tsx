import { ArtifactIcon } from '../../ui/ArtifactIcon'
import { artifactFrame, type ArtifactTimeline } from './model'

export interface ArtifactMarker {
  id: string
  artifact: string
  representation: string
  label: string
  form: 'content' | 'reference'
}
export function artifactMarkers(
  timeline: ArtifactTimeline | undefined,
  completedCount: number,
) {
  const result = new Map<string, ArtifactMarker[]>()
  if (!timeline) return result
  const initial = timeline.tour.initial
  for (const location of artifactFrame(timeline, completedCount).locations) {
    const original = initial.some((l) => l.id === location.id)
    const sameRepresentation = initial.some(
      (l) => l.representation === location.representation,
    )
    const effect = timeline.tour.effects.find(
      (e) => e.result.id === location.id,
    )
    const marker = {
      id: location.id,
      artifact: timeline.tour.artifact.name,
      representation: location.representation,
      form: location.form,
      label:
        location.form === 'reference'
          ? 'Reference'
          : original
            ? 'Original'
            : effect?.operation === 'copy' && sameRepresentation
              ? 'Copy'
              : location.representation,
    }
    result.set(location.component, [
      ...(result.get(location.component) ?? []),
      marker,
    ])
  }
  return result
}
export function ArtifactMarkers({ markers }: { markers: ArtifactMarker[] }) {
  if (!markers.length) return null
  return (
    <div className="artifact-markers">
      {markers.map((m) => (
        <span
          key={m.id}
          className={`artifact-marker ${m.form}`}
          data-location-id={m.id}
          data-form={m.form}
          role="img"
          aria-label={`${m.artifact}: ${m.label} (${m.representation}, ${m.form})`}
          title={`${m.artifact} · ${m.representation} · ${m.form}`}
        >
          <ArtifactIcon form={m.form} />
          {m.label}
        </span>
      ))}
    </div>
  )
}
