import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import './style.css'
import { architecture } from '../model/architecture'
import { projectWorkflow } from '../workflow-explorer/projection'
import { useWorkflow } from '../workflows/useWorkflow'
import { Storyboard, progressLabel } from './Storyboard'
import { useReducedMotion } from '../ui/useReducedMotion'
import { Icon } from '../ui/Icon'
import { AtlasInspector } from './AtlasInspector'
import { artifactFrame } from './artifacts/model'
import { getComponentDetails } from '../inspector/details'
import type { Size } from '../graph/layout'
import { AtlasCanvas } from './AtlasCanvas'
import { createAtlasData } from './data'
import { ArtifactState } from './artifacts/ArtifactState'
import { IsometricCanvas } from './isometric/IsometricCanvas'

const data: Partial<ReturnType<typeof createAtlasData>> & { error?: string } =
  (() => {
    try {
      return createAtlasData()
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
export function AtlasApp({
  data: appData = data,
}: { data?: typeof data } = {}) {
  const data = appData
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [renderer, setRenderer] = useState<'2d' | '3d'>('2d'),
    [visited3D, setVisited3D] = useState(false)
  useLayoutEffect(() => {
    document.documentElement.dataset.atlasTheme = theme
    return () => {
      delete document.documentElement.dataset.atlasTheme
    }
  }, [theme])
  const [id, setId] = useState(''),
    [selected, setSelected] = useState<string>(),
    [inspected, setInspected] = useState<{
      id: string
      trigger: HTMLElement | SVGElement
    }>()
  const workflow = data.workflows?.find((w) => w.id === id)
  const artifact =
    id === data.artifact?.tour.workflow ? data.artifact : undefined
  const selector = useRef<HTMLSelectElement>(null)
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
  const closeInspector = () => {
    // The original trigger may belong to the now-inert renderer.
    const trigger = [
      ...(canvas.current?.querySelectorAll<HTMLElement | SVGElement>(
        '.atlas-renderer[aria-hidden="false"] [data-component-id]',
      ) ?? []),
    ].find((button) => button.dataset.componentId === inspected?.id)
    setInspected(undefined)
    setSelected(undefined)
    trigger?.focus({ preventScroll: true })
  }
  const label =
    playback.status === 'completed'
      ? 'Replay'
      : playback.status === 'preview'
        ? 'Start'
        : 'Next'
  return (
    <main
      className={`atlas-app${inspected ? ' inspector-open' : ''}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && inspected) {
          e.preventDefault()
          closeInspector()
        }
      }}
      data-theme={theme}
      data-phase={workflow ? playback.status : 'overview'}
    >
      <header className="atlas-header">
        <span className="atlas-logo">
          <Icon name="brand" size={22} />
        </span>
        <strong>Codebase Atlas</strong>
        <span className="atlas-badge">Loom / experiment</span>
        <div
          className="atlas-renderer-switch"
          role="group"
          aria-label="Atlas renderer"
        >
          {(['2d', '3d'] as const).map((mode) => (
            <button
              key={mode}
              aria-pressed={renderer === mode}
              disabled={playback.busy}
              title={
                playback.busy
                  ? 'Wait for this step to finish'
                  : mode === '3d'
                    ? 'Fixed isometric view'
                    : '2D map'
              }
              onClick={() => {
                if (playback.busy) return
                if (mode === '3d') setVisited3D(true)
                setRenderer(mode)
              }}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          className="atlas-theme"
          aria-label={theme === 'light' ? 'Use dark theme' : 'Use light theme'}
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        >
          {theme === 'light' ? 'Light' : 'Dark'}
        </button>
      </header>
      <aside className="atlas-storyboard" aria-label="Workflow storyboard">
        <div className="atlas-story-intro">
          <label htmlFor="atlas-workflow">Workflow</label>
          <div className="atlas-selector">
            <select
              ref={selector}
              id="atlas-workflow"
              aria-label="Workflow"
              value={id}
              onChange={(e) => choose(e.target.value)}
              disabled={!data.workflows}
            >
              <option value="">Select a workflow</option>
              {data.workflows?.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            {workflow && (
              <button
                className="atlas-clear"
                aria-label="Clear workflow"
                title="Clear workflow"
                onClick={() => {
                  choose('')
                  selector.current?.focus()
                }}
              >
                ×
              </button>
            )}
          </div>
          <h1>{workflow?.name ?? 'Follow a workflow'}</h1>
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
                {progressLabel(playback, workflow.steps.length)}
              </span>
            </div>
          )}
          {(data.error || playback.error) && (
            <p role="alert">{data.error ?? playback.error}</p>
          )}
        </div>
        {graph ? (
          <Storyboard key={id} graph={graph} playback={playback} />
        ) : (
          <div className="atlas-overview-note" />
        )}
        {artifact && <ArtifactState timeline={artifact} playback={playback} />}
        {id === 'upload-image' && data.artifactError && (
          <p className="artifact-diagnostic" role="alert">
            {data.artifactError}
          </p>
        )}
      </aside>
      <section
        className="canvas atlas-canvas"
        ref={canvas}
        aria-label="Shared architecture atlas"
      >
        {data.atlas &&
          size &&
          (['2d', ...(visited3D ? ['3d'] : [])] as const).map((mode) => {
            const Renderer = mode === '2d' ? AtlasCanvas : IsometricCanvas
            return (
              <div
                key={mode}
                className="atlas-renderer"
                data-renderer={mode}
                aria-hidden={renderer !== mode}
                inert={renderer !== mode}
              >
                <Renderer
                  atlas={data.atlas!}
                  workflow={graph}
                  playback={playback}
                  artifact={artifact}
                  artifactReservations={data.artifact}
                  size={size}
                  selected={selected}
                  active={renderer === mode}
                  onInspect={(id, trigger) => {
                    setSelected(id)
                    setInspected({ id, trigger })
                  }}
                />
              </div>
            )
          })}
      </section>
      {inspected && data.atlas && (
        <AtlasInspector
          component={architecture.components.get(inspected.id)!}
          details={getComponentDetails(inspected.id)}
          onClose={closeInspector}
          context={`${data.atlas.membership.get(inspected.id)} · ${architecture
            .ancestry(inspected.id)
            .slice(0, -1)
            .map((c) => c.name)
            .join(' / ')}`}
        >
          {artifact &&
            artifactFrame(artifact, playback.completedCount).locations.some(
              (l) => l.component === inspected.id,
            ) && (
              <section
                className="atlas-participation"
                aria-label="Component artifacts"
              >
                <h3>{artifact.tour.artifact.name}</h3>
                <ul>
                  {artifactFrame(artifact, playback.completedCount)
                    .locations.filter((l) => l.component === inspected.id)
                    .map((l) => (
                      <li key={l.id}>
                        {l.representation} ·{' '}
                        {l.form === 'reference' ? 'Reference' : 'Content'}
                      </li>
                    ))}
                </ul>
              </section>
            )}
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
        </AtlasInspector>
      )}
    </main>
  )
}
