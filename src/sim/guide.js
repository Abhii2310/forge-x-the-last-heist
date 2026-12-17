import { TILE } from '../config.js';
import { currentRoom, objectiveTarget } from './mapModel.js';

// Where to go next. Everything here is worked out from the level's own floor and
// doors, so directions cannot disagree with the building. No drawing, no DOM.

const POINTS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
const GO = ['right', 'down and right', 'straight down', 'down and left', 'left', 'up and left', 'straight up', 'up and right'];
const PLACE = ['on your right', 'down to the right', 'straight down', 'down to the left', 'on your left', 'up to the left', 'straight up', 'up to the right'];
const sector = (angle) => ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;

/** The map and the screen both have north at the top. */
export const compass = (angle) => POINTS[sector(angle)];
/** The same direction as Dev would say it, seen on the player's screen: “go left”, “on your left”. */
export const goTo = (angle) => GO[sector(angle)];
export const placeOf = (angle) => PLACE[sector(angle)];

/** A room as part of a sentence: “the staff wing”, “Dr. Sen’s room”. */
export function inWords(name) {
  if (!name) return 'the next room';
  if (/^Dr\./.test(name)) return name;
  return `the ${/^FORGE/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}`;
}

const at = (world, x, y) => Math.floor(y / TILE) * world.level.cols + Math.floor(x / TILE);

/** The first doorway on the route that leads into a different room, and which room. */
function findExit(world, points) {
  const { level } = world;
  let room = null;
  let gap = null; // where the doorway between two rooms begins
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(d / 8));
    for (let k = 0; k <= n; k++) {
      const q = { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n };
      const r = level.rooms[at(world, q.x, q.y)];
      if (!r) {
        if (room) gap ??= { ...q, walked: walked + (d * k) / n };
      } else if (!room || r === room) {
        room = r;
        gap = null;
      } else {
        const from = gap ?? { ...q, walked: walked + (d * k) / n };
        const x = (from.x + q.x) / 2;
        const y = (from.y + q.y) / 2;
        const door = level.doors.find((o) => x > o.x - 6 && x < o.x + o.w + 6 && y > o.y - 6 && y < o.y + o.h + 6);
        const jamb = door ? { x: door.x + door.w / 2, y: door.y + door.h / 2 } : { x, y };
        return { ...jamb, from: room, room: r, name: level.def.rooms[r], door: door?.id ?? null, length: from.walked / TILE, angle: Math.atan2(q.y - from.y, q.x - from.x) };
      }
    }
    walked += d;
  }
  return null;
}

/**
 * The way to the current objective, or null if it has no place.
 * `exit` is the next doorway to take, or null when the goal is in this room.
 * `blocked` is a shut door or barrier in the way, if there is one. Lengths are in metres; a tile is a metre.
 */
export function findWay(world) {
  const target = objectiveTarget(world);
  if (!target) return null;
  const p = world.player;
  const from = p.hidden ? p.returnTo : p;
  let path = world.nav.path(from.x, from.y, target.x, target.y);
  let blocked = null;
  if (!path) {
    // Something is shut. Lead to it, as if it were open.
    path = world.openNav.path(from.x, from.y, target.x, target.y);
    if (!path) return null;
    blocked = firstShut(world, [from, ...path]);
  }
  const points = [{ x: from.x, y: from.y }, ...path];
  let length = 0;
  for (let k = 1; k < points.length; k++) length += Math.hypot(points[k].x - points[k - 1].x, points[k].y - points[k - 1].y);
  // Aim at the furthest corner that can be walked to in a straight line, so the arrow never points into furniture.
  const grid = blocked ? world.openNav : world.nav;
  let i = 0;
  while (i < path.length - 1 && (Math.hypot(path[i].x - from.x, path[i].y - from.y) < 10 || grid.walkable(from.x, from.y, path[i + 1].x, path[i + 1].y))) i++;
  const ahead = path[i];
  const room = currentRoom(world);
  return {
    target, blocked, room,
    points,
    length: length / TILE,
    angle: Math.atan2(ahead.y - from.y, ahead.x - from.x),
    exit: findExit(world, points),
    direct: Math.atan2(target.y - from.y, target.x - from.x),
  };
}

