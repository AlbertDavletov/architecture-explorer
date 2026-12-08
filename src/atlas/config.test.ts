import { expect, it } from 'vitest'
import fixture from './atlas.json'
import { architecture } from '../model/architecture'
import { createWorkflowCatalog } from '../workflows/catalog'
import { createAtlas } from './model'
const workflows = createWorkflowCatalog(architecture)
it('preserves reviewed v1.2 card dimensions and exact geography after extracting JSON', () => {
  const atlas = createAtlas(architecture, workflows)
  expect(
    [...atlas.layout.places].map(([id, p]) => [
      id,
      p.box.x,
      p.box.y,
      p.box.width,
      p.box.height,
    ]),
  ).toEqual([
    ['shell', 24, 72, 208, 96],
    ['ui', 24, 296, 208, 96],
    ['authoring', 304, 296, 208, 96],
    ['rendering', 24, 464, 208, 96],
    ['document-state', 304, 464, 208, 96],
    ['history', 24, 632, 208, 96],
    ['gateway', 608, 72, 208, 96],
    ['document-service', 608, 240, 208, 96],
    ['uploads', 912, 72, 208, 96],
    ['processing', 912, 240, 208, 96],
    ['catalog', 912, 408, 208, 96],
    ['records', 608, 464, 208, 96],
    ['files', 608, 632, 208, 96],
    ['sessions', 912, 632, 208, 96],
    ['notifications', 912, 800, 208, 96],
  ])
})
it.each([
  (c: typeof fixture) => {
    c.regions[0].id = c.regions[1].id
  },
  (c: typeof fixture) => {
    c.regions[0].members = ['missing']
  },
  (c: typeof fixture) => {
    c.regions[0].members = ['ui']
  },
  (c: typeof fixture) => {
    c.regions[0].members = []
  },
  (c: typeof fixture) => {
    c.regions[1].columns = 0
  },
  (c: typeof fixture) => {
    c.regions[1].columns = 1.5
  },
  (c: typeof fixture) => {
    c.regions[1].x = NaN
  },
  (c: typeof fixture) => {
    c.spacing.columnGap = -1
  },
  (c: typeof fixture) => {
    c.regions[0].description = ''
  },
  (c: typeof fixture) => {
    c.regions[1].y = 0
  },
  (c: typeof fixture) => {
    c.regions[1].members = c.regions[1].members.filter(
      (id) => id !== 'rendering',
    )
  },
])('rejects invalid authored configuration (%#)', (change) => {
  const config = structuredClone(fixture)
  change(config)
  expect(() => createAtlas(architecture, workflows, config)).toThrow()
})
