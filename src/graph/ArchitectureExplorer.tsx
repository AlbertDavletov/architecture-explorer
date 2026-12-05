import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { ReactFlow, ReactFlowProvider } from '@xyflow/react'
import { ancestry, components } from '../model/architecture'
import { ComponentNode, type MapNode } from '../graph/ComponentNode'
import { SignalEdge, type MapEdge } from '../graph/SignalEdge'
import { buildWorld, type Size } from '../graph/layout'
import { scene } from '../graph/scene'
import { useSemanticZoom } from '../graph/useSemanticZoom'
import { Icon } from '../ui/Icon'
import { SignalLegend } from '../ui/SignalLegend'
import { useReducedMotion } from '../ui/useReducedMotion'
import { getComponentDetails } from '../inspector/details'
import { ComponentInspector } from '../inspector/ComponentInspector'

const nodeTypes = { component: ComponentNode }
const edgeTypes = { signal: SignalEdge }

function Map({
  canvas,
  size,
  active,
}: {
  canvas: RefObject<HTMLDivElement | null>
  size: Size
  active: boolean
}) {
  const vertical = size.width < 660
  const world = useMemo(() => buildWorld(vertical), [vertical])
  const reduced = useReducedMotion()
  const nav = useSemanticZoom(world, size, reduced, canvas)
  const [inspected, setInspected] = useState<{
    id: string
    trigger: HTMLButtonElement
  }>()
  const baseGraph = useMemo(
    () =>
      scene(
        world,
        nav.parent,
        nav.journey,
        nav.selected,
        nav.explored,
        nav.select,
        nav.enter,
      ),
    [
      world,
      nav.parent,
      nav.journey,
      nav.selected,
      nav.explored,
      nav.select,
      nav.enter,
    ],
  )
  const graph = {
    ...baseGraph,
    nodes: baseGraph.nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        inspect:
          node.data.interactive && getComponentDetails(node.id)
            ? (trigger: HTMLButtonElement) =>
                setInspected({ id: node.id, trigger })
            : undefined,
      },
    })),
  }
  const path = ancestry(nav.parent)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!active || e.key !== 'Escape' || e.defaultPrevented || inspected)
        return
      if (nav.selected && nav.selected !== nav.parent) nav.select()
      else if (nav.parent) nav.back(components.get(nav.parent)?.parent)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [nav.selected, nav.parent, nav.back, nav.select, active, inspected])
  return (
    <>
      <ReactFlow<MapNode, MapEdge>
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={nav.home}
        minZoom={nav.minZoom}
        maxZoom={nav.maxZoom}
        onPaneClick={() => nav.select()}
        panOnDrag={!nav.navigating}
        zoomOnPinch={!nav.navigating}
        zoomOnScroll={!nav.navigating}
        zoomOnDoubleClick={false}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        preventScrolling
        proOptions={{ hideAttribution: true }}
      />
      <nav className="breadcrumbs" aria-label="Architecture path">
        <span className="brand-mark">
          <Icon name="brand" size={19} />
        </span>
        <button
          disabled={nav.navigating}
          aria-current={!nav.parent ? 'location' : undefined}
          title={nav.parent ? 'Return to system overview' : 'Recenter overview'}
          onClick={() => nav.back()}
        >
          System overview
        </button>
        {path.map((item, i) => (
          <Fragment key={item.id}>
            <Icon name="chevron" size={13} />
            <button
              disabled={nav.navigating || i === path.length - 1}
              aria-current={i === path.length - 1 ? 'location' : undefined}
              onClick={() => nav.back(item.id)}
            >
              {item.name}
            </button>
          </Fragment>
        ))}
      </nav>
      {inspected && (
        <ComponentInspector
          component={components.get(inspected.id)!}
          details={getComponentDetails(inspected.id)!}
          trigger={inspected.trigger}
          onClose={() => setInspected(undefined)}
        />
      )}
      <SignalLegend />
    </>
  )
}
export function ArchitectureExplorer({ active }: { active: boolean }) {
  const canvas = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>()
  useLayoutEffect(() => {
    const el = canvas.current!
    const measure = () =>
      setSize({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <section className="canvas" ref={canvas} aria-label="Architecture canvas">
      <ReactFlowProvider>
        {size && <Map canvas={canvas} size={size} active={active} />}
      </ReactFlowProvider>
    </section>
  )
}
