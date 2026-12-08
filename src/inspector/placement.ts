type Rect = { x: number; y: number; width: number; height: number }
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y
// Keep the usual right overlay unless it covers the selected atlas card.
// No camera changes; fall back to the right on a viewport too small to fit both.
export function avoidTrigger(
  anchor: Rect,
  panel: { width: number; height: number },
  viewport: { width: number; height: number },
) {
  const margin = 16,
    home = { x: viewport.width - panel.width - margin, y: margin }
  const candidates = [
    home,
    { x: anchor.x - panel.width - margin, y: anchor.y },
    { x: anchor.x + anchor.width + margin, y: anchor.y },
    { x: home.x, y: anchor.y + anchor.height + margin },
    { x: home.x, y: anchor.y - panel.height - margin },
  ].map((p) => ({
    x: Math.max(margin, Math.min(p.x, viewport.width - panel.width - margin)),
    y: Math.max(margin, Math.min(p.y, viewport.height - panel.height - margin)),
  }))
  return (
    candidates.find((p) => !overlaps({ ...p, ...panel }, anchor)) ??
    candidates[0]
  )
}
