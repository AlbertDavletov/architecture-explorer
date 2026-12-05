import './style.css'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { architecture, components } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { useWorkflow } from '../workflows/useWorkflow'
import { useReducedMotion } from '../ui/useReducedMotion'
import type { Size } from '../graph/layout'
import { getComponentDetails } from '../inspector/details'
import { ComponentInspector } from '../inspector/ComponentInspector'
import { projectWorkflow } from './projection'
import { WorkflowCanvas } from './WorkflowCanvas'
import { WorkflowStepList } from './WorkflowStepList'

const catalog = (() => {
  try {
    return { workflows: createWorkflowCatalog(architecture), error: undefined }
  } catch (error) {
    return {
      workflows: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }
})()

export function WorkflowExplorer({ active }: { active: boolean }) {
  const [id, setId] = useState('')
  const workflow = catalog.workflows.find((w) => w.id === id)
  const projection = useMemo(() => {
    if (!workflow) return {}
    try {
      return { graph: projectWorkflow(workflow, architecture) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) }
    }
  }, [workflow])
  // No navigation adapter: playback uses exact endpoints and cannot move a camera.
  const playback = useWorkflow(
    workflow,
    architecture,
    undefined,
    useReducedMotion(),
  )
  const canvas = useRef<HTMLDivElement>(null)
  const selector = useRef<HTMLSelectElement>(null)
  const [size, setSize] = useState<Size>()
  const [inspected, setInspected] = useState<{
    id: string
    trigger: HTMLButtonElement
  }>()
  useLayoutEffect(() => {
    const el = canvas.current!
    const measure = () => {
      if (el.clientWidth && el.clientHeight)
        setSize({ width: el.clientWidth, height: el.clientHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!active) playback.suspend()
  }, [active, playback.suspend])
  const choose = (next: string) => {
    playback.preview()
    setId(next)
    setInspected(undefined)
  }
  const close = () => {
    playback.close()
    setId('')
    setInspected(undefined)
    selector.current?.focus()
  }
  const problem = catalog.error ?? projection.error ?? playback.error
  const graph = projection.graph
  const label =
    playback.status === 'completed'
      ? 'Replay'
      : playback.status === 'preview' ||
          (playback.status === 'paused' && playback.index === 0)
        ? 'Start'
        : 'Next'
  return (
    <section
      className={`workflow-explorer${workflow ? ' has-workflow' : ''}`}
      aria-label="Workflow Explorer workspace"
      data-phase={workflow ? playback.status : 'selecting'}
    >
      <div
        className="canvas workflow-canvas"
        ref={canvas}
        aria-label="Workflow canvas"
      >
        {graph && size ? (
          <WorkflowCanvas
            key={id}
            graph={graph}
            playback={playback}
            active={active}
            size={size}
            onInspect={(id, trigger) => setInspected({ id, trigger })}
          />
        ) : (
          <div className="workflow-empty">
            <h1>Understand an operation</h1>
            <p>
              Choose a workflow to see every participant and the complete
              sequence.
            </p>
          </div>
        )}
      </div>
      <aside className="workflow-panel" aria-label="Workflow sequence">
        <div
          className="workflow-toolbar"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && workflow) {
              event.preventDefault()
              event.stopPropagation()
              close()
            }
          }}
        >
          <label htmlFor="workflow-choice">Workflow</label>
          <select
            id="workflow-choice"
            ref={selector}
            className="workflow-select"
            aria-label="Workflow"
            value={id}
            disabled={!catalog.workflows.length}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="" disabled>
              Choose a workflow
            </option>
            {catalog.workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          {workflow && (
            <div className="workflow-actions">
              {!problem && (
                <button
                  className="workflow-start"
                  disabled={playback.busy}
                  onClick={label === 'Next' ? playback.next : playback.start}
                >
                  {label}
                </button>
              )}
              <span role="status" aria-live="polite">
                {playback.status === 'completed'
                  ? 'Completed'
                  : playback.status === 'preview'
                    ? `${workflow.steps.length} steps`
                    : `${playback.index + 1} / ${workflow.steps.length}`}
              </span>
              <button
                className="workflow-close"
                aria-label="Close workflow"
                title="Close workflow"
                onClick={close}
              >
                ×
              </button>
            </div>
          )}
          {playback.status === 'paused' && (
            <p className="workflow-paused">
              Interrupted step. {label} repeats it.
            </p>
          )}
          {problem && <p role="alert">{problem}</p>}
        </div>
        {graph && (
          <WorkflowStepList graph={graph} playback={playback} active={active} />
        )}
      </aside>
      {active && inspected && (
        <ComponentInspector
          component={components.get(inspected.id)!}
          details={getComponentDetails(inspected.id)!}
          trigger={inspected.trigger}
          onClose={() => setInspected(undefined)}
        />
      )}
    </section>
  )
}
