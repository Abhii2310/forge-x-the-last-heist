// Solids are axis-aligned rects: { x, y, w, h, tall }.
// `tall` blocks sight always; low solids block sight only for a crouching target;
// `glass` stops bodies but never sight.

export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export const turnTowards = (from, to, step) => {
  const d = angleDiff(to, from);
  return Math.abs(d) <= step ? to : from + Math.sign(d) * step;
};

export const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** Distance along a unit ray to a rect, or Infinity. Writes the hit side to `out.ny`. */
function rayRect(ox, oy, dx, dy, r, out) {
  let tmin = -Infinity;
  let tmax = Infinity;
  let ny = 0;
  if (dx === 0) {
    if (ox < r.x || ox > r.x + r.w) return Infinity;
  } else {
    const a = (r.x - ox) / dx;
    const b = (r.x + r.w - ox) / dx;
    tmin = Math.min(a, b);
    tmax = Math.max(a, b);
  }
  if (dy === 0) {
    if (oy < r.y || oy > r.y + r.h) return Infinity;
  } else {
    const a = (r.y - oy) / dy;
    const b = (r.y + r.h - oy) / dy;
    const near = Math.min(a, b);
    if (near > tmin) {
      tmin = near;
      ny = dy < 0 ? 1 : -1;
    }
    tmax = Math.min(tmax, Math.max(a, b));
  }
  if (tmax < Math.max(tmin, 0) || tmin < 0) return Infinity; // rays starting inside pass through
  out.ny = ny;
  return tmin;
}

const tmp = { ny: 0 };

/** Nearest hit for a unit ray. `ny` is 1 when a south-facing side was hit. */
export function raycast(solids, ox, oy, dx, dy, max, lowBlocks = false) {
  let t = max;
  let ny = 0;
  for (const s of solids) {
    if (s.glass || (!s.tall && !lowBlocks)) continue;
    const d = rayRect(ox, oy, dx, dy, s, tmp);
    if (d < t) {
      t = d;
      ny = tmp.ny;
    }
  }
  return { t, ny };
}

export function lineClear(solids, ax, ay, bx, by, lowBlocks = false) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d < 0.001) return true;
  return raycast(solids, ax, ay, (bx - ax) / d, (by - ay) / d, d, lowBlocks).t >= d;
}

/** Push a circle out of every solid it overlaps. Gives smooth sliding round corners. */
export function resolveCircle(solids, body, radius) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const s of solids) {
      const nx = Math.max(s.x, Math.min(body.x, s.x + s.w));
      const ny = Math.max(s.y, Math.min(body.y, s.y + s.h));
      const dx = body.x - nx;
      const dy = body.y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 >= radius * radius) continue;
      moved = true;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        body.x = nx + (dx / d) * radius;
        body.y = ny + (dy / d) * radius;
      } else {
        // Centre is inside: leave by the nearest side.
        const sides = [body.x - s.x, s.x + s.w - body.x, body.y - s.y, s.y + s.h - body.y];
        const i = sides.indexOf(Math.min(...sides));
        if (i === 0) body.x = s.x - radius;
        else if (i === 1) body.x = s.x + s.w + radius;
        else if (i === 2) body.y = s.y - radius;
        else body.y = s.y + s.h + radius;
      }
    }
    if (!moved) return;
  }
}

/**
 * Polygon seen from a point across an arc. Used for guard cones (gameplay
 * readout and torch light) so what you see is exactly what the guard sees.
 */
export function viewPolygon(solids, ox, oy, angle, half, range, rays, lowBlocks = false) {
  const near = solids.filter(
    (s) =>
      (s.tall || lowBlocks) &&
      s.x < ox + range && s.x + s.w > ox - range && s.y < oy + range && s.y + s.h > oy - range
  );
  const pts = [];
  for (let i = 0; i <= rays; i++) {
    const a = angle - half + (2 * half * i) / rays;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const hit = raycast(near, ox, oy, dx, dy, range, lowBlocks);
    pts.push({ x: ox + dx * hit.t, y: oy + dy * hit.t, south: hit.ny === 1 && hit.t < range });
  }
  return pts;
}
