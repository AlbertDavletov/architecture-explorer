export function SignalLegend() {
  return (
    <div className="legend" aria-label="Illustrative signals">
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
    </div>
  )
}
