import { WavePuzzle, waveAt } from '../../sim/puzzles/wave.js';

const KNOBS = { h: 'Height', r: 'Ripples', s: 'Slide' };

/** Transmitter bench: shape your own wave until it sits on the jammer's and silences it. */
export class WaveView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new WavePuzzle(it.wave);
    this.show = { ...it.wave.start };
    this.cursor = 0;
  }

  how(touch) {
    return touch
      ? 'Slide the faders until your solid line covers the dashed one. The noise bar drops as you get closer.'
      : 'Move the faders until your solid line covers the dashed one. Or use the arrow keys. The noise bar drops as you get closer.';
  }

  build(board) {
    board.innerHTML =
      '<canvas class="wave-screen"></canvas><div class="noise"><span>Noise</span><i><b></b></i></div><div class="faders">' +
      Object.entries(KNOBS).map(([k, name]) => `<div class="fader" data-k="${k}"><span>${name}</span><div class="rail"><i></i></div></div>`).join('') +
      '</div>';
    this.canvas = board.querySelector('canvas');
    this.bar = board.querySelector('.noise b');
    this.faders = [...board.querySelectorAll('.fader')];
    const slide = (e) => {
      const b = this.held.querySelector('.rail').getBoundingClientRect();
      this.#set(this.held.dataset.k, Math.round(((e.clientX - b.left) / b.width) * 8));
    };
    board.onpointerdown = (e) => {
      const f = e.target.closest('.fader');
      if (!f || this.host.done) return;
      this.held = f;
      this.cursor = this.faders.indexOf(f);
      slide(e);
    };
    board.onpointermove = (e) => this.held && slide(e);
    this.release = () => (this.held = null);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.release);
    this.#paint();
  }

  destroy() {
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.release);
  }

  assist() {
    const k = this.puzzle.fixNext();
    this.host.sound('tile');
    this.#paint();
    return k ? `${KNOBS[k]} is right now. Leave that one.` : 'That’s it. Hold it there.';
  }

  #set(k, v) {
    if (this.host.done) return;
    const before = this.puzzle.set[k];
    this.puzzle.turn(k, v);
    if (this.puzzle.set[k] !== before) this.host.sound('static');
    this.#paint();
  }

  #paint() {
    const { puzzle } = this;
    this.faders.forEach((el, i) => {
      const { k } = el.dataset;
      el.querySelector('i').style.left = `${(puzzle.set[k] / 8) * 100}%`;
      el.classList.toggle('locked', !puzzle.knobs.includes(k));
      el.classList.toggle('cursor', i === this.cursor);
    });
    this.bar.style.width = `${8 + puzzle.noise * 92}%`;
    if (!this.host.done) this.host.status(puzzle.matched ? 'Cancelling. Hold it there.' : `Jammer ${puzzle.round + 1} of ${puzzle.rounds.length}`);
  }

  update(dt) {
    const { puzzle, host } = this;
    const result = host.done ? null : puzzle.update(dt);
    if (result === 'round') {
      host.sound('note3');
      this.#paint();
      host.status('One down. Another one’s hiding behind it.');
    }
    if (result === 'solved') {
      host.status('Silence. Then a voice.');
      host.solve(900);
    }
    for (const k of Object.keys(this.show)) this.show[k] += (puzzle.set[k] - this.show[k]) * Math.min(1, dt * 14);
    this.#screen();
  }

  #screen() {
    const { canvas, puzzle } = this;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const c = canvas.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(190,170,255,.14)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 1; i < 8; i++) { c.moveTo((w * i) / 8, 0); c.lineTo((w * i) / 8, h); }
    c.moveTo(0, h / 2); c.lineTo(w, h / 2);
    c.stroke();
    const trace = (set) => {
      c.beginPath();
      for (let x = 0; x <= w; x += 2) c.lineTo(x, h / 2 - waveAt(set, x / w) * h * 0.44);
      c.stroke();
    };
    c.lineJoin = 'round';
    c.strokeStyle = '#ff8f70';
    c.lineWidth = 2.5;
    c.setLineDash([6, 5]);
    trace(puzzle.goal);
    c.setLineDash([]);
    c.strokeStyle = this.host.done || puzzle.matched ? '#7fe8bd' : '#d9ccff';
    trace(this.show);
  }

  key(e) {
    const n = this.faders.length;
    const { k } = this.faders[this.cursor].dataset;
    if (['ArrowUp', 'KeyW'].includes(e.code)) this.cursor = (this.cursor + n - 1) % n;
    else if (['ArrowDown', 'KeyS'].includes(e.code)) this.cursor = (this.cursor + 1) % n;
    else if (['ArrowLeft', 'KeyA'].includes(e.code)) this.#set(k, this.puzzle.set[k] - 1);
    else if (['ArrowRight', 'KeyD'].includes(e.code)) this.#set(k, this.puzzle.set[k] + 1);
    else return false;
    this.#paint();
    return true;
  }
}
