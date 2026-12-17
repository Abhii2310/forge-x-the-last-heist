import { NAV_CELL } from '../config.js';
import { resolveCircle } from './geometry.js';

/** Grid A* with line-of-walk smoothing, so guards walk naturally rather than in steps. */
export class NavGrid {
  constructor(width, height, solids, clearance = 11) {
    this.cols = Math.ceil(width / NAV_CELL);
    this.rows = Math.ceil(height / NAV_CELL);
    this.solids = solids;
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (const s of solids) {
      const x0 = Math.max(0, Math.floor((s.x - clearance) / NAV_CELL));
      const y0 = Math.max(0, Math.floor((s.y - clearance) / NAV_CELL));
      const x1 = Math.min(this.cols - 1, Math.floor((s.x + s.w + clearance) / NAV_CELL));
      const y1 = Math.min(this.rows - 1, Math.floor((s.y + s.h + clearance) / NAV_CELL));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const cx = (x + 0.5) * NAV_CELL;
          const cy = (y + 0.5) * NAV_CELL;
          const dx = cx - Math.max(s.x, Math.min(cx, s.x + s.w));
          const dy = cy - Math.max(s.y, Math.min(cy, s.y + s.h));
          if (dx * dx + dy * dy < clearance * clearance) this.blocked[y * this.cols + x] = 1;
        }
      }
    }
  }

  isOpen(cx, cy) {
    return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows && !this.blocked[cy * this.cols + cx];
  }

  /** Can one point be walked to from the other? Regions are worked out once per grid. */
  connected(ax, ay, bx, by) {
    const a = this.nearest(ax, ay);
    const b = this.nearest(bx, by);
    if (!a || !b) return false;
    this.regions ??= this.#flood();
    return this.regions[a[1] * this.cols + a[0]] === this.regions[b[1] * this.cols + b[0]];
  }

  #flood() {
    const { cols, rows } = this;
    const out = new Uint16Array(cols * rows);
    let id = 0;
    for (let i = 0; i < out.length; i++) {
      if (out[i] || this.blocked[i]) continue;
      out[i] = ++id;
      const todo = [i];
      while (todo.length) {
        const c = todo.pop();
        const x = c % cols;
        for (const n of [x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, c - cols, c + cols]) {
          if (n < 0 || n >= out.length || out[n] || this.blocked[n]) continue;
          out[n] = id;
          todo.push(n);
        }
      }
    }
    return out;
  }

  /** Closest walkable cell to a point, searching outward. */
  nearest(x, y) {
    const cx = Math.floor(x / NAV_CELL);
    const cy = Math.floor(y / NAV_CELL);
    for (let r = 0; r < 10; r++) {
      let best = null;
      let bestD = Infinity;
      for (let j = -r; j <= r; j++) {
        for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r || !this.isOpen(cx + i, cy + j)) continue;
          const d = Math.hypot((cx + i + 0.5) * NAV_CELL - x, (cy + j + 0.5) * NAV_CELL - y);
          if (d < bestD) {
            bestD = d;
            best = [cx + i, cy + j];
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  walkable(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(d / 5);
    for (let i = 0; i <= steps; i++) {
      const t = steps ? i / steps : 0;
      const x = Math.floor((ax + (bx - ax) * t) / NAV_CELL);
      const y = Math.floor((ay + (by - ay) * t) / NAV_CELL);
      if (!this.isOpen(x, y)) return false;
    }
    return true;
  }

  /** Would a body walking this line be stopped by something solid near where it starts? */
  #bumps(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    const r = 8.5;
    for (let q = 4; q <= Math.min(d, 64); q += 4) {
      const x = ax + ((bx - ax) * q) / d;
      const y = ay + ((by - ay) * q) / d;
      for (const s of this.solids) {
        const dx = x - Math.max(s.x, Math.min(x, s.x + s.w));
        const dy = y - Math.max(s.y, Math.min(y, s.y + s.h));
        if (dx * dx + dy * dy < r * r) return true;
      }
    }
    return false;
  }

  /** @returns {{x:number,y:number}[]|null} waypoints from just after start to goal */
  path(sx, sy, gx, gy) {
    const a = this.nearest(sx, sy);
    const b = this.nearest(gx, gy);
    if (!a || !b) return null;
    const { cols } = this;
    const start = a[1] * cols + a[0];
    const goal = b[1] * cols + b[0];
    const cost = new Float32Array(cols * this.rows).fill(Infinity);
    const from = new Int32Array(cols * this.rows).fill(-1);
    const heap = [];
    const push = (id, f) => {
      let i = heap.push([f, id]) - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          let m = i;
          const l = i * 2 + 1;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top[1];
    };
    const h = (id) => {
      const dx = Math.abs((id % cols) - b[0]);
      const dy = Math.abs(Math.floor(id / cols) - b[1]);
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
    };
    cost[start] = 0;
    push(start, h(start));
    const closed = new Uint8Array(cols * this.rows);
    while (heap.length) {
      const id = pop();
      if (id === goal) break;
      if (closed[id]) continue;
      closed[id] = 1;
      const x = id % cols;
      const y = Math.floor(id / cols);
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          if ((!i && !j) || !this.isOpen(x + i, y + j)) continue;
          if (i && j && (!this.isOpen(x + i, y) || !this.isOpen(x, y + j))) continue;
          const nid = (y + j) * cols + x + i;
          const c = cost[id] + (i && j ? 1.414 : 1);
          if (c < cost[nid]) {
            cost[nid] = c;
            from[nid] = id;
            push(nid, c + h(nid));
          }
        }
      }
    }
    if (goal !== start && from[goal] === -1) return null;
    const cells = [];
    for (let id = goal; id !== -1; id = from[id]) {
      cells.push({ x: ((id % cols) + 0.5) * NAV_CELL, y: (Math.floor(id / cols) + 0.5) * NAV_CELL });
    }
    cells.reverse();
    const out = [];
    let i = 0;
    while (i < cells.length - 1) {
      let j = cells.length - 1;
      while (j > i + 1 && !this.walkable(cells[i].x, cells[i].y, cells[j].x, cells[j].y)) j--;
      out.push(cells[j]);
      i = j;
    }
    if (!out.length) out.push(cells[0]);
    // Squeezed in beside something: step clear of it first, rather than walking into its corner.
    if (out[0] !== cells[0] && this.#bumps(sx, sy, out[0].x, out[0].y)) out.unshift(cells[0]);
    // Finish on the exact spot, not the centre of its cell.
    if (Math.floor(gx / NAV_CELL) === b[0] && Math.floor(gy / NAV_CELL) === b[1]) {
      out[out.length - 1] = { x: gx, y: gy };
    }
    return out;
  }
}

/** Moves a body along its path. Returns true on arrival. */
export function followPath(body, solids, speed, dt, radius) {
  if (!body.path?.length) return true;
  const target = body.path[0];
  const dx = target.x - body.x;
  const dy = target.y - body.y;
  const d = Math.hypot(dx, dy);
  const step = speed * dt;
  if (d <= step + 1) {
    body.x = target.x;
    body.y = target.y;
    body.path.shift();
    return body.path.length === 0;
  }
  body.x += (dx / d) * step;
  body.y += (dy / d) * step;
  body.heading = Math.atan2(dy, dx);
  resolveCircle(solids, body, radius);
  return false;
}
