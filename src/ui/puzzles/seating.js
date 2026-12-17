import { SeatingPuzzle } from '../../sim/puzzles/seating.js';

/** Control login: put four names at four desks, from clues left on the desks themselves. */
export class SeatingView {
  constructor(it, host) {
    this.host = host;
    this.def = it.seating;
    this.puzzle = new SeatingPuzzle(it.seating);
    this.cursor = 0;
    // Whatever one desk settles on its own is already filled in.
    for (const { flag, sits } of this.def.clues) if (sits && host.has(flag)) this.puzzle.sit(...sits);
  }

  how(touch) {
    return `${touch ? 'Tap a name, then tap' : 'Click a name, then click'} the desk they sat at.${touch ? '' : ' Keys: arrows and E.'}`;
  }

  build(board) {
    const { people, seats } = this.puzzle;
    const { clues } = this.def;
    board.innerHTML =
      `<ul class="found">${clues.map((c) => (this.host.has(c.flag) ? `<li>${c.text}</li>` : `<li class="unread">${c.where}: you haven’t read this desk yet</li>`)).join('')}</ul>` +
      `<div class="plan"><span class="plan-mark">${this.def.mark}</span>${seats.map((s, i) => `<button class="seat" data-seat="${s}" tabindex="-1"><small>Desk ${i + 1}</small><b></b></button>`).join('')}</div>` +
      `<div class="names">${people.map((p) => `<button data-name="${p}" tabindex="-1">${p}</button>`).join('')}</div>`;
    this.spots = [...board.querySelectorAll('.seat, .names button')];
    this.ask = board.querySelector('.found');
    board.onpointerdown = (e) => {
      const el = e.target.closest('.seat, .names button');
      if (el) this.#pick(this.spots.indexOf(el));
    };
    this.#paint();
  }

  #pick(i) {
    const { puzzle, host } = this;
    if (host.done || i < 0) return;
    this.cursor = i;
    const { seat, name } = this.spots[i].dataset;
    const person = name ?? puzzle.at[seat];
    if (puzzle.seated) {
      if (person) this.#answer(person);
      return;
    }
    if (seat && this.picked) {
      puzzle.sit(this.picked, seat);
      this.picked = null;
      host.sound('wire');
      this.#after();
    } else if (person) {
      this.picked = this.picked === person ? null : person;
      host.sound('click');
    }
    this.#paint();
  }

  #after() {
    const { puzzle, host } = this;
    if (puzzle.seated) {
      host.sound('note3');
      host.status(this.def.ask);
    } else if (puzzle.full) {
      host.sound('deny');
      host.fail();
      host.status(`${puzzle.right} of 4 at the right desk`, true);
    }
  }

  #answer(person) {
    const { puzzle, host } = this;
    if (puzzle.name(person)) {
      this.named = person;
      host.status(`Welcome back, ${person}.`);
      host.solve(900);
    } else {
      host.sound('deny');
      host.fail();
      host.status(`Not ${person}. ${this.def.ask}`, true);
    }
    this.#paint();
  }

  assist() {
    const { puzzle } = this;
    this.picked = null;
    if (puzzle.seated) {
      this.#answer(puzzle.holder);
      return `It was ${puzzle.holder}.`;
    }
    const seat = puzzle.fixNext();
    if (!seat) return null;
    this.host.sound('wire');
    if (puzzle.seated) this.#after();
    this.#paint();
    return `${puzzle.at[seat]} sat at desk ${puzzle.seats.indexOf(seat) + 1}. Leave them there.`;
  }

  #paint() {
    const { puzzle } = this;
    this.spots.forEach((el, i) => {
      const { seat, name } = el.dataset;
      const person = name ?? puzzle.at[seat];
      if (seat) el.querySelector('b').textContent = puzzle.at[seat] ?? '';
      el.classList.toggle('placed', Boolean(name && puzzle.seatOf(name)));
      el.classList.toggle('picked', Boolean(person) && person === this.picked);
      el.classList.toggle('named', Boolean(person) && person === this.named);
      el.classList.toggle('right', Boolean(seat) && puzzle.seated);
      el.classList.toggle('cursor', i === this.cursor);
    });
    if (!this.host.done && !this.said) this.host.status(this.puzzle.seated ? this.def.ask : 'Who sat where?');
    this.said = true;
  }

  key(e) {
    // desks 0 1 / 2 3, then names 4 5 6 7 in a row
    const map = {
      0: { r: 1, d: 2, u: 4 }, 1: { l: 0, d: 3, u: 5 }, 2: { r: 3, u: 0, d: 4 }, 3: { l: 2, u: 1, d: 6 },
      4: { r: 5, u: 2, d: 0 }, 5: { l: 4, r: 6, u: 2, d: 0 }, 6: { l: 5, r: 7, u: 3, d: 1 }, 7: { l: 6, u: 3, d: 1 },
    };
    const d = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }[e.code];
    if (d) {
      this.cursor = map[this.cursor][d] ?? this.cursor;
      this.#paint();
    } else if (['KeyE', 'Space', 'Enter'].includes(e.code)) !e.repeat && this.#pick(this.cursor);
    else return false;
    return true;
  }
}
