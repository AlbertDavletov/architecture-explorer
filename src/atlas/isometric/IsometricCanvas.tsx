import { SignalEdge } from '../../graph/SignalEdge'
import { SignalLegend } from '../../ui/SignalLegend'
import { Icon } from '../../ui/Icon'
import { ArtifactMarkers } from '../artifacts/markers'
import { atlasScene } from '../scene'
import type { AtlasRendererProps } from '../renderer'
import {
  building,
  corners,
  overview,
  polygon,
  project,
  projectEdge,
} from './geometry'
import { useCamera } from './useCamera'

export function IsometricCanvas(props: AtlasRendererProps) {
  const {
      atlas,
      workflow,
      playback,
      selected,
      onInspect,
      artifact,
      active,
      size,
    } = props,
    scene = atlasScene(
      atlas,
      workflow,
      playback,
      selected,
      onInspect,
      artifact,
      active,
    ),
    camera = useCamera(
      overview(atlas, { ...size, height: Math.max(1, size.height - 76) }),
      active && !playback.busy,
    ),
    nodes = [...scene.components].sort((a, b) => {
      const pa = atlas.layout.places.get(a.id)!.box,
        pb = atlas.layout.places.get(b.id)!.box
      return project(pa.x, pa.y).y - project(pb.x, pb.y).y
    })
  return (
    <>
      <div className="atlas-map-caption">
        <span>Fixed isometric · Equal heights</span>
        <button
          className="atlas-overview"
          onClick={camera.reset}
          disabled={!active || playback.busy}
        >
          Overview
        </button>
      </div>
      <svg
        className="atlas-isometric"
        ref={camera.surface}
        {...camera.events}
        tabIndex={active ? 0 : -1}
        aria-label="Isometric atlas; drag to pan, scroll to zoom. Keyboard: arrows, plus, minus, Home."
        data-view={JSON.stringify(camera.view)}
      >
        <g
          transform={`translate(${camera.view.x} ${camera.view.y}) scale(${camera.view.zoom})`}
        >
          <g className="city-platforms">
            {atlas.groups.map((g) => {
              const p = project(g.x + 16, g.y + 24)
              return (
                <g key={g.id} data-region-id={g.id}>
                  <polygon
                    className="city-platform-shadow"
                    points={polygon(corners(g, -7))}
                  />
                  <polygon
                    className="city-platform"
                    points={polygon(corners(g))}
                  />
                  <text x={p.x} y={p.y}>
                    {g.name}
                  </text>
                </g>
              )
            })}
          </g>
          <g className="city-buildings">
            {nodes.map((n) => {
              const shape = building(atlas.layout.places.get(n.id)!.box)
              return (
                <g
                  key={n.id}
                  data-building-id={n.id}
                  data-height={shape.height}
                  className={`city-building ${n.data.emphasis}${n.data.selected ? ' selected' : ''}${n.data.arriving ? ' arriving' : ''}`}
                >
                  <polygon
                    className="city-front"
                    points={polygon(shape.front)}
                  />
                  <polygon className="city-side" points={polygon(shape.side)} />
                  <polygon className="city-roof" points={polygon(shape.roof)} />
                </g>
              )
            })}
          </g>
          <g className="city-connections">
            {scene.edges.map((e) => (
              <g
                key={e.id}
                data-edge-id={e.id}
                data-direction={e.data!.backwards ? 'reverse' : 'forward'}
              >
                <SignalEdge
                  data={projectEdge(e).data}
                  sourceX={0}
                  sourceY={0}
                  targetX={0}
                  targetY={0}
                />
              </g>
            ))}
          </g>
          {nodes.map((n) => {
            // The scene already owns selection, emphasis and completed artifact markers.
            const d = n.data,
              p = building(atlas.layout.places.get(n.id)!.box).label
            return (
              <foreignObject
                key={n.id}
                x={p.x - 104}
                y={p.y - 48}
                width={208}
                height={96}
                className="city-label"
                data-label-id={n.id}
              >
                <div className="city-label-content">
                  <button
                    className={`atlas-node ${d.component.color} ${d.emphasis}${d.selected ? ' selected' : ''}${d.arriving ? ' arriving' : ''}`}
                    aria-label={d.component.name}
                    aria-pressed={!!d.selected}
                    aria-controls="atlas-inspector"
                    data-component-id={n.id}
                    disabled={!active}
                    onClick={(e) => onInspect(n.id, e.currentTarget)}
                  >
                    <span className="atlas-node-icon">
                      <Icon name={d.component.icon} size={20} />
                    </span>
                    <span>
                      <strong>{d.component.name}</strong>
                      <small>{d.context}</small>
                    </span>
                  </button>
                  <ArtifactMarkers markers={d.markers} />
                </div>
              </foreignObject>
            )
          })}
        </g>
      </svg>
      <div className="atlas-legend-bar">
        <SignalLegend />
      </div>
    </>
  )
}
