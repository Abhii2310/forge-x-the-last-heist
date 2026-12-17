import { RingPuzzle } from '../../sim/puzzles/rings.js';

const R = [44, 33, 22];
const GAP = 17; // degrees each side
const arc = (r) => {
  const p = (deg) => `${50 + r * Math.sin((deg * Math.PI) / 180)} ${50 - r * Math.cos((deg * Math.PI) / 180)}`;
  return `M${p(GAP)}A${r} ${r} 0 1 1 ${p(-GAP)}`;
};

/** Core layer 1, the shield: turn three geared rings until their gaps line up. */
export class RingsView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new RingPuzzle(it.rings);
    this.cursor = 0;
    this.angle = this.puzzle.at.map((a) => a * 30);
  }

  how(touch) {
    return touch
      ? 'Drag the rings round. Bring every gap to the top, so the light reaches the middle.'
      : 'Drag the rings, or pick one with up and down and turn it with left and right. Bring every gap to the top.';
  }

  build(board) {
    board.innerHTML =
      `<svg class="shield" viewBox="0 0 100 100"><path class="beam" d="M50 0V50"/>${R.map((r, i) => `<g class="ring" data-i="${i}"><circle cx="50" cy="50" r="${r}" class="hit"/><path d="${arc(r)}"/></g>`).join('')}<circle class="heart" cx="50" cy="50" r="10"/></svg>` +
      `<div class="turns">${['Outer', 'Middle', 'Inner'].map((n, i) => `<div data-i="${i}"><span>${n}</span><button data-by="-1" tabindex="-1" aria-label="${n} ring left">↺</button><button data-by="1" tabindex="-1" aria-label="${n} ring right">↻</button></div>`).join('')}</div>`;
    this.svg = board.querySelector('svg');
    this.rings = [...board.querySelectorAll('.ring')];
    this.rows = [...board.querySelectorAll('.turns div')];
    this.beam = board.querySelector('.beam');
    const polar = (e) => {
      const b = this.svg.getBoundingClientRect();
      const s = Math.min(b.width, b.height);
      const x = (e.clientX - b.left - b.width / 2) / s;
      const y = (e.clientY - b.top - b.height / 2) / s;
      return { r: Math.hypot(x, y) * 100, a: (Math.atan2(x, -y) * 180) / Math.PI };
    };
    board.onpointerdown = (e) => {
      if (this.host.done) return;
      const button = e.target.closest('[data-by]');
      if (button) return this.#turn(Number(button.parentNode.dataset.i), Number(button.dataset.by));
      if (!e.target.closest('svg')) return;
      const p = polar(e);
      if (p.r > 52 || p.r < 14) return;
      const i = R.reduce((best, r, k) => (Math.abs(r - p.r) < Math.abs(R[best] - p.r) ? k : best), 0);
      this.cursor = i;
      this.drag = { i, a: p.a };
      this.#paint();
    };
    board.onpointermove = (e) => {
      const { drag } = this;
      if (!drag || this.host.done) return;
      const { a } = polar(e);
      const d = ((a - drag.a + 540) % 360) - 180;
      if (Math.abs(d) < 24) return;
      drag.a += Math.sign(d) * 30;
      this.#turn(drag.i, Math.sign(d));
    };
    board.onpointerup = board.onpointercancel = () => (this.drag = null);
    this.#paint();
  }

  #turn(i, by) {
    if (this.host.done) return;
    this.cursor = i;
    const before = [...this.puzzle.at];
    this.puzzle.turn(i, by);
    this.host.sound('tile');
    this.#swing(before);
  }

  /** Carry each ring the short way to its new place, so it never spins backwards through zero. */
  #swing(before) {
    this.puzzle.at.forEach((a, k) => {
      const d = (((a - before[k] + 18) % 12) + 12) % 12 - 6;
      this.angle[k] += d * 30;
    });
    this.#paint();
    if (this.puzzle.solved) {
      this.host.sound('power');
      this.host.status('The shield is open.');
      this.host.solve(900);
    }
  }

  assist() {
    const before = [...this.puzzle.at];
    const i = this.puzzle.fixNext();
    if (i < 0) return null;
    this.cursor = i;
    this.host.sound('tile');
    this.#swing(before);
    return `${['The outer', 'The middle', 'The inner'][i]} ring is right. Don’t touch it, work inwards.`;
  }

  #paint() {
    const { puzzle } = this;
    this.rings.forEach((g, i) => {
      g.lastChild.style.transform = `rotate(${this.angle[i]}deg)`;
      g.classList.toggle('open', puzzle.open(i));
      g.classList.toggle('sel', i === this.cursor);
      this.rows[i].classList.toggle('cursor', i === this.cursor);
    });
    // The beam gets as far in as the first ring that blocks it.
    const stop = puzzle.at.findIndex((a) => a !== 0);
    this.beam.setAttribute('d', `M50 0V${stop < 0 ? 42 : 50 - R[stop] - 2}`);
    this.svg.classList.toggle('through', stop < 0);
    if (!this.host.done) this.host.status(`Layer 1, the shield. ${puzzle.at.filter((a) => a === 0).length} of 3 open`);
  }

  key(e) {
    if (['ArrowUp', 'KeyW'].includes(e.code)) this.cursor = Math.max(0, this.cursor - 1);
    else if (['ArrowDown', 'KeyS'].includes(e.code)) this.cursor = Math.min(2, this.cursor + 1);
    else if (['ArrowLeft', 'KeyA'].includes(e.code)) this.#turn(this.cursor, -1);
    else if (['ArrowRight', 'KeyD', 'KeyE', 'Space', 'Enter'].includes(e.code)) this.#turn(this.cursor, 1);
    else return false;
    this.#paint();
    return true;
  }
}
