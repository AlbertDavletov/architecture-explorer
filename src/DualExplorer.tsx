import { useState } from 'react'
import { ArchitectureExplorer } from './graph/ArchitectureExplorer'
import { WorkflowExplorer } from './workflow-explorer/WorkflowExplorer'

type Mode = 'architecture' | 'workflow'
export default function App() {
  const [mode, setMode] = useState<Mode>('architecture')
  return (
    <main className="explorer-app">
      <nav className="mode-selector" aria-label="Explorer mode">
        {(
          [
            ['architecture', 'Architecture Explorer'],
            ['workflow', 'Workflow Explorer'],
          ] as const
        ).map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            aria-controls={id + '-mode'}
            onClick={() => setMode(id)}
          >
            {name}
          </button>
        ))}
      </nav>
      {/* Keep independent canvases mounted, sized and inert when hidden. This
        preserves each camera/history without serializing React Flow state. */}
      <div
        id="architecture-mode"
        className="mode-panel"
        aria-hidden={mode !== 'architecture'}
        inert={mode !== 'architecture'}
      >
        <ArchitectureExplorer active={mode === 'architecture'} />
      </div>
      <div
        id="workflow-mode"
        className="mode-panel"
        aria-hidden={mode !== 'workflow'}
        inert={mode !== 'workflow'}
      >
        <WorkflowExplorer active={mode === 'workflow'} />
      </div>
    </main>
  )
}
