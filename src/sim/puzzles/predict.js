/**
 * Watch a drone fly a few steps, work out its rule, say where it goes next.
 * Each round is { start, moves, shown }: the moves repeat for ever unless
 * `grow` is set, when every step is written out.
 */
export class PredictPuzzle {
  constructor({ size, rounds }) {
    this.size = size;
    this.rounds = rounds.map((r) => {
      const path = [[...r.start]];
      for (let i = 0; path.length <= r.shown; i++) {
        const [dx, dy] = r.moves[i % r.moves.length];
        const [x, y] = path.at(-1);
        path.push([x + dx, y + dy]);
      }
      return { ...r, path: path.slice(0, -1), answer: path.at(-1) };
    });
    this.round = 0;
  }

  get now() {
    return this.rounds[this.round];
  }

  get solved() {
    return this.round >= this.rounds.length;
  }

  /** @returns {'right'|'solved'|'wrong'} */
  guess(x, y) {
    if (this.solved) return 'solved';
    const [ax, ay] = this.now.answer;
    if (x !== ax || y !== ay) return 'wrong';
    this.round += 1;
    return this.solved ? 'solved' : 'right';
  }
}
