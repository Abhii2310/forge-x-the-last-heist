import { HackPuzzle } from '../sim/hackPuzzle.js';
import { audio } from '../audio/audio.js';
import { PUZZLES } from './puzzles/index.js';

const $ = (s) => document.querySelector(s);
const ARMS = ['M50 50V0', 'M50 50H100', 'M50 50V100', 'M50 50H0'];
const IDLE = 20; // seconds without a hint before the button asks to be noticed
const arms = (mask) => ARMS.filter((_, i) => mask & (1 << i)).join('');

/**
 * The device in the player's hands: their phone, or the panel they just opened.
 * Tile routing and PIN pads live here; every other puzzle is a view it hosts.
 * The world carries on behind it.
 */
export class Phone {
  failures = new Map(); // device id -> mistakes, so hints survive walking away
  hints = new Map(); // device id -> written hints already shown

  constructor(input) {
    this.input = input;
    this.root = $('#phone');
    this.board = $('#board');
    $('#p-leave').addEventListener('click', () => this.close(false));
    $('#p-help').addEventListener('click', () => this.help());
    this.board.addEventListener('pointerdown', (e) => {
      const key = e.target.closest('.key');
      if (key) this.#press(key.dataset.k);
      const cell = e.target.closest('.cell');
      if (cell) this.#turn(Number(cell.dataset.i));
    });
  }

  open(it, { onDone, onTraced, attempt, has = () => false }) {
    this.it = it;
    this.has = has;
    this.onDone = onDone;
    this.onTraced = onTraced;
    this.done = false;
    this.elapsed = this.idle = this.calm = 0;
    this.traceTime = it.trace + Math.min(3, this.fails) * 10; // a little longer after every failed try
    this.typed = '';
    const touch = document.body.classList.contains('touch');
    const pin = it.type === 'pin';
    const View = PUZZLES[it.puzzle];
    this.kind = pin ? 'pin' : View ? it.puzzle : 'tile';
    this.puzzle = this.view = null;
    this.root.classList.remove('solved');
    this.root.dataset.kind = this.kind;
    $('#p-pin').hidden = !pin;
    $('#p-device').textContent = it.device;
    this.status(it.model ?? '');
    $('#p-leave').textContent = pin || !View ? 'Put phone away' : 'Step away';
    $('#trace').hidden = !it.trace;
    $('#trace b').style.transform = 'scaleX(0)';
    this.board.onpointerdown = this.board.onpointermove = this.board.onpointerup = this.board.onpointercancel = null;
    this.board.style.gridTemplateColumns = '';
    if (View) {
      this.view = new View(it, this, attempt);
      this.board.className = `board view ${this.kind}`;
    } else if (!pin) {
      this.puzzle = new HackPuzzle({ size: it.size, seed: it.seed + attempt * 101 });
      this.cursor = this.puzzle.inRow * it.size;
    }
    this.how = View
      ? this.view.how(touch)
      : pin
        ? it.hint
        : touch
          ? 'Tap tiles to turn them. Carry the signal from left to right.'
          : 'Click tiles to turn them, or use arrows and E. Carry the signal from left to right.';
    this.#hint();
    this.root.hidden = false;
    document.body.dataset.phone = '1';
    this.input.reset();
    this.input.captured = (e) => this.#key(e);
    // Build once visible, so views can measure themselves.
    if (this.view) this.view.build(this.board);
    else if (pin) this.#buildPad();
    else this.#build();
    audio.play('phone');
  }

  // ---------- what a puzzle view can ask for ----------

  get fails() {
    return this.failures.get(this.it.id) ?? 0;
  }

  /** The small line under the device name. */
  status(text, bad = false) {
    const el = $('#p-model');
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('bad', bad);
  }

  sound(name) {
    audio.play(name);
  }

  /** Count a mistake. Hints arrive by themselves after two, and again after four. */
  fail() {
    this.failures.set(this.it.id, this.fails + 1);
    const due = this.fails >= 4 ? 2 : this.fails >= 2 ? 1 : 0;
    this.hints.set(this.it.id, Math.max(this.hintsShown, Math.min(due, this.it.tips.length)));
    this.#hint();
  }

  get hintsShown() {
    return this.hints.get(this.it.id) ?? 0;
  }

  /** Asked for help: the next written hint, and once those run out, one step done for you. */
  help() {
    if (this.root.hidden || this.done || this.checking) return;
    this.idle = 0;
    this.calm = 8; // time to read without the trace closing in
    audio.play('radio');
    if (this.hintsShown < this.it.tips.length) {
      this.hints.set(this.it.id, this.hintsShown + 1);
      this.#hint();
      return;
    }
    const did = this.#assist();
    if (did) this.#hint(did);
  }

