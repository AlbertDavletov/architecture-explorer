import { useMemo } from 'react'
import './city.css'
import { SignalEdge } from '../../graph/SignalEdge'
import { SignalLegend } from '../../ui/SignalLegend'
import { ArtifactMarkers } from '../artifacts/markers'
import { atlasScene } from '../scene'
import type { AtlasRendererProps } from '../renderer'
import {
  BUILDING_HEIGHT,
  PLATFORM_DEPTH,
  corners,
  createCity,
  overview,
  polygon,
  project,
  projectEdge,
} from './geometry'
import { useCamera } from './useCamera'
import { annotationBoxes, annotationRouter } from './annotations'

export function IsometricCanvas({
  atlas,
  workflow,
  playback,
  selected,
  onInspect,
  artifact,
  active,
  size,
}: AtlasRendererProps) {
  const city = useMemo(() => createCity(atlas), [atlas]),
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
      overview(atlas, { ...size, height: Math.max(1, size.height - 76) }, city),
      active && !playback.busy,
    ),
    byId = new Map(scene.components.map((n) => [n.id, n])),
    routes = useMemo(() => {
      const avoid = annotationRouter(annotationBoxes(atlas, city, artifact))
      return new Map(
        scene.edges.map((e) => [
          e.id,
          avoid(projectEdge(e, city).data!.route!),
        ]),
      )
      // Scene emphasis changes per step; geometry depends only on these inputs.
    }, [city, workflow, artifact, atlas]),
    edges = scene.edges
      .map((e) => ({
        ...e,
        data: {
          ...e.data!,
          origin: { x: 0, y: 0 },
          scale: 1,
          route: routes.get(e.id)!,
        },
      }))
      .sort((a, b) => Number(!!a.data?.signal) - Number(!!b.data?.signal))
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
            {city.districts.map((d) => {
              const top = corners(d.box),
                bottom = corners(d.box, -PLATFORM_DEPTH),
                grid = []
              for (let x = d.box.x + 28; x < d.box.x + d.box.width; x += 28)
                grid.push([
                  project(x, d.box.y),
                  project(x, d.box.y + d.box.height),
                ])
              for (let y = d.box.y + 28; y < d.box.y + d.box.height; y += 28)
                grid.push([
                  project(d.box.x, y),
                  project(d.box.x + d.box.width, y),
                ])
              return (
                <g
                  key={d.id}
                  data-region-id={d.id}
                  className={`city-district district-${d.index}`}
                >
                  <polygon
                    className="city-platform-shadow"
                    points={polygon(
                      bottom.map((p) => ({ x: p.x + 6, y: p.y + 7 })),
                    )}
                  />
                  <polygon
                    className="city-platform-side"
                    points={polygon([top[1], top[2], bottom[2], bottom[1]])}
                  />
                  <polygon
                    className="city-platform-front"
                    points={polygon([top[2], top[3], bottom[3], bottom[2]])}
                  />
                  <polygon className="city-platform" points={polygon(top)} />
                  <path
                    className="city-grid"
                    d={grid
                      .map(([a, b]) => `M${a.x},${a.y}L${b.x},${b.y}`)
                      .join(' ')}
                  />
                </g>
              )
            })}
          </g>
          <g className="city-shadows">
            {city.ordered.map((id) => {
              const b = city.buildings.get(id)!
              return (
                <polygon
                  key={id}
                  className="city-building-shadow"
                  points={polygon([
                    b.base[0],
                    b.base[1],
                    { x: b.base[2].x + 26, y: b.base[2].y + 16 },
                    { x: b.base[3].x + 26, y: b.base[3].y + 16 },
                  ])}
                />
              )
            })}
          </g>
          <g className="city-buildings">
            {city.ordered.map((id) => {
              const n = byId.get(id)!,
                b = city.buildings.get(id)!,
                d = n.data
              return (
                <g
                  key={id}
                  data-building-id={id}
                  data-component-id={id}
                  data-height={b.height}
                  data-position={`${b.box.x},${b.box.y}`}
                  role="button"
                  tabIndex={active ? 0 : -1}
                  aria-label={d.component.name}
                  aria-pressed={d.selected}
                  aria-controls="atlas-inspector"
                  aria-disabled={!active}
                  className={`city-building ${d.emphasis}${d.selected ? ' selected' : ''}${d.arriving ? ' arriving' : ''}`}
                  onClick={(e) => {
                    if (active) onInspect(id, e.currentTarget)
                  }}
                  onKeyDown={(e) => {
                    if (active && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      e.stopPropagation()
                      onInspect(id, e.currentTarget)
                    }
                  }}
                >
                  <polygon className="city-front" points={polygon(b.front)} />
                  <polygon className="city-side" points={polygon(b.side)} />
                  <polygon className="city-roof" points={polygon(b.roof)} />
                  <polyline
                    className="city-cornice"
                    points={polygon(
                      corners(b.box, BUILDING_HEIGHT - 6).slice(1),
                    )}
                  />
                  <polyline
                    className="city-selection"
                    points={polygon([...b.base, b.base[0]])}
                  />
                </g>
              )
            })}
          </g>
          <g className="city-labels">
            {city.districts.map((d) => (
              <text
                key={d.id}
                className="city-district-name"
                x={d.label.x}
                y={d.label.y}
              >
                {d.name}
              </text>
            ))}
            {city.ordered.map((id) => {
              const d = byId.get(id)!.data,
                b = city.buildings.get(id)!
              return (
                <g key={id} data-label-id={id}>
                  <text className="city-name" x={b.label.x} y={b.label.y}>
                    {d.component.name}
                  </text>
                  {!!d.markers.length && (
                    <foreignObject
                      data-marker-owner={id}
                      className="city-artifacts"
                      x={b.marker.x - 102}
                      y={b.marker.y}
                      width={204}
                      height={28}
                    >
                      <ArtifactMarkers markers={d.markers} />
                    </foreignObject>
                  )}
                </g>
              )
            })}
          </g>
          {/* Foreground routing plane: names/geometry can never occlude a traveler.
            Roof ports and short vertical risers explicitly anchor both ends. */}
          <g className="city-connections">
            {edges.map((e) => {
              const route = e.data!.route!,
                first = route[0],
                last = route[route.length - 1]
              return (
                <g
                  key={e.id}
                  data-edge-id={e.id}
                  data-source={e.source}
                  data-target={e.target}
                  data-direction={e.data!.backwards ? 'reverse' : 'forward'}
                  className={e.data!.signal ? 'city-active-route' : ''}
                >
                  <path
                    className="city-route-halo"
                    d={route
                      .map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`)
                      .join(' ')}
                  />
                  <SignalEdge
                    data={e.data}
                    sourceX={0}
                    sourceY={0}
                    targetX={0}
                    targetY={0}
                  />
                  {[first, last].map(([x, y], i) => (
                    <circle
                      key={i}
                      className={`city-port ${e.data!.kind}`}
                      cx={x}
                      cy={y}
                      r={3.5}
                    />
                  ))}
                </g>
              )
            })}
          </g>
        </g>
      </svg>
      <div className="atlas-legend-bar">
        <SignalLegend />
      </div>
    </>
  )
}
