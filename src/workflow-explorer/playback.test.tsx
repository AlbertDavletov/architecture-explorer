import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import {
  ARRIVAL_HOLD,
  FOCUS_DWELL,
  STATIC_DWELL,
  useWorkflow,
} from '../workflows/useWorkflow'
import { getComponentDetails } from '../inspector/details'
import { projectWorkflow } from './projection'
import { layoutWorkflow } from './layout'
import { workflowScene } from './scene'

const workflows = createWorkflowCatalog(architecture)
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const focus = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(FOCUS_DWELL)
  })
function setup(index = 0, reduced = false) {
  const h = renderHook(
    ({ workflow }) => useWorkflow(workflow, architecture, undefined, reduced),
    { initialProps: { workflow: workflows[index] } },
  )
  const graph = projectWorkflow(workflows[index], architecture),
    layout = layoutWorkflow(graph, false)
  const scene = (active = true) =>
    workflowScene(
      graph,
      layout,
      h.result.current,
      active,
      'processing',
      vi.fn(),
      getComponentDetails,
      vi.fn(),
    )
  act(() => h.result.current.preview())
  return { ...h, graph, layout, scene }
}
it.each(workflows.map((w, index) => ({ ...w, index })))(
  '$name executes exact endpoints without hierarchy or camera work',
  async (workflow) => {
    const folded = vi.spyOn(architecture, 'project').mockImplementation(() => {
      throw new Error('Flat playback must not aggregate')
    })
    const h = setup(workflow.index)
    const positions = h.scene().nodes.map((n) => n.position)
    expect(h.scene().edges.some((e) => e.data?.signal)).toBe(false)
    for (let i = 0; i < workflow.steps.length; i++) {
      act(() => {
        if (!i) h.result.current.start()
        else h.result.current.next()
        h.result.current.next()
      })
      expect(h.result.current.index).toBe(i)
      expect(h.result.current.status).toBe('focusing')
      expect(h.scene().edges.some((e) => e.data?.signal)).toBe(false)
      await focus()
      const signals = h.scene().edges.filter((e) => e.data?.signal)
      expect(signals).toHaveLength(1)
      expect(signals[0].id).toBe(h.graph.steps[i].edgeId)
      expect(h.result.current.arrival).toBeUndefined()
      expect(h.scene().nodes.map((n) => n.position)).toEqual(positions)
      act(() => signals[0].data!.signal!.finish())
      expect(h.result.current.completedCount).toBe(i + 1)
      expect(h.result.current.arrival?.component).toBe(workflow.steps[i].to)
      act(() => vi.advanceTimersByTime(ARRIVAL_HOLD + 60000))
      expect(h.result.current.index).toBe(i)
      expect(h.result.current.arrival).toBeUndefined()
      expect(h.scene().nodes.map((n) => n.position)).toEqual(positions)
    }
    expect(h.result.current.status).toBe('completed')
    act(() => h.result.current.start())
    expect(h.result.current.completedCount).toBe(0)
    expect(h.result.current.index).toBe(0)
    expect(h.scene().nodes.map((n) => n.position)).toEqual(positions)
    expect(folded).not.toHaveBeenCalled()
  },
)
it.each(['focusing', 'animating', 'waiting'] as const)(
  'suspends %s without autoplay or late completion',
  async (phase) => {
    const h = setup()
    act(() => h.result.current.start())
    if (phase !== 'focusing') await focus()
    const stale = h.result.current.finish
    if (phase === 'waiting') act(() => stale())
    act(() => h.result.current.suspend())
    expect(h.scene(false).edges.some((e) => e.data?.signal)).toBe(false)
    act(() => {
      stale()
      vi.advanceTimersByTime(60000)
    })
    expect(h.result.current.status).toBe(
      phase === 'waiting' ? 'waiting' : 'paused',
    )
    expect(h.result.current.completedCount).toBe(phase === 'waiting' ? 1 : 0)
    if (phase !== 'waiting') {
      act(() => h.result.current.start())
      await focus()
      act(() => stale())
      expect(h.result.current.status).toBe('animating')
      expect(h.result.current.index).toBe(0)
      act(() => h.result.current.finish())
      expect(h.result.current.status).toBe('waiting')
    }
  },
)
it('repeats an interrupted later step with Next without skipping progress', async () => {
  const h = setup()
  act(() => h.result.current.start())
  await focus()
  act(() => h.result.current.finish())
  act(() => h.result.current.next())
  await focus()
  const stale = h.result.current.finish
  act(() => h.result.current.suspend())
  expect(h.result.current.index).toBe(1)
  expect(h.result.current.completedCount).toBe(1)
  act(() => h.result.current.next())
  await focus()
  act(() => stale())
  expect(h.result.current.completedCount).toBe(1)
  act(() => h.result.current.finish())
  expect(h.result.current.completedCount).toBe(2)
})
it('switches workflows during animation and rejects old completion and measurement callbacks', async () => {
  const h = setup()
  act(() => h.result.current.start())
  await focus()
  const stale = h.result.current.finish,
    measure = h.result.current.measure
  act(() => {
    h.result.current.preview()
    h.rerender({ workflow: workflows[1] })
  })
  act(() => {
    stale()
    measure(1)
    vi.advanceTimersByTime(60000)
  })
  expect(h.result.current.status).toBe('preview')
  expect(h.result.current.completedCount).toBe(0)
  act(() => h.result.current.start())
  await focus()
  act(() => stale())
  expect(h.result.current.status).toBe('animating')
  act(() => h.result.current.close())
  act(() => vi.advanceTimersByTime(60000))
  expect(h.result.current.status).toBe('closed')
})
it('finishes a finite reduced-motion step then waits indefinitely', async () => {
  const h = setup(0, true)
  act(() => h.result.current.start())
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  expect(h.scene().edges.filter((e) => e.data?.signal?.reduced)).toHaveLength(1)
  act(() => vi.advanceTimersByTime(STATIC_DWELL))
  expect(h.result.current.status).toBe('waiting')
  act(() => vi.advanceTimersByTime(60000))
  expect(h.result.current.index).toBe(0)
})

it('animates repeated logical steps independently on the same visual edge', async () => {
  const workflow = {
    ...workflows[0],
    steps: [workflows[0].steps[0], { ...workflows[0].steps[0], id: 'repeat' }],
  }
  const graph = projectWorkflow(workflow, architecture)
  const layout = layoutWorkflow(graph, false)
  const h = renderHook(() =>
    useWorkflow(workflow, architecture, undefined, false),
  )
  const shown = () =>
    workflowScene(
      graph,
      layout,
      h.result.current,
      true,
      undefined,
      vi.fn(),
      getComponentDetails,
      vi.fn(),
    )
  act(() => h.result.current.preview())
  act(() => h.result.current.start())
  await focus()
  const first = shown().edges[0].data!.signal!
  act(() => first.finish())
  act(() => h.result.current.next())
  await focus()
  const second = shown().edges[0].data!.signal!
  expect(shown().edges).toHaveLength(1)
  expect(second.token).not.toBe(first.token)
  act(() => first.finish())
  expect(h.result.current.completedCount).toBe(1)
  act(() => second.finish())
  expect(h.result.current.completedCount).toBe(2)
  expect(h.result.current.status).toBe('completed')
})
