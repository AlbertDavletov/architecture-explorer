import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { projectWorkflow } from '../workflow-explorer/projection'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import { Storyboard, progressLabel } from './Storyboard'
const graph = projectWorkflow(
  createWorkflowCatalog(architecture)[0],
  architecture,
)
const playback = (
  status: string,
  index: number,
  completedCount: number,
  busy = false,
) => ({ status, index, completedCount, busy }) as WorkflowPlayback
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
it('distinguishes preview, execution, waiting and completed progress', () => {
  expect(progressLabel(playback('preview', 0, 0), 5)).toBe('Preview · 5 steps')
  expect(progressLabel(playback('animating', 2, 2, true), 5)).toBe(
    'Running step 3 of 5',
  )
  expect(progressLabel(playback('waiting', 2, 3), 5)).toBe(
    '3 of 5 steps completed',
  )
  expect(progressLabel(playback('completed', 4, 5), 5)).toBe(
    'Completed · 5 of 5 steps',
  )
})
it('keeps every numbered step and endpoint accessible with one detailed row', () => {
  render(<Storyboard graph={graph} playback={playback('completed', 4, 5)} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(5)
  expect(document.querySelectorAll('.step-endpoints')).toHaveLength(5)
  expect(document.querySelectorAll('.step-description')).toHaveLength(1)
  expect(document.querySelectorAll('.focused')).toHaveLength(1)
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})
it('does not move the list while the focused row remains in its viewport', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      return (
        this.tagName === 'OL'
          ? { top: 300, bottom: 700, height: 400 }
          : { top: 350, bottom: 430, height: 80 }
      ) as DOMRect
    },
  )
  const { rerender } = render(
    <Storyboard graph={graph} playback={playback('focusing', 1, 1, true)} />,
  )
  const list = screen.getByRole('list')
  list.scrollTop = 12
  rerender(<Storyboard graph={graph} playback={playback('waiting', 1, 2)} />)
  expect(list.scrollTop).toBe(12)
})
