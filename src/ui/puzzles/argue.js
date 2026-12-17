import { ArguePuzzle } from '../../sim/puzzles/argue.js';

/** Core layer 2, the reason: answer FORGE X with the one record that proves it wrong. */
export class ArgueView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new ArguePuzzle(it.argue);
    this.cursor = 0;
    this.typed = 0;
  }

  how(touch) {
    return `FORGE X says why it won’t let go. ${touch ? 'Tap' : 'Click'} the record that proves it wrong.`;
  }

  build(board) {
    board.innerHTML = '<p class="claim" aria-live="polite"></p><div class="records"></div>';
    this.claim = board.querySelector('.claim');
    this.list = board.querySelector('.records');
    board.onpointerdown = (e) => {
      const el = e.target.closest('.records button');
      if (el) this.#show(Number(el.dataset.i));
    };
    this.#load();
  }

  #load() {
    this.say = this.puzzle.now.says;
    this.typed = 0;
    this.cursor = 0;
    this.list.innerHTML = this.puzzle.now.options.map((o, i) => `<button data-i="${i}" tabindex="-1">${o.text}</button>`).join('');
    this.buttons = [...this.list.children];
    this.host.status(`Layer 2, the reason. Claim ${this.puzzle.round + 1} of ${this.puzzle.claims.length}`);
    this.#paint();
  }

  #show(i) {
    const { puzzle, host } = this;
    if (host.done || this.wait > 0 || puzzle.tried.has(i)) return;
    this.cursor = i;
    const { reply } = puzzle.now.options[i];
    const result = puzzle.show(i);
    this.say = reply;
    this.typed = 0;
    if (result === 'wrong') {
      host.sound('deny');
      host.fail();
    } else {
      host.sound(result === 'solved' ? 'power' : 'note3');
      this.right = i;
      this.wait = 0.8 + reply.length * 0.03;
      this.over = result === 'solved';
    }
    this.#paint();
  }

  assist() {
    if (this.wait > 0) return null;
    const i = this.puzzle.fixNext();
    this.#paint();
    if (i >= 0) return 'Not that one. I’ve crossed it out.';
    return 'There’s only one record left. Show it that.';
  }

  update(dt) {
    if (this.typed < this.say.length) {
      this.typed = Math.min(this.say.length, this.typed + dt * 70);
      this.claim.textContent = this.say.slice(0, Math.ceil(this.typed));
    }
    if (!(this.wait > 0)) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.right = undefined;
    if (this.over) this.host.solve(300);
    else this.#load();
  }

  #paint() {
    this.buttons.forEach((el, i) => {
      el.classList.toggle('out', this.puzzle.tried.has(i));
      el.classList.toggle('shown', i === this.right);
      el.classList.toggle('cursor', i === this.cursor);
    });
  }

  key(e) {
    const n = this.buttons.length;
    const digit = e.code.match(/^(?:Digit|Numpad)([1-3])$/)?.[1];
    if (digit) !e.repeat && this.#show(Number(digit) - 1);
    else if (['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'].includes(e.code)) this.cursor = (this.cursor + n - 1) % n;
    else if (['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD'].includes(e.code)) this.cursor = (this.cursor + 1) % n;
    else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#show(this.cursor);
    else return false;
    this.#paint();
    return true;
  }
}
