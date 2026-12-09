/** Renderer-only world-space origins and local grid cells. Membership and names
 * still come from the canonical atlas. Every row/column follows a platform axis. */
export const PLATFORM_PADDING = 32
export const BUILDING_PITCH = 200
export const ISLANDS: Record<
  string,
  {
    x: number
    y: number
    slots: [number, number][]
    titleOffset?: { x: number; y: number }
  }
> = {
  client: { x: 0, y: 0, slots: [[0, 0]] },
  services: {
    x: 258,
    y: 0,
    // Use the open front-edge corridor for this longer district name.
    titleOffset: { x: -120, y: 6 },
    slots: [
      [0, 0],
      [1, 0],
    ],
  },
  assets: {
    x: 656,
    y: 202,
    slots: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  },
  editor: {
    x: 0,
    y: 332,
    slots: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 0],
      [0, 1],
    ],
  },
  storage: {
    x: 668,
    y: 372,
    slots: [
      [0, 0],
      [0, 1],
    ],
  },
  collaboration: {
    x: 856,
    y: 382,
    slots: [
      [0, 0],
      [0, 1],
    ],
  },
}
