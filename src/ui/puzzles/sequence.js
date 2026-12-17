import { SequencePuzzle } from '../../sim/puzzles/sequence.js';

/** Four heavy switches and the card someone taped inside the door. */
export class SequenceView {
  constructor(it, host) {
    this.host = host;
    this.it = it.sequence;
    this.puzzle = new SequencePuzzle(it.sequence);
    this.cursor = 0;
  }

  how(touch) {
    return touch ? 'Read the card, then tap the switches off in the right order.' : 'Read the card, then click the switches off in the right order. Keys 1 to 4 work too.';
  }

  build(board) {
    const { title, rules, switches } = this.it;
    board.innerHTML =
      `<div class="taped"><b>${title}</b><ul>${rules.map((r) => `<li>${r.text}</li>`).join('')}</ul></div><div class="switches">` +
      switches.map(([id, label], i) => `<button class="switch" data-i="${i}" data-id="${id}" tabindex="-1"><i class="led"></i><span class="slot"><i></i></span><b>${label}</b></button>`).join('') +
      '</div>';
    this.switches = [...board.querySelectorAll('.switch')];
    board.onpointerdown = (e) => {
      const el = e.target.closest('.switch');
      if (el) this.#throw(Number(el.dataset.i));
    };
    this.host.status('4 circuits live');
    this.#paint();
  }

  assist() {
    const id = this.puzzle.order[this.puzzle.thrown.length];
    const i = this.switches.findIndex((el) => el.dataset.id === id);
    this.#throw(i);
    return `Next one was ${this.it.switches[i][1].toLowerCase()}. Done.`;
  }

  #throw(i) {
    if (this.host.done) return;
    this.cursor = i;
    const { puzzle, host } = this;
    const result = puzzle.throw(this.switches[i].dataset.id);
    if (result === 'none') return;
    host.sound('switch');
    if (result === 'wrong') {
      host.status('It tripped. Everything’s back on.', true);
      host.sound('deny');
      host.fail();
    } else if (result === 'solved') {
      host.status('Camera’s blind.');
      host.solve(600);
    } else host.status(`${puzzle.ids.length - puzzle.thrown.length} circuits live`);
    this.#paint();
  }

  #paint() {
    this.switches.forEach((el, i) => {
      el.classList.toggle('off', this.puzzle.thrown.includes(el.dataset.id));
      el.classList.toggle('cursor', i === this.cursor);
    });
  }

  key(e) {
    const n = this.switches.length;
    const digit = e.code.match(/^(?:Digit|Numpad)(\d)$/)?.[1];
    if (digit && Number(digit) >= 1 && Number(digit) <= n) this.#throw(Number(digit) - 1);
    else if (['ArrowLeft', 'KeyA'].includes(e.code)) this.cursor = (this.cursor + n - 1) % n;
    else if (['ArrowRight', 'KeyD'].includes(e.code)) this.cursor = (this.cursor + 1) % n;
    else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#throw(this.cursor);
    else return false;
    this.#paint();
    return true;
  }
}
