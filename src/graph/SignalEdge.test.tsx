import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { EdgeProps } from '@xyflow/react'
import { SignalEdge, type MapEdge } from './SignalEdge'
import { workflowSignalDuration } from '../workflows/signalDuration'

afterEach(cleanup)
const props = {
  id: 'test',
  sourceX: 0,
  sourceY: 0,
  targetX: 84,
  targetY: 0,
  data: {
    kind: 'data',
    backwards: true,
    lane: 0,
    vertical: false,
    scale: 1,
    exposure: 'steady',
    origin: { x: 0, y: 0 },
  },
} as EdgeProps<MapEdge>
it('renders static architecture with a directional arrow and no signal dot', () => {
  const h = render(
    <svg>
      <SignalEdge {...props} />
    </svg>,
  )
  expect(h.container.querySelector('.traveler')).toBeNull()
  expect(
    h.container.querySelector('.signal-direction')?.getAttribute('d'),
  ).toBe('M 3 -3 L -2 0 L 3 3')
})
it('uses the same adaptive duration for CSS and fallback and preserves direction', () => {
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: () => 84,
  })
  const measure = vi.fn()
  const finish = vi.fn()
  const h = render(
    <svg>
      <SignalEdge
        {...props}
        data={{
          ...props.data!,
          signal: { token: '1/0', reduced: false, measure, finish },
        }}
      />
    </svg>,
  )
  const duration = workflowSignalDuration(84)
  expect(measure).toHaveBeenCalledWith(duration)
  expect(
    (h.container.querySelector('.traveler') as SVGElement).style
      .animationDuration,
  ).toBe(`${duration}ms`)
  expect(h.container.querySelectorAll('.traveler')).toHaveLength(1)
  fireEvent.animationEnd(h.container.querySelector('.traveler')!)
  expect(finish).toHaveBeenCalledTimes(1)
  expect(
    (h.container.querySelector('.traveler') as SVGElement).style
      .animationDirection,
  ).toBe('reverse')
  h.rerender(
    <svg>
      <SignalEdge
        {...props}
        data={{
          ...props.data!,
          signal: { token: '1/0', reduced: true, measure, finish },
        }}
      />
    </svg>,
  )
  expect(h.container.querySelector('.traveler.reduced')).not.toBeNull()
})

it('uses one explicit curve for drawing, arrow, traveler and measured completion', () => {
  const path = 'M 10 20 C 40 -80 100 -20 130 60',
    measure = vi.fn(),
    finish = vi.fn()
  Object.defineProperty(SVGElement.prototype, 'getTotalLength', {
    configurable: true,
    value: function (this: SVGElement) {
      expect(this.getAttribute('d')).toBe(path)
      return 220
    },
  })
  const h = render(
    <svg>
      <SignalEdge
        {...props}
        data={{
          ...props.data!,
          path,
          origin: { x: 7, y: 9 },
          signal: { token: 'curve', reduced: false, measure, finish },
        }}
      />
    </svg>,
  )
  expect(
    h.container.querySelector('.signal-visual>path')?.getAttribute('d'),
  ).toBe(path)
  for (const e of h.container.querySelectorAll<SVGElement>(
    '.traveler,.signal-direction',
  ))
    expect(e.style.offsetPath).toBe(`path('${path}')`)
  expect(measure).toHaveBeenCalledWith(workflowSignalDuration(220))
  expect(h.container.querySelector('.signal')?.getAttribute('transform')).toBe(
    'translate(7 9) scale(1)',
  )
  fireEvent.animationEnd(h.container.querySelector('.traveler')!)
  expect(finish).toHaveBeenCalledOnce()
})
