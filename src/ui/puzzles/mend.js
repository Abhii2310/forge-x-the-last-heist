import { MendPuzzle } from '../../sim/puzzles/mend.js';

// Line drawings on a 120 x 90 sheet. Each reads as one thing only when whole.
const ART = {
  tide: '<path d="M60 4v20M52 10h16M60 24c-18 0-28 12-28 27h56c0-15-10-27-28-27ZM26 51h68l-9 17H35Z"/><path d="M8 76c9-7 17-7 26 0s17 7 26 0 17-7 26 0 17 7 26 0M18 86c8-5 15-5 22 0s14 5 21 0 14-5 21 0 14 5 20 0"/><circle cx="60" cy="40" r="6"/>',
  rover: '<path d="M76 34V10M66 5h22v12H66ZM20 34h74l10 18H12Z"/><path d="M28 34l6-10h24v10M12 52h92v8H12Z"/><circle cx="28" cy="72" r="13"/><circle cx="60" cy="72" r="13"/><circle cx="92" cy="72" r="13"/><circle cx="28" cy="72" r="4"/><circle cx="60" cy="72" r="4"/><circle cx="92" cy="72" r="4"/>',
  loom: '<path d="M16 88V6h88v82M16 14h88M6 88h22M92 88h22"/><path d="M28 14v54M39 14v54M50 14v54M61 14v54M72 14v54M83 14v54M94 14v54"/><path d="M22 34h76M22 42h76M22 50h76M22 58h76M22 68h76"/>',
  lumen: '<path d="M44 86h44M66 86V70M66 70 44 46 66 22"/><path d="M62 10l28 16-9 14-28-16Z"/><circle cx="66" cy="70" r="5"/><circle cx="44" cy="46" r="5"/><path d="M92 40l9 7M88 48l5 11M99 33l12 2"/>',
  hive: '<path d="M24 22 60 4l36 18ZM30 22h60v20H30ZM26 42h68v20H26ZM30 62h60v16H30Z"/><path d="M52 32h16M48 52h24M50 70h20M36 78v10M84 78v10"/><path d="M100 14l8-5M104 24h9"/>',
};

/** Retrieval desk: turn torn strips until one missing project is whole again. */
export class MendView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new MendPuzzle(it.mend);
    this.cursor = 0;
  }

  how(touch) {
    return touch
      ? 'Swipe each strip left or right, or tap the arrows, until the drawing matches the missing file.'
      : 'Click the arrows, or use the arrow keys, until the drawing matches the missing file.';
  }

  build(board) {
    board.innerHTML = '<p class="file-label"></p><div class="sheet-of"></div>';
    this.sheet = board.querySelector('.sheet-of');
    this.label = board.querySelector('.file-label');
    board.onpointerdown = (e) => {
      const strip = e.target.closest('.strip');
      if (!strip || this.host.done || this.wait > 0) return;
      const i = Number(strip.dataset.i);
      this.cursor = i;
      const by = e.target.closest('[data-by]')?.dataset.by;
      if (by) this.#turn(i, Number(by));
      else this.drag = { i, x: e.clientX };
    };
    board.onpointermove = (e) => {
      const { drag } = this;
      if (!drag || Math.abs(e.clientX - drag.x) < 34) return;
      this.#turn(drag.i, e.clientX > drag.x ? -1 : 1);
      drag.x = e.clientX;
    };
    board.onpointerup = board.onpointercancel = () => (this.drag = null);
    this.#load();
  }

  #load() {
    const { now, at } = this.puzzle;
    const n = at.length;
    this.label.innerHTML = `<b>${now.title}</b><span>${now.note}</span>`;
    this.sheet.innerHTML = at
      .map((_, i) => `<div class="strip" data-i="${i}"><button data-by="-1" tabindex="-1" aria-label="Previous piece">‹</button><svg viewBox="0 ${(90 / n) * i} 120 ${90 / n}" preserveAspectRatio="xMidYMid meet"></svg><button data-by="1" tabindex="-1" aria-label="Next piece">›</button></div>`)
      .join('');
    this.sheet.style.setProperty('--n', n);
    this.strips = [...this.sheet.children];
    this.host.status(`Missing file ${this.puzzle.round + 1} of ${this.puzzle.rounds.length}`);
    this.#paint();
  }

  #turn(i, by) {
    if (this.host.done || this.wait > 0) return;
    this.puzzle.turn(i, by);
    this.host.sound('tile');
    this.#paint();
    this.#check();
  }

  #check() {
    const whole = this.puzzle.at.every((_, i) => this.puzzle.right(i));
    if (!whole) return;
    // Leave the finished drawing up for a moment; it is the reward.
    this.sheet.classList.add('whole');
    this.host.sound('note3');
    this.host.status('Recovered.');
    this.wait = 1;
  }

  assist() {
    if (this.wait > 0) return null;
    const i = this.puzzle.fixNext();
    if (i < 0) return null;
    this.cursor = i;
    this.host.sound('tile');
    this.#paint();
    this.#check();
    return `${['The top', 'The second', 'The third', 'The last'][i]} strip is right now. Leave that one.`;
  }

  update(dt) {
    if (!(this.wait > 0)) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const result = this.puzzle.check();
    if (result === 'solved') return this.host.solve(400);
    this.sheet.classList.remove('whole');
    this.cursor = 0;
    this.#load();
  }

  #paint() {
    this.strips.forEach((el, i) => {
      el.querySelector('svg').innerHTML = ART[this.puzzle.piece(i)];
      el.classList.toggle('cursor', i === this.cursor);
    });
  }

  key(e) {
    const n = this.strips.length;
    if (['ArrowUp', 'KeyW'].includes(e.code)) this.cursor = (this.cursor + n - 1) % n;
    else if (['ArrowDown', 'KeyS'].includes(e.code)) this.cursor = (this.cursor + 1) % n;
    else if (['ArrowLeft', 'KeyA'].includes(e.code)) this.#turn(this.cursor, -1);
    else if (['ArrowRight', 'KeyD', 'KeyE', 'Space', 'Enter'].includes(e.code)) this.#turn(this.cursor, 1);
    else return false;
    this.#paint();
    return true;
  }
}
