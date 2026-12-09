/** Presentation coordinates in the projected ground plane, not architecture data.
 * Slots follow each district's existing member order. The generous pitch reserves
 * a nameplate, full silhouette and two artifact tabs before any routes are drawn. */
export const ISLANDS: Record<
  string,
  { x: number; y: number; slots: number[][] }
> = {
  client: { x: 110, y: 170, slots: [[0, 0]] },
  services: {
    x: 490,
    y: 170,
    slots: [
      [-105, 0],
      [105, 0],
    ],
  },
  assets: {
    x: 1070,
    y: 170,
    slots: [
      [-200, 0],
      [0, 0],
      [200, 0],
    ],
  },
  editor: {
    x: 310,
    y: 470,
    slots: [
      [-200, 0],
      [-100, 200],
      [100, 200],
      [200, 0],
      [0, 0],
    ],
  },
  storage: {
    x: 850,
    y: 470,
    slots: [
      [0, 0],
      [0, 200],
    ],
  },
  collaboration: {
    x: 1200,
    y: 470,
    slots: [
      [0, 0],
      [0, 200],
    ],
  },
}
