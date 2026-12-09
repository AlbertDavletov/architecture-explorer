import type { Rect } from '@xyflow/react'
import type { Atlas } from '../model'
import type { ArtifactTimeline } from '../artifacts/model'
import { artifactMarkers } from '../artifacts/markers'
import type { City } from './geometry'
/** Screen-facing annotation reservations, independent of the current step.
 * Reserve every frame of the selected tour so routes never jump on arrival. */
export function annotationBoxes(
  _atlas: Atlas,
  city: City,
  artifact?: ArtifactTimeline,
): Rect[] {
  const boxes = [...city.buildings.values()].map((b) => b.nameBox)
  for (const d of city.districts) boxes.push(d.titleBox)
  const markerWidths = new Map<string, number>()
  artifact?.frames.forEach((_, i) => {
    for (const [id, markers] of artifactMarkers(artifact, i)) {
      const width = Math.min(
        252,
        markers.reduce((sum, m) => sum + m.label.length * 13 + 36, 0) +
          (markers.length - 1) * 5,
      )
      markerWidths.set(id, Math.max(width, markerWidths.get(id) ?? 0))
    }
  })
  for (const [id, width] of markerWidths) {
    const p = city.buildings.get(id)!.marker
    boxes.push({ x: p.x - width / 2, y: p.y - 2, width, height: 36 })
  }
  return boxes
}
