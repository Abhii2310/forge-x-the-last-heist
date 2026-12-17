import { StampPuzzle } from '../../sim/puzzles/stamp.js';

const grid = (size, on) => `<i class="mark" style="--n:${size}">${Array.from({ length: size * size }, (_, i) => `<b class="${on.includes(i) ? 'on' : ''}"></b>`).join('')}</i>`;

/** Dr. Sen's stamp desk: three stamps follow a rule, and the player inks the fourth. */
export class StampView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new StampPuzzle(it.stamp);
    this.cursor = 0;
  }

  how(touch) {
    return `The stamps on the cards change by a rule. ${touch ? 'Tap' : 'Click'} squares to ink the next one, then press Stamp.${touch ? '' : ' Keys: arrows, E, and Enter to stamp.'}`;
  }

  build(board) {
    board.innerHTML = '<div class="cards-row"></div><div class="ink-row"><div class="inkpad"></div><button class="press" tabindex="-1">Stamp</button></div>';
    this.row = board.querySelector('.cards-row');
    this.pad = board.querySelector('.inkpad');
    board.onpointerdown = (e) => {
      if (this.host.done) return;
      if (e.target.closest('.press')) return this.#press();
      const cell = e.target.closest('.inkpad button');
      if (cell) this.#toggle(Number(cell.dataset.i));
    };
    this.#load();
  }

  #load() {
    const { now, round, rounds } = this.puzzle;
    this.row.innerHTML = `${now.shown.map((s) => `<span>${grid(now.size, s)}</span>`).join('<em>›</em>')}<em>›</em><span class="next">?</span>`;
    this.pad.style.setProperty('--n', now.size);
    this.pad.innerHTML = Array.from({ length: now.size ** 2 }, (_, i) => `<button data-i="${i}" tabindex="-1" aria-label="Square ${i + 1}"></button>`).join('');
    this.cells = [...this.pad.children];
    this.cursor = 0;
    this.host.status(`Record ${round + 1} of ${rounds.length}`);
    this.#paint();
  }

  #toggle(i) {
    this.cursor = i;
    this.puzzle.toggle(i);
    this.host.sound('click');
    this.#paint();
  }

  #press() {
    const { why } = this.puzzle.now;
    const result = this.puzzle.press();
    if (result === 'wrong') {
      this.host.sound('deny');
      this.host.fail();
      this.host.status('That’s not the next one. Look at how each stamp differs from the last.', true);
      return;
    }
    this.host.sound('switch');
    if (result === 'solved') {
      this.host.status(why);
      this.host.solve(900);
      return;
    }
    this.host.sound('note2');
    this.#load();
    this.host.status(`Yes. ${why}`);
  }

  assist() {
    const i = this.puzzle.fixNext();
    if (i < 0) return 'Those squares are all right. Press Stamp.';
    this.cursor = i;
    this.host.sound('click');
    this.#paint();
    this.cells[i].classList.remove('helped');
    void this.cells[i].offsetWidth;
    this.cells[i].classList.add('helped');
    return this.puzzle.right ? 'That’s the last square. Press Stamp.' : 'Put one square right for you.';
  }

  #paint() {
    this.cells.forEach((el, i) => {
      el.classList.toggle('on', this.puzzle.ink.has(i));
      el.classList.toggle('cursor', i === this.cursor);
    });
  }

  key(e) {
    const { size } = this.puzzle.now;
    const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
    if (d) {
      const x = Math.max(0, Math.min(size - 1, (this.cursor % size) + d[0]));
      const y = Math.max(0, Math.min(size - 1, Math.floor(this.cursor / size) + d[1]));
      this.cursor = y * size + x;
      this.#paint();
    } else if (['KeyE', 'Space'].includes(e.code)) !e.repeat && !this.host.done && this.#toggle(this.cursor);
    else if (e.code === 'Enter') !e.repeat && !this.host.done && this.#press();
    else return false;
    return true;
  }
}
