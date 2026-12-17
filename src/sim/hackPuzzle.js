import { rng } from '../core/rng.js';

// Directions: 0 N, 1 E, 2 S, 3 W. A tile is a bitmask of open sides.
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const rotate = (mask, times) => {
  for (let i = 0; i < times; i++) mask = ((mask << 1) | (mask >> 3)) & 15;
  return mask;
};

/**
 * Signal routing: rotate tiles until the phone (left edge) reaches the target
 * (right edge). Every board is cut from a real route, so it is always solvable.
 */
export class HackPuzzle {
  constructor({ size = 3, seed = 1 } = {}) {
    this.size = size;
    this.random = rng(seed);
    this.#generate();
  }

  #generate() {
    const { size, random } = this;
    this.inRow = random.int(0, size - 1);
    this.outRow = random.int(0, size - 1);
    const route = this.#route();
    this.route = route;
    this.base = new Array(size * size).fill(0);
    route.forEach((cell, i) => {
      const prev = i === 0 ? 3 : this.#dir(cell, route[i - 1]);
      const next = i === route.length - 1 ? 1 : this.#dir(cell, route[i + 1]);
      this.base[cell] = (1 << prev) | (1 << next);
    });
    for (let i = 0; i < this.base.length; i++) {
      if (!this.base[i]) this.base[i] = random.pick([0b0101, 0b0011, 0b0011, 0b0111]);
    }
    this.turns = this.base.map(() => random.int(0, 3));
    if (this.solved) this.turns[route[0]] += 1;
  }

  #dir(a, b) {
    const { size } = this;
    if (b === a - size) return 0;
    if (b === a + 1) return 1;
    if (b === a + size) return 2;
    return 3;
  }

  /** Random self-avoiding walk from entry to exit (depth-first, shuffled). */
  #route() {
    const { size, random } = this;
    const goal = this.outRow * size + size - 1;
    const seen = new Set();
    const walk = (cell, path) => {
      path.push(cell);
      if (cell === goal) return path;
      seen.add(cell);
      const x = cell % size;
      const y = Math.floor(cell / size);
      const order = [0, 1, 2, 3].sort(() => random() - 0.5);
      for (const d of order) {
        const nx = x + DX[d];
        const ny = y + DY[d];
        const id = ny * size + nx;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size || seen.has(id)) continue;
        const found = walk(id, path);
        if (found) return found;
      }
      path.pop();
      return null;
    };
    return walk(this.inRow * size, []);
  }

  mask(i) {
    return rotate(this.base[i], this.turns[i] % 4);
  }

  turn(i) {
    this.turns[i] += 1; // keeps counting up so the UI always rotates clockwise
  }

  /** Turn the first wrong tile of the original route. Returns it, or -1 if all are right. */
  fixNext() {
    const i = this.route.find((c) => this.mask(c) !== this.base[c]);
    if (i === undefined) return -1;
    while (this.mask(i) !== this.base[i]) this.turn(i);
    return i;
  }

  /** Cells currently carrying signal from the phone. */
  get lit() {
    const { size } = this;
    const start = this.inRow * size;
    const lit = new Set();
    if (!(this.mask(start) & 8)) return lit;
    const queue = [start];
    lit.add(start);
    while (queue.length) {
      const cell = queue.pop();
      const x = cell % size;
      const y = Math.floor(cell / size);
      for (let d = 0; d < 4; d++) {
        if (!(this.mask(cell) & (1 << d))) continue;
        const nx = x + DX[d];
        const ny = y + DY[d];
        const id = ny * size + nx;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size || lit.has(id)) continue;
        if (this.mask(id) & (1 << ((d + 2) % 4))) {
          lit.add(id);
          queue.push(id);
        }
      }
    }
    return lit;
  }

  get solved() {
    const exit = this.outRow * this.size + this.size - 1;
    return this.lit.has(exit) && Boolean(this.mask(exit) & 2);
  }
}
