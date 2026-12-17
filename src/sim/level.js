import { TILE } from '../config.js';
import { PROPS } from '../levels/props.js';

/**
 * Turns level data (in tiles) into world-space geometry. Anything not carved
 * out as floor is wall, so a level can never have a hole in its boundary.
 */
export function buildLevel(def) {
  const { cols, rows } = def;
  const grid = new Array(cols * rows).fill(null);
  const rooms = new Array(cols * rows).fill(null); // room id per cell; doorways have none
  for (const [floor, x, y, w, h, room = null] of def.floors) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        grid[j * cols + i] = floor;
        rooms[j * cols + i] = room;
      }
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : grid[y * cols + x]);

  // Merge wall cells into few large rects: fewer rays tests, fewer seams.
  const used = new Uint8Array(cols * rows);
  const walls = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y * cols + x] || used[y * cols + x]) continue;
      let w = 1;
      while (x + w < cols && !grid[y * cols + x + w] && !used[y * cols + x + w]) w++;
      let h = 1;
      scan: while (y + h < rows) {
        for (let i = x; i < x + w; i++) if (grid[(y + h) * cols + i] || used[(y + h) * cols + i]) break scan;
        h++;
      }
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) used[j * cols + i] = 1;
      walls.push({ x: x * TILE, y: y * TILE, w: w * TILE, h: h * TILE, tall: true, wall: true });
    }
  }

  const px = (o) => ({ ...o, x: o.x * TILE, y: o.y * TILE });

  // Props are placed by the centre of their footprint.
  const props = def.props.map((p, i) => {
    const spec = PROPS[p.t];
    if (!spec) throw new Error(`Unknown prop "${p.t}"`);
    const w = p.w ? p.w * TILE : spec.w;
    const d = p.d ? p.d * TILE : spec.d;
    return { ...p, key: i, spec, w, d, x: p.x * TILE - w / 2, y: p.y * TILE - d / 2 };
  });

  const solids = [...walls];
  for (const p of props) {
    if (!p.spec.solid) continue;
    const s = p.spec.solidRect;
    const r = s ? { x: p.x + s[0], y: p.y + s[1], w: s[2], h: s[3] } : { x: p.x, y: p.y, w: p.w, h: p.d };
    solids.push({ ...r, tall: p.spec.cover === 'tall' });
  }

  const doors = def.doors.map((d) => {
    const door = { ...px(d), w: d.w * TILE, h: TILE, tall: true, door: true };
    return door;
  });

  return {
    def,
    cols,
    rows,
    width: cols * TILE,
    height: rows * TILE,
    grid,
    rooms,
    at,
    walls,
    props,
    solids,
    doors,
    // Curtains on a beat, and solid light that a lever switches off. Both are optional.
    beams: (def.beams ?? []).map((b) => ({ ...px(b), w: b.w * TILE, h: b.h * TILE })),
    fields: (def.fields ?? []).map((f) => ({ ...px(f), w: f.w * TILE, h: f.h * TILE, tall: false, glass: true })),
    lights: def.lights.map((l) => ({ ...l, x: l.x * TILE, y: l.y * TILE, r: l.r * TILE })),
    guards: def.guards.map((g) => ({ ...g, route: g.route.map(px), lockRoute: g.lockRoute?.map(px) })),
    cameras: def.cameras.map(px),
    drones: (def.drones ?? []).map((d) => ({ ...d, route: d.route.map(px) })),
    interactables: def.interactables.map(px),
    zones: def.zones.map((z) => ({ ...px(z), w: z.w * TILE, h: z.h * TILE })),
    start: px(def.start),
  };
}
