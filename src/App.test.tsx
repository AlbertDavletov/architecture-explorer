import { useState, type ReactNode } from 'react'
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FOCUS_DWELL } from './workflows/useWorkflow'
import App from './App'
import { createAtlasData } from './atlas/data'

vi.mock('@xyflow/react', () => ({
  Position: { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' },
  Handle: () => null,
  ReactFlowProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  ReactFlow: ({ nodes, edges, nodeTypes, edgeTypes, defaultViewport }: any) => {
    const [view, setView] = useState(defaultViewport)
    return (
      <div data-testid="flow" data-view={JSON.stringify(view)}>
        <button onClick={() => setView({ ...view, x: view.x + 20 })}>
          Pan test canvas
        </button>
        {nodes.map((n: any) => {
          const Node = nodeTypes[n.type]
          return (
            <div key={n.id} data-node={n.id}>
              <Node data={n.data} />
            </div>
          )
        })}
        <svg>
          {edges.map((e: any) => {
            const Edge = edgeTypes[e.type]
            return (
              <Edge
                key={e.id}
                data={e.data}
                sourceX={0}
                sourceY={0}
                targetX={100}
                targetY={0}
              />
            )
          })}
        </svg>
      </div>
    )
  },
}))
const originalShow = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'showModal',
)
const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  'close',
)
const originalLength = Object.getOwnPropertyDescriptor(
  SVGElement.prototype,
  'getTotalLength',
)
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1024)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(768)
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: () => 300,
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    },
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  Object.defineProperty(
    HTMLDialogElement.prototype,
    'showModal',
    originalShow ?? { configurable: true, value: undefined },
  )
  Object.defineProperty(
    HTMLDialogElement.prototype,
    'close',
    originalClose ?? { configurable: true, value: undefined },
  )
  Object.defineProperty(
    SVGElement.prototype,
    'getTotalLength',
    originalLength ?? { configurable: true, value: undefined },
  )
})
const select = (id: string) =>
  fireEvent.change(screen.getByRole('combobox'), { target: { value: id } })
const phase = () => document.querySelector('main')!.dataset.phase
const mode = (name: '2D' | '3D') =>
  fireEvent.click(screen.getByRole('button', { name }))
const activePanel = () =>
  document.querySelector('.atlas-renderer[aria-hidden="false"]')!
