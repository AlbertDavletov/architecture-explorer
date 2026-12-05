import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import type { WorkflowPlayback } from '../workflows/useWorkflow'
import { projectWorkflow } from './projection'
import { WorkflowStepList } from './WorkflowStepList'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
it('scrolls the list itself to a current row below a short mobile viewport', () => {
  const graph = projectWorkflow(
    createWorkflowCatalog(architecture)[0],
    architecture,
  )
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      if (this.tagName === 'OL')
        return { top: 400, bottom: 460, height: 60 } as DOMRect
      return { top: 470, bottom: 518, height: 48 } as DOMRect
    },
  )
  render(
    <WorkflowStepList
      graph={graph}
      active
      playback={
        { status: 'animating', index: 1, completedCount: 1 } as WorkflowPlayback
      }
    />,
  )
  expect(screen.getByRole('list').scrollTop).toBe(58)
  expect(screen.getAllByRole('listitem')[1].getAttribute('aria-current')).toBe(
    'step',
  )
})
it('does not scroll a preview or inactive view', () => {
  const graph = projectWorkflow(
    createWorkflowCatalog(architecture)[0],
    architecture,
  )
  const box = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  const h = render(
    <WorkflowStepList
      graph={graph}
      active
      playback={
        { status: 'preview', index: 0, completedCount: 0 } as WorkflowPlayback
      }
    />,
  )
  h.rerender(
    <WorkflowStepList
      graph={graph}
      active={false}
      playback={
        { status: 'paused', index: 2, completedCount: 2 } as WorkflowPlayback
      }
    />,
  )
  expect(box).not.toHaveBeenCalled()
})