function firstShut(world, points) {
  const shut = [...world.level.doors.filter((d) => !world.has(`open:${d.id}`)), ...world.level.fields.filter((f) => !world.has(f.unless))];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8) || 1;
    for (let k = 0; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      const s = shut.find((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
      if (s) return { id: s.id, x: s.x + s.w / 2, y: s.y + s.h / 2 };
    }
  }
  return null;
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * What Dev says about the way, from where the player stands now.
 * `kind`: nudge, clear, dots, away or still. No two say the same thing.
 */
export function directions(world, way, kind) {
  const [name, look] = way.target.words;
  const { player: p } = world;
  const { exit } = way;
  if (!exit) {
    const go = goTo(way.direct);
    const on = placeOf(way.direct);
    if (kind === 'dots') return `Follow the yellow dots on the floor. They end at ${name}.`;
    if (kind === 'still') return `Still the wrong way. Turn round and go ${go}. I’ve marked the floor for you.`;
    if (kind === 'away') return `You’re walking away from it. ${cap(name)} is ${on}.`;
    if (kind === 'clear') return `${cap(name)} is in this room, about ${Math.round(way.length)} metres off, ${on}.`;
    if (way.length < 7) return `${cap(name)} is just ahead, ${on}. Look for ${look}.`;
    return `You’re in the right room. Go ${go} and look for ${look}.`;
  }
  const angle = Math.atan2(exit.y - p.y, exit.x - p.x);
  const go = goTo(angle);
  const gap = exit.door ? 'door' : 'opening';
  const next = inWords(exit.name);
  const there = world.level.def.rooms[world.level.rooms[at(world, way.target.x, way.target.y)]];
  const last = there === exit.name;
  if (kind === 'dots') return `Follow the yellow dots on the floor. They stop at the ${gap} for ${next}.`;
  if (kind === 'still') return `Still the wrong way. Go back ${go}. The dots on the floor lead to ${next}.`;
  if (kind === 'away') return `You’re going the wrong way. Head back ${go}, to the ${gap} for ${next}.`;
  if (kind === 'clear') return `Go ${go}. There’s a yellow arrow on the ${gap} you want. ${last ? `${cap(name)} is right through there.` : `It takes you through ${next}.`}`;
  if (inWords(there) === name || next === name) return `Take the ${gap} ${placeOf(angle)}. That’s ${next}.`;
  return last ? `${cap(name)} is in ${next}. Take the ${gap} ${placeOf(angle)}.` : `Take the ${gap} ${placeOf(angle)}, into ${next}. ${cap(name)} is past that.`;
}

/**
 * Notices when somebody is lost. Feed it the way each frame; it answers with
 * 'nudge', 'clear', 'dots', 'away' or 'still' when Dev should speak, and `level` (0 to 2) says
 * how plainly the route should be drawn. Waiting while `busy` never counts:
 * hiding, puzzles, being watched and scenes all stop the clock.
 */
export class LostDetector {
  constructor() {
    this.reset();
  }

  reset() {
    this.key = null;
    this.level = 0;
    this.said = 0;
    this.cool = 0;
  }

  #begin(way, key) {
    this.key = key;
    this.best = this.low = this.high = this.last = way.length;
    this.idle = this.since = this.off = 0;
    this.level = this.said = this.turned = 0;
  }

  update(dt, way, { busy = false, objective = '' } = {}) {
    this.cool -= dt;
    if (!way) return this.reset(), null;
    const key = `${objective}/${way.target.id}`;
    if (key !== this.key) this.#begin(way, key);
    const { length } = way;
    if (busy) {
      this.last = length;
      return null;
    }
    if (length < 2.5) { // standing at it: what is left is the device, not the way
      this.level = this.idle = this.since = 0;
      this.low = this.high = this.best = this.last = length;
      return null;
    }
    this.idle += dt;
    this.since += dt;
    if (length > this.last + 0.005) this.off += dt;
    this.last = length;
    this.high = Math.max(this.high, length);
    this.low = Math.min(this.low, length);
    if (length < this.best - 1) [this.best, this.since] = [length, 0];
    if (length < this.high - 3) { // on the right track
      this.high = this.low = length;
      this.idle = this.off = 0;
    }
    const away = length > this.low + 9 && this.off > 2.5;
    this.level = this.idle > 34 || this.since > 80 || (away && this.turned > 0) ? 2 : this.idle > 18 || this.since > 50 || away ? 1 : 0;
    if (this.cool > 0) return null;
    if (away && this.turned < 2) {
      this.turned++;
      this.cool = 25;
      this.low = length; // only speak again if they go on
      this.off = 0;
      return this.turned === 1 ? 'away' : 'still';
    }
    if ((this.idle > 26 || this.since > 70) && this.said < 3) {
      this.said++;
      this.cool = 40;
      this.idle = Math.min(this.idle, 20); // keep the marks up
      this.since = Math.min(this.since, 55);
      return ['nudge', 'clear', 'dots'][this.said - 1];
    }
    return null;
  }
}
