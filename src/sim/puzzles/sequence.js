const CHECK = {
  before: (o, a, b) => o.indexOf(a) < o.indexOf(b),
  next: (o, a, b) => o.indexOf(b) === o.indexOf(a) + 1,
  last: (o, a) => o.at(-1) === a,
  first: (o, a) => o[0] === a,
};

export const obeys = (order, rules) => rules.every(({ rule: [kind, ...args] }) => CHECK[kind](order, ...args));

/** Every order that satisfies the rules. A fair puzzle has exactly one. */
export function solutions(ids, rules) {
  const perms = (rest) => (rest.length < 2 ? [rest] : rest.flatMap((x) => perms(rest.filter((y) => y !== x)).map((p) => [x, ...p])));
  return perms(ids).filter((o) => obeys(o, rules));
}

/** Throw switches in the order the printed rules imply. */
export class SequencePuzzle {
  constructor({ switches, rules }) {
    this.ids = switches.map(([id]) => id);
    [this.order] = solutions(this.ids, rules);
    this.thrown = [];
  }

  get solved() {
    return this.thrown.length === this.ids.length;
  }

  /** @returns {'on'|'solved'|'wrong'|'none'} a mistake resets every switch */
  throw(id) {
    if (this.thrown.includes(id)) return 'none';
    if (this.order[this.thrown.length] !== id) {
      this.thrown = [];
      return 'wrong';
    }
    this.thrown.push(id);
    return this.solved ? 'solved' : 'on';
  }
}