  #assist() {
    if (this.view) return this.view.assist();
    if (this.kind === 'pin') {
      const { code } = this.it;
      let n = 0;
      while (n < this.typed.length && this.typed[n] === code[n]) n++;
      this.typed = code.slice(0, n);
      this.#press(code[n]);
      return `I can see the worn keys. It starts ${code.slice(0, n + 1)}.`;
    }
    const i = this.puzzle.fixNext();
    if (i < 0) return null;
    this.cursor = i;
    audio.play('tile');
    this.#paint();
    const cell = this.cells[i];
    cell.classList.remove('helped');
    void cell.offsetWidth;
    cell.classList.add('helped');
    if (this.puzzle.solved) this.solve();
    return 'Turned one for you. That tile is right now, so leave it.';
  }

  solve(ms = 520) {
    if (this.done) return;
    this.done = true;
    this.root.classList.add('solved');
    audio.play('success');
    this.timer = setTimeout(() => this.close(true), ms);
  }

  #hint(text = this.it.tips[this.hintsShown - 1]) {
    const el = $('#p-hint');
    el.textContent = text || this.how;
    el.classList.toggle('tip', Boolean(text));
    const label = this.hintsShown === 0 ? 'Hint' : this.hintsShown < this.it.tips.length ? 'Another hint' : 'Do one step';
    $('#p-help span').textContent = label;
    $('#p-help').classList.remove('nudge');
  }

  // ---------- PIN pad ----------

  #buildPad() {
    this.root.classList.remove('solved');
    this.board.className = 'board pad';
    this.board.style.gridTemplateColumns = 'repeat(3, auto)';
    this.board.innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0']
      .map((k) => `<button class="key" data-k="${k}" tabindex="-1">${k === 'del' ? 'Delete' : k}</button>`)
      .join('');
    this.#showPin();
  }

  #showPin() {
    const el = $('#p-pin');
    el.classList.remove('wrong');
    el.textContent = this.typed.padEnd(this.it.code.length, '–');
  }

  #press(k) {
    if (this.done || this.checking) return;
    this.typed = k === 'del' ? this.typed.slice(0, -1) : this.typed + k;
    audio.play('click');
    this.#showPin();
    if (this.typed.length < this.it.code.length) return;
    if (this.typed === this.it.code) {
      this.solve();
      return;
    }
    this.fail();
    this.checking = true;
    audio.play('deny');
    $('#p-pin').classList.add('wrong');
    this.timer = setTimeout(() => {
      this.checking = false;
      this.typed = '';
      this.#showPin();
    }, 600);
  }

  // ---------- signal routing ----------

  #build() {
    const { size, base, inRow, outRow } = this.puzzle;
    this.board.className = size === 3 ? 'board big' : 'board';
    this.board.style.gridTemplateColumns = `repeat(${size}, auto)`;
    this.board.innerHTML = base
      .map((m, i) => `<button class="cell" data-i="${i}" tabindex="-1" aria-label="Tile ${i + 1}"><svg viewBox="0 0 100 100"><path d="${arms(m)}"/></svg></button>`)
      .join('');
    this.cells = [...this.board.children];
    $('.port.in').style.top = `${((inRow + 0.5) / size) * 100}%`;
    $('.port.out').style.top = `${((outRow + 0.5) / size) * 100}%`;
    this.root.classList.remove('solved');
    this.#paint();
  }

  #paint() {
    const lit = this.puzzle.lit;
    this.cells.forEach((el, i) => {
      el.classList.toggle('lit', lit.has(i));
      el.classList.toggle('cursor', i === this.cursor);
      el.firstChild.style.transform = `rotate(${this.puzzle.turns[i] * 90}deg)`;
    });
  }

  #turn(i) {
    if (this.done) return;
    this.cursor = i;
    this.puzzle.turn(i);
    audio.play('tile');
    this.#paint();
    if (this.puzzle.solved) this.solve();
  }

  #key(e) {
    if (e.code === 'KeyH') {
      if (!e.repeat) this.help();
      return true;
    }
    if (this.view) {
      if (e.code !== 'Escape') return this.view.key(e);
      this.close(false);
      return true;
    }
    if (this.it.type === 'pin') {
      const digit = e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1];
      if (digit) this.#press(digit);
      else if (e.code === 'Backspace') this.#press('del');
      else if (e.code === 'Escape') this.close(false);
      else return false;
      return true;
    }
    const { size } = this.puzzle;
    const move = { ArrowUp: -size, KeyW: -size, ArrowDown: size, KeyS: size, ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
    if (move) {
      const x = this.cursor % size;
      if ((move === -1 && x === 0) || (move === 1 && x === size - 1)) return true;
      const next = this.cursor + move;
      if (next >= 0 && next < size * size) this.cursor = next;
      this.#paint();
      return true;
    }
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      if (!e.repeat) this.#turn(this.cursor);
      return true;
    }
    if (e.code === 'Escape') {
      this.close(false);
      return true;
    }
    return false;
  }

  update(dt) {
    if (this.root.hidden) return;
    this.view?.update?.(dt);
    if (this.done) return;
    this.idle += dt;
    $('#p-help').classList.toggle('nudge', this.idle > IDLE);
    if (!this.it.trace) return;
    if (this.calm > 0) {
      this.calm -= dt;
      return;
    }
    this.elapsed += dt;
    $('#trace b').style.transform = `scaleX(${Math.min(1, this.elapsed / this.traceTime)})`;
    if (this.elapsed >= this.traceTime) {
      audio.play('deny');
      this.onTraced();
      this.close(false);
    }
  }

  /** Put away without reporting back (caught, quit, restarted). */
  dismiss() {
    clearTimeout(this.timer);
    this.checking = false;
    this.view?.destroy?.();
    this.view = null;
    this.root.hidden = true;
    document.body.dataset.phone = '0';
    this.input.captured = null;
  }

  close(success) {
    if (this.root.hidden || (this.done && !success)) return;
    if (!success && this.kind === 'tile') this.fail(); // abandoned or traced
    this.dismiss();
    this.onDone(success);
  }
}
