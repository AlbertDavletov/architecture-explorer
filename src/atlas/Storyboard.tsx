import { useEffect, useRef } from 'react'
import type { WorkflowGraph } from '../workflow-explorer/projection'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
export function progressLabel(p: WorkflowPlayback, total: number) {
  if (p.status === 'preview') return `Preview · ${total} steps`
  if (p.status === 'completed') return `Completed · ${total} of ${total} steps`
  if (p.busy) return `Running step ${p.index + 1} of ${total}`
  return `${p.completedCount} of ${total} steps completed`
}
export function Storyboard({
  graph,
  playback: p,
}: {
  graph: WorkflowGraph
  playback: WorkflowPlayback
}) {
  const list = useRef<HTMLOListElement>(null)
  // Only reveal a row that left the viewport; never re-center the whole list.
  useEffect(() => {
    if (p.status === 'preview') return
    const el = list.current!,
      row = el.children[p.index] as HTMLElement | undefined
    if (!row) return
    const a = row.getBoundingClientRect(),
      b = el.getBoundingClientRect()
    if (a.top < b.top) el.scrollTop += a.top - b.top
    else if (a.bottom > b.bottom)
      el.scrollTop += Math.min(a.bottom - b.bottom, Math.max(0, a.top - b.top))
  }, [p.index, p.status])
  const names = new Map(graph.nodes.map((n) => [n.id, n.component.name]))
  return (
    <ol
      ref={list}
      className="atlas-steps"
      aria-label="Workflow steps"
      tabIndex={0}
    >
      {graph.steps.map((step, i) => {
        const focused = p.status !== 'preview' && i === p.index,
          done = i < p.completedCount
        return (
          <li
            key={step.id}
            className={focused ? 'focused' : ''}
            aria-current={focused && p.busy ? 'step' : undefined}
            data-state={done ? 'completed' : focused ? 'current' : 'upcoming'}
          >
            <span
              className="step-number"
              aria-label={`Step ${i + 1}${done ? ', completed' : ''}`}
            >
              {i + 1}
            </span>
            <div>
              <strong>{step.name}</strong>
              <p className="step-endpoints">
                {names.get(step.from)} → {names.get(step.to)}
              </p>
              {focused && step.description && (
                <p className="step-description">{step.description}</p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
