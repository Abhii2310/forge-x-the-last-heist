import { PredictPuzzle } from '../../sim/puzzles/predict.js';

const BEAT = 0.42; // seconds per step of the replay

/** Flight control: a radar grid replays a drone's path. Say where it goes next. */
export class PredictView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new PredictPuzzle(it.predict);
    this.cursor = [0, 0];
    this.clock = 0;
  }

  how(touch) {
    return `Watch the drone, find the rule it follows, then ${touch ? 'tap' : 'click'} the square it will fly to next.`;
  }

  build(board) {
    const n = this.puzzle.size;
    board.innerHTML =
      `<div class="radar" style="--n:${n}">` +
      Array.from({ length: n * n }, (_, i) => `<button data-x="${i % n}" data-y="${Math.floor(i / n)}" tabindex="-1" aria-label="Column ${(i % n) + 1}, row ${Math.floor(i / n) + 1}"><b></b></button>`).join('') +
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline/></svg><i class="blip"></i></div>' +
      '<div class="flight"><ol></ol><button class="replay" tabindex="-1">Play again</button></div>';
    this.cells = [...board.querySelectorAll('.radar button')];
    this.line = board.querySelector('polyline');
    this.blip = board.querySelector('.blip');
    this.list = board.querySelector('ol');
    board.onpointerdown = (e) => {
      if (e.target.closest('.replay')) return this.#start();
      const b = e.target.closest('.radar button');
      if (b) this.#guess(Number(b.dataset.x), Number(b.dataset.y));
    };
    this.#start();
  }

  assist() {
    const [x, y] = this.puzzle.now.answer;
    this.cells.forEach((el) => el.classList.toggle('guide', Math.abs(el.dataset.x - x) + Math.abs(el.dataset.y - y) === 0 || (Number(el.dataset.x) === this.#decoy()[0] && Number(el.dataset.y) === this.#decoy()[1])));
    return 'It’s one of the two marked squares.';
  }

  /** A free square to sit beside the answer, so the last choice is still yours. */
  #decoy() {
    const { answer, path } = this.puzzle.now;
    const taken = (x, y) => [answer, ...path].some(([a, b]) => a === x && b === y);
    for (const [dx, dy] of [[0, -1], [-1, 0], [0, 1], [1, 0], [-2, 0], [0, -2]]) {
      const [x, y] = [answer[0] + dx, answer[1] + dy];
      if (x >= 0 && y >= 0 && x < this.puzzle.size && y < this.puzzle.size && !taken(x, y)) return [x, y];
    }
    return answer;
  }

  #start() {
    this.clock = 0;
    this.step = -1;
    this.cells.forEach((el) => el.classList.remove('guide', 'bad'));
    const { round, rounds } = this.puzzle;
    this.list.innerHTML = rounds.map((_, i) => `<li class="${i < round ? 'done' : i === round ? 'now' : ''}">Flight ${i + 1}</li>`).join('');
    this.host.status('Replaying the flight');
    this.#paint();
  }

  #guess(x, y) {
    if (this.host.done || this.step < this.puzzle.now.path.length - 1) return;
    this.cursor = [x, y];
    const { host, puzzle } = this;
    const why = puzzle.now.why;
    const result = puzzle.guess(x, y);
    if (result === 'wrong') {
      host.sound('deny');
      host.status('It didn’t go there. Look at the steps again.', true);
      const el = this.cells[y * puzzle.size + x];
      el.classList.remove('bad');
      void el.offsetWidth;
      el.classList.add('bad');
      host.fail();
      this.#paint();
      return;
    }
    host.sound(result === 'solved' ? 'power' : 'note2');
    if (result === 'solved') {
      host.status('Flight plan is yours. Recalled to its pad.');
      host.solve(900);
      return;
    }
    this.#start();
    host.status(why);
  }

  update(dt) {
    if (this.host.done || this.puzzle.solved) return;
    const last = this.puzzle.now.path.length - 1;
    if (this.step >= last) return;
    this.clock += dt;
    const step = Math.min(last, Math.floor(this.clock / BEAT) - 1);
    if (step === this.step) return;
    this.step = step;
    if (step >= 0) this.host.sound('tile');
    if (step === last) this.host.status('Where does it go next?');
    this.#paint();
  }

  #paint() {
    if (this.puzzle.solved) return;
    const { size, now } = this.puzzle;
    const shown = now.path.slice(0, this.step + 1);
    const pc = (v) => ((v + 0.5) / size) * 100;
    this.line.setAttribute('points', shown.map(([x, y]) => `${pc(x)},${pc(y)}`).join(' '));
    const here = shown.at(-1) ?? now.path[0];
    this.blip.style.left = `${pc(here[0])}%`;
    this.blip.style.top = `${pc(here[1])}%`;
    this.cells.forEach((el, i) => {
      const k = shown.findLastIndex(([x, y]) => y * size + x === i);
      el.firstChild.textContent = k >= 0 ? k + 1 : '';
      el.classList.toggle('cursor', this.cursor[1] * size + this.cursor[0] === i);
    });
  }

  key(e) {
    const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
    const max = this.puzzle.size - 1;
    if (d) this.cursor = this.cursor.map((v, i) => Math.max(0, Math.min(max, v + d[i])));
    else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#guess(...this.cursor);
    else if (e.code === 'KeyR') this.#start();
    else return false;
    this.#paint();
    return true;
  }
}
