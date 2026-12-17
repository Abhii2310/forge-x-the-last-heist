/**
 * Wire parts into one chain from the supply to the load. A wire only holds if
 * the voltage leaving one part is what the next expects, and no part may be
 * left out. A part without `in` is the supply; one without `out` is the load.
 */
export class CircuitPuzzle {
  constructor(parts) {
    this.parts = parts;
    this.links = new Map(); // from id -> to id
    this.source = parts.find((p) => p.in === undefined);
    this.load = parts.find((p) => p.out === undefined);
  }

  part(id) {
    return this.parts.find((p) => p.id === id);
  }

  /** Order of a and b doesn't matter at the two ends. Result: wired | mismatch | loop | none */
  connect(a, b) {
    if (a === b) return 'none';
    if (b === this.source.id || a === this.load.id) [a, b] = [b, a];
    if (b === this.source.id) return 'none';
    const from = this.part(a);
    const to = this.part(b);
    if (from.out !== to.in) return 'mismatch';
    for (let id = b; id; id = this.links.get(id)) if (id === a) return 'loop';
    for (const [f, t] of this.links) if (t === b) this.links.delete(f);
    this.links.set(a, b);
    return 'wired';
  }

  /** The first wire of the full chain that isn't in place yet, as [from, to]. */
  get nextWire() {
    const walk = (chain) => {
      const last = this.part(chain.at(-1));
      if (last === this.load) return chain.length === this.parts.length ? chain : null;
      for (const p of this.parts) {
        const found = p.in === last.out && !chain.includes(p.id) && walk([...chain, p.id]);
        if (found) return found;
      }
      return null;
    };
    const chain = walk([this.source.id]);
    const i = chain.findIndex((id, k) => k < chain.length - 1 && this.links.get(id) !== chain[k + 1]);
    return i < 0 ? null : [chain[i], chain[i + 1]];
  }

  /** Pull out every wire touching a part. */
  cut(id) {
    for (const [f, t] of [...this.links]) if (f === id || t === id) this.links.delete(f);
  }

  clear() {
    this.links.clear();
  }

  /** Ids carrying current, starting at the supply. */
  get live() {
    const out = [];
    for (let id = this.source.id; id; id = this.links.get(id)) out.push(id);
    return out;
  }

  /** The load has power but something was skipped, so the cut-out trips. */
  get bypassed() {
    const { live } = this;
    return live.at(-1) === this.load.id && live.length < this.parts.length;
  }

  get solved() {
    const { live } = this;
    return live.at(-1) === this.load.id && live.length === this.parts.length;
  }
}
