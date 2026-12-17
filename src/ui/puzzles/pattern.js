import { PatternPuzzle } from '../../sim/puzzles/pattern.js';

const SHAPES = [
  '<path d="M50 20 82 76H18Z"/>',
  '<rect x="24" y="24" width="52" height="52"/>',
  '<circle cx="50" cy="50" r="29"/>',
  '<path d="M39 20h22v19h19v22H61v19H39V61H20V39h19Z"/>',
];
const NAMES = ['Triangle', 'Square', 'Circle', 'Cross'];

/** A camera's status lights, set around its lens. */
export class PatternView {
  constructor(it, host, attempt) {
    this.host = host;
    this.puzzle = new PatternPuzzle({ rounds: it.rounds, seed: it.seed + attempt * 17 });
    this.cursor = 0;
    this.misses = host.fails;
  }

  how(touch) {
    return touch
      ? 'Watch the lights, then tap them back in the same order.'
      : 'Watch the lights, then click them back in the same order. Keys 1 to 4 work too. R plays it again.';
  }

  build(board) {
    board.innerHTML =
      `<div class="lens"><i></i></div>${SHAPES.map((s, i) => `<button class="light l${i}" data-i="${i}" tabindex="-1" aria-label="${NAMES[i]}"><svg viewBox="0 0 100 100">${s}</svg></button>`).join('')}` +
      '<button class="again" tabindex="-1">Play again</button>';
    this.lights = [...board.querySelectorAll('.light')];
    board.onpointerdown = (e) => {
      if (e.target.closest('.again')) return this.#show(0.2);
      const el = e.target.closest('.light');
      if (el) this.#press(Number(el.dataset.i));
    };
    this.#show(0.9);
  }

  #show(delay) {
    if (this.host.done) return;
    const beat = this.misses >= 2 ? 0.85 : 0.6;
    this.puzzle.at = 0;
    this.play = { t: -delay, beat, i: -1 };
    this.host.status(`Round ${this.puzzle.round + 1} of ${this.puzzle.rounds.length}. Watch.`);
  }

  /** For the rest of this round, ring the light to press next. */
  assist() {
    this.guide = true;
    this.#paint();
    return 'I’ve got the log. Press the light with the ring round it.';
  }

  #flash(i, seconds) {
    this.lit = { i, left: seconds };
    this.host.sound(`note${i}`);
    this.#paint();
  }

  #press(i) {
    if (this.host.done || this.play) return;
    this.#flash(i, 0.22);
    const result = this.puzzle.press(i);
    if (result === 'wrong') {
      this.misses += 1;
      this.host.sound('deny');
      this.host.fail();
      this.#show(1);
      this.host.status('Not that one. Watch again.', true);
    } else if (result === 'round') {
      this.guide = false;
      this.#show(0.9);
      this.host.status('Good. One more light.');
    } else if (result === 'solved') {
      this.host.status('Handshake accepted.');
      this.host.solve(600);
    } else this.#turn();
  }

  #turn() {
    this.host.status(`Your turn. ${this.puzzle.at} of ${this.puzzle.shown.length}`);
  }

  update(dt) {
    if (this.lit && (this.lit.left -= dt) <= 0) {
      this.lit = null;
      this.#paint();
    }
    const { play } = this;
    if (!play) return;
    play.t += dt;
    const i = Math.floor(play.t / play.beat);
    if (play.t < 0 || i === play.i) return;
    play.i = i;
    const run = this.puzzle.shown;
    if (i < run.length) {
      if (i === 0) this.host.status(`Round ${this.puzzle.round + 1} of ${this.puzzle.rounds.length}. Watch.`);
      this.#flash(run[i], play.beat * 0.62);
    } else {
      this.play = null;
      this.#turn();
      this.#paint();
    }
  }

  #paint() {
    this.lights.forEach((el, i) => {
      el.classList.toggle('on', this.lit?.i === i);
      el.classList.toggle('guide', Boolean(this.guide) && !this.play && !this.lit && i === this.puzzle.shown?.[this.puzzle.at]);
      el.classList.toggle('cursor', i === this.cursor && !this.play);
    });
  }

  key(e) {
    const n = e.code.match(/^(?:Digit|Numpad)([1-4])$/)?.[1];
    if (n) this.#press(Number(n) - 1);
    else if (e.code === 'KeyR') this.#show(0.2);
    else if (['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(e.code)) this.cursor = (this.cursor + 3) % 4;
    else if (['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(e.code)) this.cursor = (this.cursor + 1) % 4;
    else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#press(this.cursor);
    else return false;
    this.#paint();
    return true;
  }
}
