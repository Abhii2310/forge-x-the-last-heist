import { CircuitPuzzle } from '../../sim/puzzles/circuit.js';

/** Terminals face the middle of the cabinet, so wires never cross a label. */
const terminal = ({ x, y }) => {
  if (y < 40) return { x, y: y + 14, nx: 0, ny: 1, side: 'b' };
  if (y > 60) return { x, y: y - 14, nx: 0, ny: -1, side: 't' };
  return x < 50 ? { x: x + 13, y, nx: 1, ny: 0, side: 'r' } : { x: x - 13, y, nx: -1, ny: 0, side: 'l' };
};

/** A wall cabinet. Drag wires between parts, or pick one and then the next. */
export class CircuitView {
  constructor(it, host) {
    this.host = host;
    this.puzzle = new CircuitPuzzle(it.circuit);
    this.picked = null;
    this.cursor = this.puzzle.source.id;
  }

  how(touch) {
    return touch
      ? 'Drag from one part to the next to run a wire. Every part must be in the loop. Tap a wired part twice to pull its wires.'
      : 'Drag from one part to the next, or use arrows and E. Every part must be in the loop. Backspace pulls a part’s wires.';
  }

  build(board) {
    this.board = board;
    board.innerHTML =
      '<svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
      this.puzzle.parts
        .map((p) => {
          const volts = p.in === undefined ? `gives <b>${p.out}</b>` : p.out === undefined ? `needs <b>${p.in}</b>` : `<b>${p.in}</b> in, <b>${p.out}</b> out`;
          return `<button class="part ${terminal(p).side}" data-id="${p.id}" tabindex="-1" style="left:${p.x}%;top:${p.y}%"><i></i><span>${p.label}</span><small>${volts}</small></button>`;
        })
        .join('');
    this.wires = board.firstChild;
    board.onpointerdown = (e) => this.#down(e);
    board.onpointermove = (e) => this.#move(e);
    board.onpointerup = (e) => this.#up(e);
    board.onpointercancel = () => this.#drop();
    this.paint();
  }

  assist() {
    const wire = this.puzzle.nextWire;
    if (!wire) return null;
    this.picked = null;
    this.cursor = wire[1];
    this.#join(...wire);
    const [a, b] = wire.map((id) => this.puzzle.part(id).label.toLowerCase());
    return `One wire in place: ${a} to ${b}.`;
  }

  #at(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('.part')?.dataset.id;
  }

  #down(e) {
    const id = e.target.closest('.part')?.dataset.id;
    if (!id || this.host.done) return;
    this.cursor = id;
    this.drag = { id, moved: false, x: e.clientX, y: e.clientY };
  }

  #move(e) {
    const { drag } = this;
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true;
    if (!drag.moved) return;
    const b = this.board.getBoundingClientRect();
    this.paint([((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]);
  }

  #up(e) {
    const { drag } = this;
    if (!drag) return;
    this.drag = null;
    const id = this.#at(e);
    if (drag.moved) {
      this.picked = null;
      if (id && id !== drag.id) this.#join(drag.id, id);
      else this.paint();
    } else this.#pick(drag.id);
  }

  #drop() {
    this.drag = null;
    this.paint();
  }

  #pick(id) {
    if (!this.picked) {
      this.picked = id;
      this.host.sound('click');
    } else if (this.picked === id) {
      this.puzzle.cut(id);
      this.picked = null;
      this.host.sound('tile');
    } else {
      const from = this.picked;
      this.picked = null;
      this.#join(from, id);
      return;
    }
    this.paint();
  }

  #join(a, b) {
    const { puzzle, host } = this;
    const result = puzzle.connect(a, b);
    if (result === 'mismatch' || result === 'loop') {
      host.sound('spark');
      const el = this.board.querySelector(`[data-id="${b}"]`);
      el.classList.remove('spark');
      void el.offsetWidth;
      el.classList.add('spark');
      host.status(result === 'loop' ? 'That wire runs in a circle.' : 'Spark. Those voltages don’t match.', true);
      host.fail();
    } else if (result === 'wired') {
      host.sound('wire');
      if (puzzle.solved) {
        host.status('Reader has power.');
        host.sound('power');
        host.solve(900);
      } else if (puzzle.bypassed) {
        host.status('Cut-out tripped. A part is missing from the loop.', true);
        host.sound('deny');
        host.fail();
      } else host.status(`${puzzle.live.length} of ${puzzle.parts.length} parts live`);
    }
    this.paint();
  }

  paint(loose) {
    const { puzzle } = this;
    const live = new Set(puzzle.live);
    const wire = (a, b, on) => {
      const d = `M${a.x} ${a.y}C${a.x + a.nx * 13} ${a.y + a.ny * 13} ${b.x + b.nx * 13} ${b.y + b.ny * 13} ${b.x} ${b.y}`;
      return `<path class="under" d="${d}"/><path class="${on ? 'live' : ''}" d="${d}"/>`;
    };
    let html = '';
    for (const [a, b] of puzzle.links) {
      html += wire(terminal(puzzle.part(a)), terminal(puzzle.part(b)), live.has(a));
    }
    if (loose && this.drag) html += wire(terminal(puzzle.part(this.drag.id)), { x: loose[0], y: loose[1], nx: 0, ny: 0 }, false);
    this.wires.innerHTML = html;
    for (const el of this.board.querySelectorAll('.part')) {
      const { id } = el.dataset;
      el.classList.toggle('live', live.has(id) && (id !== puzzle.source.id || live.size > 1));
      el.classList.toggle('picked', id === this.picked || id === this.drag?.id);
      el.classList.toggle('cursor', id === this.cursor);
    }
  }

  key(e) {
    const dir = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
    if (dir) {
      const from = this.puzzle.part(this.cursor);
      let best = null;
      for (const p of this.puzzle.parts) {
        const along = (p.x - from.x) * dir[0] + (p.y - from.y) * dir[1];
        const across = Math.abs((p.x - from.x) * dir[1]) + Math.abs((p.y - from.y) * dir[0]);
        if (along < 5) continue;
        const score = along + across * 2.5;
        if (!best || score < best.score) best = { score, id: p.id };
      }
      if (best) this.cursor = best.id;
      this.paint();
      return true;
    }
    if (['KeyE', 'Space', 'Enter'].includes(e.code)) {
      if (!e.repeat) this.#pick(this.cursor);
      return true;
    }
    if (e.code === 'Backspace') {
      this.puzzle.cut(this.cursor);
      this.picked = null;
      this.host.sound('tile');
      this.paint();
      return true;
    }
    return false;
  }
}
