import { SHAPES, TuningPuzzle } from '../../sim/puzzles/tuning.js';

/** A radio scanner: one dial, a live trace, and the wave you are looking for. */
export class TuningView {
  constructor(it, host) {
    this.host = host;
    this.it = it.tuning;
    this.puzzle = new TuningPuzzle(it.tuning);
    this.phase = 0;
  }

  how(touch) {
    return touch
      ? 'Slide the dial. Find the station whose wave matches the dashed one, then hold it there.'
      : 'Slide the dial, or hold the left and right arrows. Find the station whose wave matches the dashed one, then hold it there.';
  }

  build(board) {
    board.innerHTML =
      '<canvas class="scope"></canvas><p class="heard"></p>' +
      '<div class="dial"><div class="ticks"></div><div class="band" hidden></div><i class="needle"></i></div>' +
      '<div class="tune-row"><button data-step="-0.2" tabindex="-1" aria-label="Tune down">−</button><b class="freq"></b><button data-step="0.2" tabindex="-1" aria-label="Tune up">+</button></div>';
    this.canvas = board.querySelector('canvas');
    this.dial = board.querySelector('.dial');
    this.needle = board.querySelector('.needle');
    this.freq = board.querySelector('.freq');
    this.heard = board.querySelector('.heard');
    const slide = (e) => {
      const b = this.dial.getBoundingClientRect();
      const { min, max } = this.puzzle;
      this.#set(min + ((e.clientX - b.left) / b.width) * (max - min));
    };
    board.onpointerdown = (e) => {
      const step = e.target.closest('[data-step]')?.dataset.step;
      if (step) return this.#set(this.puzzle.value + Number(step));
      if (!e.target.closest('.dial')) return;
      this.sliding = true;
      slide(e);
    };
    board.onpointermove = (e) => this.sliding && slide(e);
    this.release = () => (this.sliding = false);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.release);
    this.#set(this.puzzle.value);
    this.update(0);
  }

  /** Mark the stretch of dial to search. */
  assist() {
    const { min, max, stations } = this.puzzle;
    const at = (f) => ((f - min) / (max - min)) * 100;
    const { f } = stations.find((s) => s.target);
    const band = this.dial.querySelector('.band');
    band.style.left = `${at(f - 1.1)}%`;
    band.style.width = `${at(f + 1.1) - at(f - 1.1)}%`;
    band.hidden = false;
    return 'It’s in the green part of the dial. Stop there and hold.';
  }

  destroy() {
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.release);
  }

  #set(v) {
    if (this.host.done) return;
    const { puzzle } = this;
    const before = puzzle.value;
    puzzle.set(v);
    if (puzzle.value !== before && Math.floor(puzzle.value * 2) !== Math.floor(before * 2)) this.host.sound('static');
    this.needle.style.left = `${((puzzle.value - puzzle.min) / (puzzle.max - puzzle.min)) * 100}%`;
    this.freq.textContent = `${puzzle.value.toFixed(1)} MHz`;
  }

  update(dt) {
    const { puzzle, host } = this;
    this.phase += dt * 0.7;
    const result = host.done ? null : puzzle.update(dt);
    const heard = puzzle.tuned ? puzzle.station.say : '';
    if (this.heard.textContent !== heard) this.heard.textContent = heard;
    host.status(puzzle.hold > 0.05 ? 'Locking on. Hold it there.' : puzzle.tuned ? 'Clear signal' : puzzle.clarity > 0 ? 'Something’s there' : 'Static');
    if (result === 'wrong') {
      host.sound('deny');
      host.fail();
    }
    if (result === 'solved') {
      host.status('Locked on.');
      host.solve(600);
    }
    this.#scope();
  }

  #scope() {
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
    const trace = (fn, mid, amp) => {
      c.beginPath();
      for (let x = 0; x <= w; x += 2) c.lineTo(x, mid - fn(x / w) * amp);
      c.stroke();
    };
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,182,92,.65)';
    c.lineWidth = 1.5;
    c.setLineDash([5, 4]);
    trace((x) => SHAPES[this.it.shape](x * 4), h * 0.24, h * 0.15);
    c.setLineDash([]);
    c.strokeStyle = puzzle.hold > 0.05 ? '#7fe8bd' : '#ffb65c';
    c.lineWidth = 2;
    const { clarity } = puzzle;
    const live = SHAPES[puzzle.station.shape];
    trace((x) => live(x * 4 + this.phase) * clarity + (Math.random() * 2 - 1) * (1 - clarity) * 0.75, h * 0.68, h * 0.22);
    if (puzzle.progress > 0) {
      c.fillStyle = '#7fe8bd';
      c.fillRect(0, h - 3, w * puzzle.progress, 3);
    }
  }

  key(e) {
    const dir = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
    if (!dir) return false;
    this.#set(this.puzzle.value + dir * (e.repeat ? 0.3 : 0.1));
    return true;
  }
}
