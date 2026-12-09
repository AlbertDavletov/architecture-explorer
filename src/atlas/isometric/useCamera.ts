import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Viewport, XYPosition } from '@xyflow/react'
import { zoomAt } from './geometry'

/** Local camera only: no animation loop, workflow timing or automatic following. */
export function useCamera(
  home: Viewport,
  enabled: boolean,
  frame?: (surface: SVGSVGElement) => Viewport,
) {
  const [view, setView] = useState(home),
    surface = useRef<SVGSVGElement>(null),
    pointers = useRef(new Map<number, XYPosition>())
  useEffect(() => {
    const el = surface.current
    if (!el || !enabled) {
      pointers.current.clear()
      return
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      setView((v) =>
        zoomAt(
          v,
          { x: e.clientX - r.x, y: e.clientY - r.y },
          Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.003),
        ),
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [enabled])
  const position = (e: PointerEvent) => {
    const r = surface.current!.getBoundingClientRect()
    return { x: e.clientX - r.x, y: e.clientY - r.y }
  }
  const end = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId)
  }
  const reset = () =>
    setView(frame && surface.current ? frame(surface.current) : home)
  return {
    surface,
    view,
    reset,
    events: {
      onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
        if (
          !enabled ||
          e.button !== 0 ||
          (e.target as Element).closest('button, [role="button"]')
        )
          return
        pointers.current.set(e.pointerId, position(e))
        e.currentTarget.setPointerCapture(e.pointerId)
      },
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => {
        const before = pointers.current.get(e.pointerId)
        if (!enabled || !before) return
        const after = position(e),
          other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1]
        if (other) {
          const distance = Math.hypot(before.x - other.x, before.y - other.y),
            nextDistance = Math.hypot(after.x - other.x, after.y - other.y)
          if (distance > 1)
            setView((v) => {
              const result = zoomAt(
                v,
                { x: (before.x + other.x) / 2, y: (before.y + other.y) / 2 },
                nextDistance / distance,
              )
              return {
                ...result,
                x: result.x + (after.x - before.x) / 2,
                y: result.y + (after.y - before.y) / 2,
              }
            })
        } else
          setView((v) => ({
            ...v,
            x: v.x + after.x - before.x,
            y: v.y + after.y - before.y,
          }))
        pointers.current.set(e.pointerId, after)
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onKeyDown: (e: React.KeyboardEvent<SVGSVGElement>) => {
        if (!enabled || e.target !== e.currentTarget) return
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [40, 0],
          ArrowRight: [-40, 0],
          ArrowUp: [0, 40],
          ArrowDown: [0, -40],
        }
        if (moves[e.key]) {
          e.preventDefault()
          const [x, y] = moves[e.key]
          setView((v) => ({ ...v, x: v.x + x, y: v.y + y }))
        }
        if (['+', '=', '-'].includes(e.key)) {
          e.preventDefault()
          const r = e.currentTarget.getBoundingClientRect()
          setView((v) =>
            zoomAt(
              v,
              { x: r.width / 2, y: r.height / 2 },
              e.key === '-' ? 1 / 1.15 : 1.15,
            ),
          )
        }
        if (e.key === 'Home') {
          e.preventDefault()
          reset()
        }
      },
    },
  }
}