const finishStep = async (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: label }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  expect(document.querySelectorAll('.traveler')).toHaveLength(1)
  fireEvent.animationEnd(document.querySelector('.traveler')!)
}
it('retains one mounted atlas and camera through all workflow selections and overview', () => {
  render(<App />)
  const flow = screen.getByTestId('flow')
  fireEvent.click(screen.getByText('Pan test canvas'))
  const view = flow.dataset.view
  expect(phase()).toBe('overview')
  expect(document.querySelectorAll('.atlas-node')).toHaveLength(15)
  expect(document.querySelector('.traveler')).toBeNull()
  for (const id of [
    'upload-image',
    'open-document',
    'save-changes',
    '',
    'upload-image',
  ]) {
    select(id)
    expect(screen.getByTestId('flow')).toBe(flow)
    expect(flow.dataset.view).toBe(view)
    expect(document.querySelectorAll('.atlas-node')).toHaveLength(15)
    expect(phase()).toBe(id ? 'preview' : 'overview')
    if (id)
      expect(
        document.querySelectorAll('.atlas-node.dimmed').length,
      ).toBeGreaterThan(0)
  }
})
it.each([
  ['upload-image', 5],
  ['open-document', 6],
  ['save-changes', 6],
])('completes %s one action at a time and replays', async (id, count) => {
  render(<App />)
  select(id as string)
  for (let i = 0; i < Number(count); i++) {
    await finishStep(i === 0 ? 'Start' : 'Next')
    expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(
      i + 1,
    )
    expect(document.querySelector('.traveler')).toBeNull()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000)
    })
    expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(
      i + 1,
    )
  }
  expect(phase()).toBe('completed')
  await finishStep('Replay')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(1)
})
it('cancels a moving signal and ignores its stale completion when switching workflows', async () => {
  render(<App />)
  select('upload-image')
  fireEvent.click(screen.getByText('Start'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  const stale = document.querySelector('.traveler')!
  select('open-document')
  fireEvent.animationEnd(stale)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(phase()).toBe('preview')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(0)
  expect(document.querySelector('.traveler')).toBeNull()
  await finishStep('Start')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(1)
})
it('inspects canonical parent and leaf components without losing camera, selection or progress', async () => {
  render(<App />)
  select('open-document')
  await finishStep('Start')
  fireEvent.click(screen.getByText('Pan test canvas'))
  const view = screen.getByTestId('flow').dataset.view
  for (const name of ['Rendering', 'Documents']) {
    const trigger = screen.getByRole('button', { name })
    fireEvent.click(trigger)
    const dialog = screen.getByRole('complementary', {
      name: 'Component details',
    })
    expect(within(dialog).getByText('In Open a document')).toBeTruthy()
    expect(within(dialog).queryByText(/placeholder|unknown owner/i)).toBeNull()
    fireEvent.click(
      screen.getByRole('button', { name: 'Close component details' }),
    )
    expect(screen.getByTestId('flow').dataset.view).toBe(view)
    expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(1)
    expect(trigger.getAttribute('aria-pressed')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  }
})
it('uses static reduced-motion feedback and still waits for the next explicit action', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  render(<App />)
  select('upload-image')
  fireEvent.click(screen.getByText('Start'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })
  expect(document.querySelectorAll('.traveler.reduced')).toHaveLength(1)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(phase()).toBe('waiting')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(1)
})
it('shows artifact transitions only after arrival and resets them on replay', async () => {
  render(<App />)
  select('upload-image')
  const artifact = () =>
    screen.getByRole('region', { name: 'Image artifact state' })
  expect(artifact().textContent).toContain('Selected image')
  await finishStep('Start')
  expect(artifact().textContent).not.toContain('Uploads')
  fireEvent.click(screen.getByText('Next'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  expect(artifact().textContent).toContain('Before arrival')
  expect(artifact().textContent).not.toContain('Uploads')
  fireEvent.animationEnd(document.querySelector('.traveler')!)
  expect(artifact().textContent).toContain('Application shell, Uploads')
  await finishStep('Next')
  expect(artifact().textContent).toContain('Preview')
  expect(artifact().textContent).toContain('Both original copies are retained')
  await finishStep('Next')
  expect(artifact().textContent).toContain('Referenced by Catalog')
  await finishStep('Next')
  expect(artifact().textContent).toContain('Processing, Application shell')
  fireEvent.click(screen.getByText('Replay'))
  expect(artifact().textContent).not.toContain('Preview')
  expect(artifact().getAttribute('data-completed')).toBe('0')
})
it('leaves non-artifact workflows unchanged and cancels pending artifact effects', async () => {
  render(<App />)
  select('upload-image')
  await finishStep('Start')
  fireEvent.click(screen.getByText('Next'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  const stale = document.querySelector('.traveler')!
  for (const id of ['open-document', 'save-changes']) {
    select(id)
    fireEvent.animationEnd(stale)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000)
    })
    expect(
      screen.queryByRole('region', { name: 'Image artifact state' }),
    ).toBeNull()
    expect(phase()).toBe('preview')
  }
  select('upload-image')
  const artifact = screen.getByRole('region', { name: 'Image artifact state' })
  expect(artifact.getAttribute('data-completed')).toBe('0')
  expect(artifact.textContent).not.toContain('Uploads')
})
it('renders connections on demand and clear cancels a moving step without resetting the atlas', async () => {
  render(<App />)
  expect(document.querySelectorAll('.signal')).toHaveLength(0)
  const flow = screen.getByTestId('flow')
  fireEvent.click(screen.getByText('Pan test canvas'))
  const view = flow.dataset.view
  select('upload-image')
  expect(document.querySelectorAll('.signal')).toHaveLength(5)
  await finishStep('Start')
  fireEvent.click(screen.getByText('Next'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  const stale = document.querySelector('.traveler')!
  fireEvent.click(screen.getByRole('button', { name: 'Clear workflow' }))
  fireEvent.animationEnd(stale)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(phase()).toBe('overview')
  expect(
    document.querySelectorAll(
      '.signal,.artifact-marker,.atlas-node.dimmed,.atlas-node.current,.atlas-node.done',
    ),
  ).toHaveLength(0)
  expect(document.querySelectorAll('.atlas-node')).toHaveLength(15)
  expect(screen.getByTestId('flow')).toBe(flow)
  expect(flow.dataset.view).toBe(view)
  expect(document.activeElement).toBe(screen.getByRole('combobox'))
  select('upload-image')
  expect(document.querySelectorAll('.artifact-marker')).toHaveLength(1)
  expect(screen.getByRole('status').textContent).toBe('Preview · 5 steps')
})
it('renders only completed artifact locations and distinguishes references from content', async () => {
  render(<App />)
  select('upload-image')
  const markers = () =>
    [...document.querySelectorAll('.artifact-marker')].map((e) => [
      e.getAttribute('data-location-id'),
      e.getAttribute('data-form'),
    ])
  expect(markers()).toEqual([['original', 'content']])
  await finishStep('Start')
  fireEvent.click(screen.getByText('Next'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
  expect(markers()).toEqual([['original', 'content']])
  fireEvent.animationEnd(document.querySelector('.traveler')!)
  expect(markers()).toEqual([
    ['original', 'content'],
    ['uploaded', 'content'],
  ])
  await finishStep('Next')
  await finishStep('Next')
  expect(markers()).toEqual([
    ['original', 'content'],
    ['uploaded', 'content'],
    ['preview', 'content'],
    ['catalog-reference', 'reference'],
  ])
  expect(
    document.querySelector('.artifact-marker.reference')?.textContent,
  ).toBe('Reference')
  await finishStep('Next')
  expect(markers()).toHaveLength(5)
  fireEvent.click(screen.getByText('Replay'))
  expect(markers()).toEqual([['original', 'content']])
  select('save-changes')
  expect(markers()).toEqual([])
})
it('keeps the atlas and all tours working when optional artifact JSON is invalid', async () => {
  const data = createAtlasData({ workflow: 'upload-image', effects: 'broken' })
  render(<App data={data} />)
  expect(document.querySelectorAll('.atlas-node')).toHaveLength(15)
  select('upload-image')
  expect(screen.getByRole('alert').textContent).toContain(
    'Image artifact visualization unavailable',
  )
  expect(
    document.querySelectorAll('.artifact-marker,.artifact-state'),
  ).toHaveLength(0)
  await finishStep('Start')
  expect(screen.getByRole('status').textContent).toBe('1 of 5 steps completed')
  for (const id of ['open-document', 'save-changes']) {
    select(id)
    expect(screen.queryByRole('alert')).toBeNull()
    await finishStep('Start')
  }
})
it('switches themes without remounting the map or changing workflow progress and artifacts', async () => {
  render(<App />)
  select('upload-image')
  await finishStep('Start')
  await finishStep('Next')
  const flow = screen.getByTestId('flow'),
    view = flow.dataset.view
  fireEvent.click(screen.getByRole('button', { name: 'Use dark theme' }))
  expect(document.documentElement.dataset.atlasTheme).toBe('dark')
  expect(screen.getByTestId('flow')).toBe(flow)
  expect(flow.dataset.view).toBe(view)
  expect(document.querySelectorAll('.artifact-marker')).toHaveLength(2)
  expect(screen.getByRole('status').textContent).toBe('2 of 5 steps completed')
  fireEvent.click(screen.getByRole('button', { name: 'Use light theme' }))
  expect(document.documentElement.dataset.atlasTheme).toBe('light')
})
it('updates one non-modal Inspector directly and permits workflow playback and selection while open', async () => {
  render(<App />)
  select('upload-image')
  fireEvent.click(screen.getByRole('button', { name: 'Processing' }))
  const panel = screen.getByRole('complementary', { name: 'Component details' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.querySelector('[aria-modal=true]')).toBeNull()
  const flow = screen.getByTestId('flow'),
    view = flow.dataset.view
  fireEvent.click(screen.getByRole('button', { name: 'Application shell' }))
  expect(screen.getByRole('complementary', { name: 'Component details' })).toBe(
    panel,
  )
  expect(
    within(panel).getByRole('heading', { name: 'Application shell' }),
  ).toBeTruthy()
  await finishStep('Start')
  await finishStep('Next')
  fireEvent.click(screen.getByRole('button', { name: 'Uploads' }))
  expect(
    within(panel).getByRole('region', { name: 'Component artifacts' })
      .textContent,
  ).toContain('Original image')
  expect(screen.getByRole('status').textContent).toBe('2 of 5 steps completed')
  select('open-document')
  await finishStep('Start')
  expect(screen.getByRole('complementary', { name: 'Component details' })).toBe(
    panel,
  )
  expect(screen.getByTestId('flow')).toBe(flow)
  expect(flow.dataset.view).toBe(view)
  fireEvent.click(
    screen.getByRole('button', { name: 'Close component details' }),
  )
  expect(
    screen.queryByRole('complementary', { name: 'Component details' }),
  ).toBeNull()
})
it('retains both independent cameras, Inspector, selection, completed artifacts and themes across repeated renderer switches', async () => {
  render(<App />)
  select('upload-image')
  await finishStep('Start')
  await finishStep('Next')
  fireEvent.click(screen.getByText('Pan test canvas'))
  const flow = screen.getByTestId('flow'),
    view = flow.dataset.view
  fireEvent.click(screen.getByRole('button', { name: 'Application shell' }))
  const inspector = screen.getByRole('complementary', {
    name: 'Component details',
  })
  mode('3D')
  const city = document.querySelector('.atlas-isometric')!
  fireEvent.wheel(city, { deltaY: -80, clientX: 200, clientY: 100 })
  const camera = city.getAttribute('data-view')
  for (let i = 0; i < 4; i++)
    for (const renderer of ['2D', '3D'] as const) {
      mode(renderer)
      expect(screen.getByTestId('flow')).toBe(flow)
      expect(flow.dataset.view).toBe(view)
      expect(document.querySelector('.atlas-isometric')).toBe(city)
      expect(city.getAttribute('data-view')).toBe(camera)
      expect(
        screen.getByRole('complementary', { name: 'Component details' }),
      ).toBe(inspector)
      expect(
        screen.getByRole('combobox').getAttribute('value') ??
          (screen.getByRole('combobox') as HTMLSelectElement).value,
      ).toBe('upload-image')
      expect(screen.getByRole('status').textContent).toBe(
        '2 of 5 steps completed',
      )
      expect(activePanel().querySelectorAll('.artifact-marker')).toHaveLength(2)
      expect(
        activePanel()
          .querySelector('[data-component-id="shell"]')
          ?.getAttribute('aria-pressed'),
      ).toBe('true')
      expect(
        document
          .querySelector('.atlas-renderer[aria-hidden="true"]')
          ?.hasAttribute('inert'),
      ).toBe(true)
    }
  fireEvent.click(screen.getByRole('button', { name: 'Use dark theme' }))
  expect(city.getAttribute('data-view')).toBe(camera)
  expect(document.documentElement.dataset.atlasTheme).toBe('dark')
  fireEvent.click(
    screen.getByRole('button', { name: 'Close component details' }),
  )
  expect(document.activeElement).toBe(
    activePanel().querySelector('[data-component-id="shell"]'),
  )
})
it.each([
  ['upload-image', 5],
  ['open-document', 6],
  ['save-changes', 6],
])(
  'executes %s exactly once per action while alternating renderers',
  async (id, count) => {
    render(<App />)
    select(id as string)
    // Both canvases remain mounted. Scope repeated control queries so jsdom
    // does not recompute accessible names for every building on every step.
    const renderer = within(
      screen.getByRole('group', { name: 'Atlas renderer' }),
    )
    const storyboard = within(
      screen.getByRole('complementary', { name: 'Workflow storyboard' }),
    )
    const switchRenderer = (name: '2D' | '3D') =>
      fireEvent.click(renderer.getByRole('button', { name }))
    for (let i = 0; i < Number(count); i++) {
      switchRenderer(i % 2 ? '2D' : '3D')
      const panel = activePanel()
      fireEvent.click(
        storyboard.getByRole('button', { name: i ? 'Next' : 'Start' }),
      )
      expect(
        renderer.getByRole('button', { name: '2D' }).hasAttribute('disabled'),
      ).toBe(true)
      switchRenderer(i % 2 ? '3D' : '2D')
      expect(activePanel()).toBe(panel)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
      })
      expect(document.querySelectorAll('.traveler')).toHaveLength(1)
      const dot = document.querySelector('.traveler')!
      expect(panel.contains(dot)).toBe(true)
      fireEvent.animationEnd(dot)
      fireEvent.animationEnd(dot)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60000)
      })
      expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(
        i + 1,
      )
      expect(document.querySelectorAll('.traveler')).toHaveLength(0)
    }
    expect(phase()).toBe('completed')
  },
)
it('cancels stale 3D completion and supports reduced motion with only one engine', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  render(<App />)
  mode('3D')
  select('upload-image')
  fireEvent.click(screen.getByText('Start'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })
  const stale = document.querySelector('.traveler.reduced')!
  expect(stale).toBeTruthy()
  select('save-changes')
  mode('2D')
  fireEvent.animationEnd(stale)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(phase()).toBe('preview')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(0)
  mode('3D')
  fireEvent.click(screen.getByText('Start'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10)
  })
  expect(document.querySelectorAll('.traveler.reduced')).toHaveLength(1)
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000)
  })
  expect(phase()).toBe('waiting')
  expect(document.querySelectorAll('[data-state=completed]')).toHaveLength(1)
})
it('selects the building itself using pointer, Enter or Space and updates the existing non-modal Inspector', () => {
  render(<App />)
  mode('3D')
  expect(activePanel().querySelector('.atlas-node')).toBeNull()
  expect(
    activePanel().querySelectorAll('[role=button][data-building-id]'),
  ).toHaveLength(15)
  const shell = screen.getByRole('button', { name: 'Application shell' })
  expect(shell.tagName.toLowerCase()).toBe('g')
  expect(shell.getAttribute('tabindex')).toBe('0')
  fireEvent.keyDown(shell, { key: 'Enter' })
  const inspector = screen.getByRole('complementary', {
    name: 'Component details',
  })
  expect(shell.getAttribute('aria-pressed')).toBe('true')
  const processing = screen.getByRole('button', { name: 'Processing' })
  fireEvent.keyDown(processing, { key: ' ' })
  expect(
    within(inspector).getByRole('heading', { name: 'Processing' }),
  ).toBeTruthy()
  fireEvent.click(shell.querySelector('.city-side')!)
  expect(
    within(inspector).getByRole('heading', { name: 'Application shell' }),
  ).toBeTruthy()
  fireEvent.click(
    screen.getByRole('button', { name: 'Close component details' }),
  )
  expect(document.activeElement).toBe(shell)
})
