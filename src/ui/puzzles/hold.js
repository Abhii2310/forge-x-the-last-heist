import { HoldPuzzle } from '../../sim/puzzles/hold.js';

const GO = 1.15; // track widths per second on the keyboard

/** Core layer 3, the grip: keep the lamp turned towards FORGE X while it looks away. They talk as you do it. */
export class HoldView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new HoldPuzzle(it.hold);
    this.lines = it.hold.lines; // [it says, you say] for each stage
    this.going = 0;
    if (host.has('perk:reel')) this.puzzle.ease = 0.06; // it has just heard her first words again
  }

  how(touch) {
    return touch
      ? 'Keep your finger down and hold LUMEN on the bright band, where FORGE X is looking. You can’t lose.'
      : 'Hold left and right, or drag, to keep LUMEN on the bright band, where FORGE X is looking. You can’t lose.';
  }

  build(board) {
    board.innerHTML = '<p class="plea"></p><p class="answer"></p><div class="grip"><i class="zone"></i><i class="hand"></i></div><div class="stages"></div>';
    this.plea = board.querySelector('.plea');
    this.answer = board.querySelector('.answer');
    this.track = board.querySelector('.grip');
    this.zone = board.querySelector('.zone');
    this.hand = board.querySelector('.hand');
    this.bars = board.querySelector('.stages');
    this.bars.innerHTML = this.puzzle.stages.map(() => '<i><b></b></i>').join('');
    const to = (e) => {
      const b = this.track.getBoundingClientRect();
      this.puzzle.move((e.clientX - b.left) / b.width);
    };
    board.onpointerdown = (e) => {
      this.dragging = true;
      try { board.setPointerCapture(e.pointerId); } catch { /* not a real pointer */ }
      to(e);
    };
    board.onpointermove = (e) => this.dragging && to(e);
    board.onpointerup = board.onpointercancel = () => (this.dragging = false);
    this.release = (e) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code) && this.going < 0) this.going = 0;
      if (['ArrowRight', 'KeyD'].includes(e.code) && this.going > 0) this.going = 0;
    };
    window.addEventListener('keyup', this.release);
    this.#paint();
  }

  destroy() {
    window.removeEventListener('keyup', this.release);
  }

  assist() {
    this.puzzle.ease += 0.08;
    return 'I’ve turned everything else in there down. It’s easier to look at you now.';
  }

  update(dt) {
    const { puzzle, host } = this;
    if (host.done) return;
    if (this.going) puzzle.move(puzzle.pos + this.going * GO * dt);
    const result = puzzle.update(dt);
    if (result) host.sound(result === 'solved' ? 'power' : 'note3');
    if (puzzle.on !== this.was) {
      this.was = puzzle.on;
      if (puzzle.on) host.sound('static');
    }
    this.#paint();
    if (result === 'solved') {
      host.status('LUMEN came on.');
      host.solve(1400);
    }
  }

  #paint() {
    const { puzzle } = this;
    const k = Math.min(puzzle.stage, this.lines.length - 1);
    const [says, answer] = this.lines[k];
    if (this.plea.textContent !== says) this.plea.textContent = says;
    // The answer comes half way through, once there's been time to read the question.
    const reply = puzzle.solved || puzzle.progress > 0.45 ? answer : '';
    if (this.answer.textContent !== reply) this.answer.textContent = reply;
    this.track.style.setProperty('--glow', puzzle.solved ? 1 : (puzzle.stage + puzzle.progress) / puzzle.stages.length);
    this.zone.style.left = `${(puzzle.target - puzzle.width / 2) * 100}%`;
    this.zone.style.width = `${puzzle.width * 100}%`;
    this.hand.style.left = `${puzzle.pos * 100}%`;
    this.track.classList.toggle('on', puzzle.on);
    [...this.bars.children].forEach((el, i) => {
      el.firstChild.style.width = `${(i < puzzle.stage ? 1 : i === puzzle.stage ? puzzle.progress : 0) * 100}%`;
    });
    if (!puzzle.solved) this.host.status(puzzle.on ? 'It’s looking at the lamp' : 'It’s looking away', !puzzle.on);
  }

  key(e) {
    if (['ArrowLeft', 'KeyA'].includes(e.code)) this.going = -1;
    else if (['ArrowRight', 'KeyD'].includes(e.code)) this.going = 1;
    else return ['KeyE', 'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code);
    return true;
  }
}
