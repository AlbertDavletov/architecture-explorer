import type { Place } from '../graph/layout'
import type { WorkflowGraph } from './projection'

export const WORKFLOW_CARD = { width: 224, height: 112 }
const { width, height } = WORKFLOW_CARD
const dx = width + 72,
  dy = height + 72

export function flowPlaces(graph: WorkflowGraph, compact: boolean) {
  const columns = Math.max(1, Math.min(compact ? 2 : 3, graph.nodes.length))
  const rows = Math.ceil(graph.nodes.length / columns)
  const cells = Array.from({ length: rows * columns }, (_, i) => ({
    x: i % columns,
    y: Math.floor(i / columns),
  }))
  const order = graph.nodes.map((_, i) =>
    Math.floor(i / columns) % 2
      ? Math.floor(i / columns) * columns + columns - 1 - (i % columns)
      : i,
  )
  const index = new Map(graph.nodes.map((n, i) => [n.id, i]))
  const score = (positions: number[]) =>
    graph.edges.reduce((sum, e) => {
      const a = cells[positions[index.get(e.from)!]],
        b = cells[positions[index.get(e.to)!]]
      const diagonal = a.x !== b.x && a.y !== b.y
      const distance =
        Math.abs(a.x - b.x) * dx +
        Math.abs(a.y - b.y) * dy -
        (a.x !== b.x ? width : height)
      const obstructed = positions.some((cell) => {
        const c = cells[cell]
        return (
          (a.y === b.y &&
            c.y === a.y &&
            c.x > Math.min(a.x, b.x) &&
            c.x < Math.max(a.x, b.x)) ||
          (a.x === b.x &&
            c.x === a.x &&
            c.y > Math.min(a.y, b.y) &&
            c.y < Math.max(a.y, b.y))
        )
      })
      return (
        sum +
        distance +
        (diagonal ? 24 : 0) +
        (obstructed ? 160 : 0) +
        (b.y < a.y ? 10 : 0)
      )
    }, 0)
  // Keep the first interaction at the top left, reading left to right. Improve local adjacency by
  // deterministic moves/swaps, including unused cells; cap passes for large inputs.
  for (let pass = 0; pass < 12; pass++) {
    let best = score(order),
      next = order
    for (let i = 2; i < order.length; i++)
      for (let cell = 2; cell < cells.length; cell++) {
        if (order[i] === cell) continue
        const candidate = [...order],
          j = candidate.indexOf(cell)
        candidate[i] = cell
        if (j >= 0) candidate[j] = order[i]
        const cost = score(candidate)
        if (cost < best) {
          best = cost
          next = candidate
        }
      }
    if (next === order) break
    order.splice(0, order.length, ...next)
  }
  // For the PoC's small graphs, compare every remaining grid assignment. At
  // eight nodes this is at most 5,040 cases; larger inputs keep the bounded
  // move/swap result above instead of entering a factorial search.
  if (graph.nodes.length <= 8) {
    let best = score(order)
    const candidate = [0, 1].slice(0, graph.nodes.length)
    const visit = () => {
      if (candidate.length === graph.nodes.length) {
        const cost = score(candidate)
        if (cost < best) {
          best = cost
          order.splice(0, order.length, ...candidate)
        }
        return
      }
      for (let cell = 2; cell < cells.length; cell++) {
        if (candidate.includes(cell)) continue
        candidate.push(cell)
        visit()
        candidate.pop()
      }
    }
    visit()
  }
  return new Map(
    graph.nodes.map((node, i) => {
      const cell = cells[order[i]],
        box = { x: cell.x * dx, y: cell.y * dy, width, height }
      return [node.id, { box, inside: box, scale: 1, childScale: 1 }]
    }),
  ) as Map<string, Place>
}
