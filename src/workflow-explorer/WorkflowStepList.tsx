import { useEffect, useRef, type ReactNode } from 'react'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import type { WorkflowGraph } from './projection'

export function WorkflowStepList({
  graph,
  playback: p,
  active,
  stepDetail,
}: {
  graph: WorkflowGraph
  playback: WorkflowPlayback
  active: boolean
  stepDetail?: (index: number) => ReactNode
}) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (!active || p.status === 'preview') return
    const el = list.current!,
      item = el.children[p.index] as HTMLElement | undefined
    if (!item) return
    const row = item.getBoundingClientRect()
    const viewport = el.getBoundingClientRect()
    if (row.top < viewport.top || row.height > viewport.height)
      el.scrollTop += row.top - viewport.top
    else if (row.bottom > viewport.bottom)
      el.scrollTop += row.bottom - viewport.bottom
  }, [p.index, p.status, active])
  const names = new Map(graph.nodes.map((n) => [n.id, n.component.name]))
  return (
    <ol
      ref={list}
      className="workflow-steps"
      aria-label="Workflow steps"
      tabIndex={0}
    >
      {graph.steps.map((step, i) => {
        const current =
          p.status !== 'preview' && p.status !== 'completed' && p.index === i
        const done = i < p.completedCount
        return (
          <li
            key={step.id}
            aria-current={current ? 'step' : undefined}
            data-state={done ? 'completed' : current ? 'current' : 'upcoming'}
          >
            <span className="step-number" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <div className="step-title">
                <strong>{step.name ?? 'Interaction'}</strong>
                <span>{done ? 'Done' : current ? 'Current' : 'Upcoming'}</span>
              </div>
              <p className="step-endpoints">
                {names.get(step.from)} → {names.get(step.to)}
              </p>
              {step.description && (
                <p className="step-description">{step.description}</p>
              )}
              {stepDetail?.(i)}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
