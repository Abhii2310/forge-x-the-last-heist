import { DeductionPuzzle } from '../../sim/puzzles/deduction.js';

/** The key safe's own little screen, with a log that has lost some characters. */
export class DeductionView {
  constructor(it, host) {
    this.host = host;
    this.it = it.deduction;
    this.puzzle = new DeductionPuzzle(it.deduction);
    this.cursor = 0;
  }

  how(touch) {
    return touch ? 'Tap a card to pick it, then press Release.' : 'Click a card to pick it, then press Release. Or use arrows and E.';
  }

  build(board) {
    const { ask, columns, records } = this.it;
    board.innerHTML =
      `<p class="ask">${ask}</p><div class="log"><div class="row head">${columns.map((c) => `<span>${c}</span>`).join('')}</div>` +
      records.map((r, i) => `<button class="row" data-i="${i}" tabindex="-1"><span>${r.id}</span>${r.cells.map((c) => `<span>${c.replaceAll('█', '<i>█</i>')}</span>`).join('')}</button>`).join('') +
      '</div><button class="release" tabindex="-1">Release card</button>';
    this.rows = [...board.querySelectorAll('button.row')];
    board.onpointerdown = (e) => {
      const row = e.target.closest('button.row');
      if (row) {
        this.cursor = Number(row.dataset.i);
        this.host.sound('click');
        this.#paint();
      }
      if (e.target.closest('.release')) this.#release();
    };
    this.host.status('5 slots on record');
    this.#paint();
  }

  assist() {
    const out = this.puzzle.ruleOutNext();
    if (!out) this.cursor = this.it.records.findIndex((r) => r.id === this.puzzle.answer);
    this.#paint();
    return out ? `Crossed one off. ${out.why}` : 'Only one card is left. Release it.';
  }

  #release() {
    if (this.host.done) return;
    const { id } = this.it.records[this.cursor];
    if (this.puzzle.ruledOut.has(id)) return;
    const { ok, why } = this.puzzle.choose(id);
    if (ok) {
      this.host.status(`Slot ${id} released.`);
      this.host.solve(700);
    } else {
      this.host.status(why, true);
      this.host.sound('deny');
      this.host.fail();
    }
    this.#paint();
  }

  #paint() {
    this.rows.forEach((el, i) => {
      el.classList.toggle('picked', i === this.cursor);
      el.classList.toggle('out', this.puzzle.ruledOut.has(this.it.records[i].id));
    });
  }

  key(e) {
    const n = this.rows.length;
    if (['ArrowUp', 'KeyW'].includes(e.code)) this.cursor = (this.cursor + n - 1) % n;
    else if (['ArrowDown', 'KeyS'].includes(e.code)) this.cursor = (this.cursor + 1) % n;
    else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#release();
    else return false;
    this.#paint();
    return true;
  }
}
