import { ArtifactIcon } from './ArtifactIcon'

export function SignalLegend({
  showArtifacts = false,
}: {
  showArtifacts?: boolean
}) {
  return (
    <div
      className="legend"
      aria-label={
        showArtifacts ? 'Signals and artifacts' : 'Illustrative signals'
      }
    >
      {[
        ['request', 'Requests'],
        ['data', 'Data transfers'],
        ['event', 'Events'],
      ].map(([kind, label]) => (
        <span key={kind}>
          <i className={kind} />
          {label}
        </span>
      ))}
      {showArtifacts && (
        <span className="legend-artifacts">
          {(['content', 'reference'] as const).map((form) => (
            <span key={form}>
              <span className={`artifact-key ${form}`}>
                <ArtifactIcon form={form} size={11} />
              </span>
              Artifact {form}
            </span>
          ))}
        </span>
      )}
    </div>
  )
}
