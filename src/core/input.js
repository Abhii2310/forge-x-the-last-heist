// One input model for every device. Keyboard and touch both write here;
// the game only ever reads `move`, and receives `interact` / `crouch` / `pause`.
import { Emitter } from './events.js';

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export class Input extends Emitter {
  held = new Set();
  stick = { x: 0, y: 0 };
  captured = null; // when set (phone open), raw keys go to this handler instead

  constructor() {
    super();
    window.addEventListener('keydown', (e) => this.#down(e));
    window.addEventListener('keyup', (e) => this.held.delete(KEYS[e.code]));
    window.addEventListener('blur', () => this.reset());
  }

  #down(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.captured) {
      if (this.captured(e)) e.preventDefault();
      return;
    }
    const dir = KEYS[e.code];
    if (dir) {
      this.held.add(dir);
      if (e.target === document.body) e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE') this.emit('interact');
    else if (e.code === 'KeyC') this.emit('crouch');
    else if (e.code === 'KeyH') this.emit('help');
    else if (e.code === 'KeyN') this.emit('where');
    else if (e.code === 'KeyM') this.emit('map');
    else if (e.code === 'Escape' || e.code === 'KeyP') this.emit('pause');
  }

  reset() {
    this.held.clear();
    this.stick.x = this.stick.y = 0;
  }

  get move() {
    let x = this.stick.x + (this.held.has('right') ? 1 : 0) - (this.held.has('left') ? 1 : 0);
    let y = this.stick.y + (this.held.has('down') ? 1 : 0) - (this.held.has('up') ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }
}
