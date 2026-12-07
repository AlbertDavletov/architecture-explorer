import { expect, it } from 'vitest'
import { metrics } from './metrics'
import type { Point } from '../../src/workflow-explorer/geometry'

function measure(paths: Point[][]) {
  return metrics({
    places: new Map(),
    bounds: { x: 0, y: 0, width: 40, height: 40 },
    edges: paths.map((route, i) => ({
      id: String(i),
      from: 'a',
      to: 'b',
      source: 'a',
      target: 'b',
      kind: 'data' as const,
      backwards: false,
      origin: { x: 0, y: 0, width: 0, height: 0 },
      route,
    })),
  })
}
it('counts a crossing at a polyline bend once, but excludes shared route endpoints', () => {
  expect(
    measure([
      [
        [0, 20],
        [20, 20],
        [20, 40],
      ],
      [
        [20, 0],
        [20, 20],
        [40, 20],
      ],
    ]).crossings,
  ).toBe(1)
  expect(
    measure([
      [
        [0, 0],
        [20, 0],
      ],
      [
        [0, 0],
        [0, 20],
      ],
    ]).crossings,
  ).toBe(0)
})
it('measures overlapping collinear segments separately from transverse crossings', () => {
  const result = measure([
    [
      [0, 20],
      [40, 20],
    ],
    [
      [10, 20],
      [30, 20],
    ],
  ])
  expect(result.crossings).toBe(0)
  expect(result.sharedLength).toBe(20)
  expect(result.length).toBe(60)
})
