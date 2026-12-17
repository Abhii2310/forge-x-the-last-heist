import { audio } from '../audio/audio.js';
import { voice } from '../audio/voice.js';
import { compass, inWords } from '../sim/guide.js';
import { currentRoom } from '../sim/mapModel.js';
import { settings } from '../core/save.js';
import { Minimap } from './minimap.js';

const $ = (s) => document.querySelector(s);
const NAMES = { dev: 'Dev', you: 'You', forge: 'FORGE X', commander: 'The Commander', sen: 'Dr. Mira Sen' };
const setText = (el, value) => {
  if (el.textContent !== value) el.textContent = value;
};

/** Each chapter has its own stretch of the night: minutes past eleven, [from, to]. */
export function clockText(seconds, [from, to] = [8, 34]) {
  const total = 23 * 60 + Math.min(to, from + Math.floor(seconds / 40));
  return `${Math.floor(total / 60) - 12}:${String(total % 60).padStart(2, '0')}`;
}

export class Hud {
  queue = [];
  left = 0;
  map = new Minimap($('#minimap canvas'));
  shown = new Map(); // room -> when its name was last put up
  time = 0;
  turn = 0; // where the arrow points right now; it swings rather than jumps

  /** A new conversation replaces whatever was still waiting, so advice never arrives late. */
  say(lines) {
    this.queue = [...lines];
    voice.prepare(lines.filter(([who]) => who === 'dev').map(([, text]) => text));
    if (this.left <= 0) this.#next();
  }

  silence() {
    this.queue = [];
    this.left = 0;
    voice.stop();
    $('#subtitle').hidden = true;
  }

  /** Cut the current line short and move to the next. */
  advance() {
    if (this.left <= 0) return;
    this.left = 0.001;
    voice.stop();
  }

  get talking() {
    return this.left > 0;
  }

  #next() {
    voice.stop(); // never two lines at once
    const line = this.queue.shift();
    const el = $('#subtitle');
    el.hidden = !line;
    if (!line) return;
    const [who, text] = line;
    el.dataset.who = who;
    el.querySelector('b').textContent = NAMES[who];
    el.querySelector('span').textContent = text;
    this.left = 1.5 + text.length * 0.052;
    audio.play(who === 'forge' ? 'forge' : 'radio');
    if (who === 'dev') voice.say(text);
  }

  objective(text, done = false) {
    const el = $('#objective');
    const old = $('#objective-done');
    old.hidden = true;
    if (done && el.textContent) {
      old.textContent = el.textContent;
      void old.offsetWidth; // restart the animation
      old.hidden = false;
    }
    el.textContent = text;
    el.classList.remove('fresh');
    void el.offsetWidth;
    el.classList.add('fresh');
  }

  saved() {
    const el = $('#saved');
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    audio.play('checkpoint');
  }

  /** The arrow under the objective: which way, how far, and through which door. */
  #way(dt, world, { way, help }) {
    const el = $('#way');
    el.hidden = !way;
    if (!way) return;
    const here = way.length < 2.2;
    const { exit } = way;
    const by = Math.atan2(Math.sin(way.angle - this.turn), Math.cos(way.angle - this.turn));
    this.turn += by * (1 - Math.exp(-12 * dt));
    el.querySelector('svg').style.transform = `rotate(${this.turn.toFixed(3)}rad)`;
    const point = compass(way.angle);
    setText($('#way-far'), here ? 'Right here' : `${point[0].toUpperCase()}${point.slice(1)}, ${Math.max(1, Math.round(way.length))} m`);
    const name = way.target.words[0];
    const shut = exit?.door && !world.has(`open:${exit.door}`);
    setText($('#way-via'), exit ? `${exit.door ? (shut ? 'Locked door' : 'Door') : 'Opening'} to ${inWords(exit.name)}` : name[0].toUpperCase() + name.slice(1));
    el.dataset.help = help;
    el.dataset.here = here ? '1' : '0';
  }

  /** The name of a room, large, on the way in. */
  #banner(world) {
    const room = currentRoom(world);
    if (!room || room === this.room) return;
    this.room = room;
    const name = world.level.def.rooms?.[room];
    const last = this.shown.get(room) ?? -Infinity;
    this.shown.set(room, this.time);
    const el = $('#room-banner');
    if (!name || this.time - last < 20) return;
    el.hidden = true;
    void el.offsetWidth;
    el.textContent = name;
    el.hidden = false;
  }

  /** A new building, or the same one from the start. */
  forget() {
    this.shown.clear();
    this.room = null;
    $('#room-banner').hidden = true;
  }

  /** The key beside the map stays up until the player has had time to learn it, once per device. */
  #key(dt) {
    if (!settings.data.knowsMap && (this.keyTime = (this.keyTime ?? 0) + dt) > 75) this.learnedMap();
    $('#map-key').hidden = Boolean(settings.data.knowsMap);
  }

  learnedMap() {
    settings.set('knowsMap', true);
  }

  update(dt, world, guide) {
    this.time += dt;
    this.#way(dt, world, guide);
    this.#banner(world);
    this.#key(dt);
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0 && voice.busy) this.left = 0.05; // the words stay until he has said them
      if (this.left <= 0) this.#next();
    }
    const p = world.player;
    this.map.update(dt, world, guide.way);
    setText($('#room-name'), world.level.def.rooms?.[currentRoom(world)] ?? '');
    const morning = world.level.def.day; // the epilogue: no one is looking for you any more
    const time = morning ? '8:40' : clockText(world.stats.time, world.level.def.clock);
    setText($('#clock'), `${time} ${morning ? 'am' : 'pm'}`);
    $('#visibility').hidden = Boolean(morning);
    setText($('#p-clock'), time);
    $('#clock').classList.toggle('late', !morning && time >= '11:55');

    const items = Object.entries(world.level.def.items ?? {}).filter(([id]) => world.has(`item:${id}`) || world.has(`perk:${id}`));
    const list = items.map(([, name]) => `<span><i></i>${name}</span>`).join('');
    if (list !== this.items) {
      this.items = list;
      $('#item').innerHTML = list;
      $('#item').hidden = $('#map-item').hidden = !list;
      $('#map-item').innerHTML = list;
    }
    const coming = world.timers[0];
    $('#countdown').hidden = !coming;
    if (coming) setText($('#countdown'), `Lift arrives in ${Math.ceil(coming.left)}`);

    const it = world.focus;
    const label = it ? (p.hidden ? 'Step out' : it.label) : '';
    $('#prompt').hidden = !it;
    setText($('#prompt span'), label);
    const use = $('#t-use');
    use.disabled = !it;
    setText(use, label || 'Use');
    $('#t-crouch').classList.toggle('on', p.crouching);

    const seen = world.guards.some((g) => g.sees) || world.cameras.some((c) => c.sees) || world.drones.some((d) => d.sees);
    const [level, words] = p.hidden || p.masked
      ? ['hidden', p.masked ? 'Dev has you covered' : 'Hidden']
      : seen
        ? ['seen', 'In sight']
        : p.light > 0.55
          ? ['lit', 'In the light']
          : p.light > 0.2
            ? ['dim', 'Half-lit']
            : ['dark', 'In shadow'];
    $('#visibility').dataset.level = level;
    setText($('#visibility-text'), words);
    document.body.dataset.hidden = p.hidden ? '1' : '0';
    document.body.dataset.chase = world.guards.some((g) => g.state === 'chase') ? '1' : '0';
  }
}
