import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import './style.css'
import '../workflow-explorer/style.css'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { projectWorkflow } from '../workflow-explorer/projection'
import { useWorkflow } from '../workflows/useWorkflow'
import { WorkflowStepList } from '../workflow-explorer/WorkflowStepList'
import { useReducedMotion } from '../ui/useReducedMotion'
import { Icon } from '../ui/Icon'
import { ComponentInspector } from '../inspector/ComponentInspector'
import { getComponentDetails } from '../inspector/details'
import type { Size } from '../graph/layout'
import { createAtlas } from './model'
import { AtlasCanvas } from './AtlasCanvas'
import uploadArtifact from './artifacts/upload-image.json'
import { compileArtifactTour } from './artifacts/model'
import { ArtifactState } from './artifacts/ArtifactState'

const data = (() => {
  try {
    const workflows = createWorkflowCatalog(architecture)
    return {
      workflows,
      atlas: createAtlas(architecture, workflows),
      uploadArtifact: compileArtifactTour(
        uploadArtifact,
        workflows.find((w) => w.id === 'upload-image')!,
        architecture,
      ),
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
})()
export const purposes: Record<string, string> = {
  'upload-image':
    'Follow an image from the workspace to processing and back to the asset library.',
  'open-document':
    'See how saved content reaches the editor and becomes a document on screen.',
  'save-changes':
    'Follow an edit through persistence to the confirmation shown in the editor.',
}
export function AtlasApp() {
  const [id, setId] = useState(''),
    [selected, setSelected] = useState<string>(),
    [inspected, setInspected] = useState<{
      id: string
      trigger: HTMLButtonElement
    }>()
  const workflow = data.workflows?.find((w) => w.id === id)
  const graph = useMemo(
    () => (workflow ? projectWorkflow(workflow, architecture) : undefined),
    [workflow],
  )
  const playback = useWorkflow(
    workflow,
    architecture,
    undefined,
    useReducedMotion(),
  )
  const canvas = useRef<HTMLDivElement>(null),
    [size, setSize] = useState<Size>()
  useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    const measure = () => {
      if (el.clientWidth && el.clientHeight)
        setSize({ width: el.clientWidth, height: el.clientHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const choose = (value: string) => {
    if (value) playback.preview()
    else playback.close()
    setId(value)
  }
  const label =
    playback.status === 'completed'
      ? 'Replay'
      : playback.status === 'preview'
        ? 'Start'
        : 'Next'
  return (
    <main
      className="atlas-app"
      data-phase={workflow ? playback.status : 'overview'}
    >
      <header className="atlas-header">
        <span className="atlas-logo">
          <Icon name="brand" size={22} />
        </span>
        <strong>Codebase Atlas</strong>
        <span className="atlas-badge">Loom / experiment</span>
        <span className="atlas-note">One map. Different journeys.</span>
      </header>
      <aside className="atlas-storyboard" aria-label="Workflow storyboard">
        <div className="atlas-story-intro">
          <span className="atlas-eyebrow">EXPLORE AN OPERATION</span>
          <label htmlFor="atlas-workflow">Workflow</label>
          <select
            id="atlas-workflow"
            aria-label="Workflow"
            value={id}
            onChange={(e) => choose(e.target.value)}
            disabled={!data.workflows}
          >
            <option value="">Explore the atlas</option>
            {data.workflows?.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <h1>{workflow?.name ?? 'The shared architecture'}</h1>
          <p>
            {workflow
              ? purposes[workflow.id]
              : 'Choose a workflow to follow its story on this map. Select any component to understand its role.'}
          </p>
          {workflow && (
            <div className="atlas-actions">
              <button
                className="workflow-start"
                disabled={playback.busy}
                onClick={label === 'Next' ? playback.next : playback.start}
              >
                {label}
              </button>
              <span role="status" aria-live="polite">
                {playback.status === 'completed'
                  ? 'Completed'
                  : playback.status === 'preview'
                    ? `${workflow.steps.length} steps`
                    : `Step ${playback.index + 1} of ${workflow.steps.length}`}
              </span>
            </div>
          )}
          {(data.error || playback.error) && (
            <p role="alert">{data.error ?? playback.error}</p>
          )}
        </div>
        {graph ? (
          <WorkflowStepList
            key={id}
            graph={graph}
            playback={playback}
            active
            stepDetail={(index) =>
              id === data.uploadArtifact?.tour.workflow &&
              index === playback.index ? (
                <ArtifactState
                  timeline={data.uploadArtifact}
                  playback={playback}
                />
              ) : null
            }
          />
        ) : (
          <div className="atlas-overview-note">
            <Icon name="brand" size={30} />
            <h2>Stable geography</h2>
            <p>
              Every tour uses the same components, positions and connections.
            </p>
            <p>Groups describe architectural context, not execution threads.</p>
          </div>
        )}
        <footer>
          Fictional Loom architecture.
          <br />
          Authored interactions, not live traffic.
        </footer>
      </aside>
      <section
        className="canvas atlas-canvas"
        ref={canvas}
        aria-label="Shared architecture atlas"
      >
        {data.atlas && size && (
          <AtlasCanvas
            atlas={data.atlas}
            workflow={graph}
            playback={playback}
            size={size}
            selected={selected}
            onInspect={(id, trigger) => {
              setSelected(id)
              setInspected({ id, trigger })
            }}
          />
        )}
      </section>
      {inspected && data.atlas && (
        <ComponentInspector
          component={architecture.components.get(inspected.id)!}
          details={getComponentDetails(inspected.id)}
          trigger={inspected.trigger}
          onClose={() => setInspected(undefined)}
          placement="right"
          context={`${data.atlas.membership.get(inspected.id)} · ${architecture
            .ancestry(inspected.id)
            .slice(0, -1)
            .map((c) => c.name)
            .join(' / ')}`}
        >
          {workflow && (
            <section className="atlas-participation">
              <h3>In {workflow.name}</h3>
              {workflow.steps.some(
                (s) => s.from === inspected.id || s.to === inspected.id,
              ) ? (
                <ul>
                  {workflow.steps.map((s, i) =>
                    s.from === inspected.id || s.to === inspected.id ? (
                      <li key={s.id}>
                        Step {i + 1}: {s.name}
                      </li>
                    ) : null,
                  )}
                </ul>
              ) : (
                <p>No authored steps in this workflow.</p>
              )}
            </section>
          )}
        </ComponentInspector>
      )}
    </main>
  )
}
