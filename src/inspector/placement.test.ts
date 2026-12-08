import { expect, it } from 'vitest'
import { avoidTrigger } from './placement'
it('keeps the right overlay when the selected card is unobscured', () => {
  expect(
    avoidTrigger(
      { x: 400, y: 120, width: 208, height: 96 },
      { width: 340, height: 400 },
      { width: 1440, height: 900 },
    ),
  ).toEqual({ x: 1084, y: 16 })
})
it('moves the overlay beside a right-hand card without changing the camera', () => {
  expect(
    avoidTrigger(
      { x: 1144, y: 240, width: 167, height: 77 },
      { width: 340, height: 560 },
      { width: 1440, height: 900 },
    ),
  ).toEqual({ x: 788, y: 240 })
})
it('keeps a bounded overlay when there is no space to avoid the selected card', () => {
  expect(
    avoidTrigger(
      { x: 100, y: 16, width: 600, height: 600 },
      { width: 340, height: 560 },
      { width: 720, height: 650 },
    ),
  ).toEqual({ x: 364, y: 16 })
})
