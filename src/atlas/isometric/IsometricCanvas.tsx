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
} from './geometry'
import { useCamera } from './useCamera'
import { cityCurves } from './curves'

export function IsometricCanvas({
  atlas,
  workflow,
  playback,
  selected,
  onInspect,
  artifact,
  artifactReservations,
  active,
  size,
}: AtlasRendererProps) {
  const city = useMemo(() => createCity(atlas), [atlas]),
    routes = useMemo(
      () =>
        cityCurves(
          atlas,
          city,
          artifactReservations,
          new Set(workflow?.edges.map((e) => e.id)),
        ),
      [atlas, city, artifactReservations, workflow],
    ),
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
      overview(
        atlas,
        { ...size, height: Math.max(1, size.height - 76) },
        city,
        false,
        routes,
      ),
      active && !playback.busy,
      (surface) => {
        const rect = surface.getBoundingClientRect(),
          panel = surface
            .closest('.atlas-app')
            ?.querySelector('.atlas-inspector')
            ?.getBoundingClientRect(),
          available = { width: rect.width, height: rect.height }
        // Docked panels already shrink the SVG. Only subtract actual overlay.
        if (
          panel &&
          panel.left < rect.right &&
          panel.right > rect.left &&
          panel.top < rect.bottom
        ) {
          if (panel.width < rect.width * 0.8)
            available.width = Math.max(1, panel.left - rect.left - 12)
          else available.height = Math.max(1, panel.top - rect.top - 12)
        }
        return overview(atlas, available, city, true, routes)
      },
    ),
    byId = new Map(scene.components.map((n) => [n.id, n])),
    edges = scene.edges
      .map((e) => ({
        ...e,
        data: {
          ...e.data!,
          origin: { x: 0, y: 0 },
          scale: 1,
          path: routes.get(e.id)!.path,
          route: undefined,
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
              const top = d.platform,
                bottom = corners(d.box, -PLATFORM_DEPTH)
              return (
                <g
                  key={d.id}
                  data-region-id={d.id}
                  className={`city-district district-${d.id}`}
                >
                  <polygon
                    className="city-platform-shadow"
                    points={polygon(
                      bottom.map((p) => ({ x: p.x + 6, y: p.y + 7 })),
                    )}
                  />
                  <polygon
                    className="city-platform-front"
                    points={polygon([top[2], top[3], bottom[3], bottom[2]])}
                  />
                  <polygon
                    className="city-platform-side"
                    points={polygon([top[1], top[2], bottom[2], bottom[1]])}
                  />
                  <polygon className="city-platform" points={polygon(top)} />
                  <path
                    className="city-grid"
                    d={d.grid
                      .map(([a, b]) => `M ${a.x} ${a.y} L ${b.x} ${b.y}`)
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
                  className={`city-building district-${b.district} ${d.emphasis}${d.selected ? ' selected' : ''}${d.arriving ? ' arriving' : ''}`}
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
                  <rect className="city-nameplate" {...b.nameBox} rx={6} />
                  <text className="city-name" x={b.label.x} y={b.label.y}>
                    {d.component.name}
                  </text>
                  {!!d.markers.length && (
                    <foreignObject
                      data-marker-owner={id}
                      className="city-artifacts"
                      x={b.marker.x - 126}
                      y={b.marker.y}
                      width={252}
                      height={34}
                    >
                      <ArtifactMarkers markers={d.markers} />
                    </foreignObject>
                  )}
                </g>
              )
            })}
          </g>
          {/* Foreground routing plane: names/geometry can never occlude a traveler.
            Roof anchors and the exact shared curve keep execution attached to geometry. */}
          <g className="city-connections">
            {edges.map((e) => {
              const curve = routes.get(e.id)!,
                first = curve.start,
                last = curve.end
              return (
                <g
                  key={e.id}
                  data-edge-id={e.id}
                  data-source={e.source}
                  data-target={e.target}
                  data-direction={e.data!.backwards ? 'reverse' : 'forward'}
                  className={e.data!.signal ? 'city-active-route' : ''}
                >
                  <path className="city-route-halo" d={curve.path} />
                  <SignalEdge
                    data={e.data}
                    sourceX={0}
                    sourceY={0}
                    targetX={0}
                    targetY={0}
                  />
                  {[first, last].map(({ x, y }, i) => (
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
        <SignalLegend showArtifacts={!!artifact} />
      </div>
    </>
  )
}
