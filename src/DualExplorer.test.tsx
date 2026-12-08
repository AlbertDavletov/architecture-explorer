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
import App from './DualExplorer'

// Exercise actual mode composition, workflow UI/engine, node/edge rendering, and
// Inspector. Navigation itself has dedicated real-store tests and browser coverage.
vi.mock('./graph/ArchitectureExplorer', () => ({
  ArchitectureExplorer: ({ active }: { active: boolean }) => {
    const [level, setLevel] = useState('System overview')
    return (
      <section aria-label="Architecture canvas" data-active={active}>
        <button onClick={() => setLevel('Rendering')}>Enter test level</button>
        <p>{level}</p>
      </section>
    )
  },
}))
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
const mode = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }))
const select = (id: string) =>
  fireEvent.change(screen.getByRole('combobox', { name: 'Workflow' }), {
    target: { value: id },
  })
const phase = () =>
  screen.getByRole('region', { name: 'Workflow Explorer workspace' }).dataset
    .phase
const focus = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
it('opens Architecture first, shows an empty Workflow selector, and retains Architecture context', () => {
  render(<App />)
  expect(
    screen
      .getByRole('button', { name: 'Architecture Explorer' })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  expect(screen.queryByRole('combobox')).toBeNull()
  fireEvent.click(screen.getByText('Enter test level'))
  mode('Workflow Explorer')
  expect(phase()).toBe('selecting')
  expect(screen.queryByTestId('flow')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Start' })).toBeNull()
  expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
    'Choose a workflow',
    'Upload an image',
    'Open a document',
    'Save changes',
  ])
  mode('Architecture Explorer')
  expect(screen.getByText('Rendering')).toBeTruthy()
  expect(
    screen.getByRole('region', { name: 'Architecture canvas' }).dataset.active,
  ).toBe('true')
})
it('renders participants and the complete read-only list, then retains preview and selection across modes', () => {
  render(<App />)
  mode('Workflow Explorer')
  select('upload-image')
  expect(document.querySelectorAll('[data-node]')).toHaveLength(5)
  const list = screen.getByRole('list', { name: 'Workflow steps' })
  expect(within(list).getAllByRole('listitem')).toHaveLength(5)
  expect(within(list).queryByRole('button')).toBeNull()
  expect(phase()).toBe('preview')
  fireEvent.click(screen.getByRole('button', { name: 'Catalog' }))
  fireEvent.click(screen.getByText('Pan test canvas'))
  const view = screen.getByTestId('flow').dataset.view
  act(() => vi.advanceTimersByTime(60000))
  expect(document.querySelector('.traveler')).toBeNull()
  mode('Architecture Explorer')
  mode('Workflow Explorer')
  expect(phase()).toBe('preview')
  expect(
    screen
      .getByRole('button', { name: 'Catalog' })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  expect(screen.getByTestId('flow').dataset.view).toBe(view)
})
it('cancels an active mode switch without autoplay and repeats the interrupted step', async () => {
  render(<App />)
  mode('Workflow Explorer')
  select('upload-image')
  fireEvent.click(screen.getByText('Start'))
  await focus()
  expect(phase()).toBe('animating')
  expect(
    (screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement)
      .disabled,
  ).toBe(true)
  const stale = document.querySelector('.traveler')!
  const view = screen.getByTestId('flow').dataset.view
  mode('Architecture Explorer')
  act(() => {
    fireEvent.animationEnd(stale)
    vi.advanceTimersByTime(60000)
  })
  mode('Workflow Explorer')
  expect(phase()).toBe('paused')
  expect(document.querySelector('.traveler')).toBeNull()
  expect(screen.getByTestId('flow').dataset.view).toBe(view)
  fireEvent.click(screen.getByText('Start'))
  await focus()
  fireEvent.animationEnd(document.querySelector('.traveler')!)
  expect(phase()).toBe('waiting')
  expect(screen.getByRole('status').textContent).toBe('1 / 5')
})
it('supports changing workflows while busy, Escape cancellation, and selector focus return', async () => {
  render(<App />)
  mode('Workflow Explorer')
  select('upload-image')
  fireEvent.click(screen.getByText('Start'))
  await focus()
  expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(
    false,
  )
  select('open-document')
  act(() => vi.advanceTimersByTime(60000))
  expect(phase()).toBe('preview')
  expect(document.querySelectorAll('[data-node]')).toHaveLength(6)
  expect(document.querySelector('.traveler')).toBeNull()
  const windowEscape = vi.fn()
  window.addEventListener('keydown', windowEscape)
  fireEvent.keyDown(screen.getByRole('button', { name: 'Close workflow' }), {
    key: 'Escape',
  })
  expect(windowEscape).not.toHaveBeenCalled()
  window.removeEventListener('keydown', windowEscape)
  expect(phase()).toBe('selecting')
  expect(document.activeElement).toBe(screen.getByRole('combobox'))
  expect(screen.queryByTestId('flow')).toBeNull()
})
it('opens leaf details directly without changing workflow, selection, or camera', async () => {
  render(<App />)
  mode('Workflow Explorer')
  select('upload-image')
  expect(screen.queryByRole('button', { name: 'Inspect Catalog' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Catalog' }))
  fireEvent.click(screen.getByText('Pan test canvas'))
  fireEvent.click(screen.getByText('Start'))
  await focus()
  fireEvent.animationEnd(document.querySelector('.traveler')!)
  const view = screen.getByTestId('flow').dataset.view,
    state = phase()
  const info = screen.getByRole('button', { name: 'Inspect Processing' })
  fireEvent.click(info)
  expect(screen.getByRole('dialog', { name: 'Processing' })).toBeTruthy()
  fireEvent.click(
    screen.getByRole('button', { name: 'Close component details' }),
  )
  expect(phase()).toBe(state)
  expect(screen.getByRole('status').textContent).toBe('1 / 5')
  expect(screen.getByTestId('flow').dataset.view).toBe(view)
  expect(
    screen
      .getByRole('button', { name: 'Catalog' })
      .getAttribute('aria-pressed'),
  ).toBe('true')
  expect(document.activeElement).toBe(info)
  select('open-document')
  expect(screen.queryByRole('button', { name: 'Inspect Rendering' })).toBeNull()
  expect(
    screen.queryByRole('button', { name: 'Explore inside Rendering' }),
  ).toBeNull()
  expect(screen.getByRole('button', { name: 'Inspect Documents' })).toBeTruthy()
})
