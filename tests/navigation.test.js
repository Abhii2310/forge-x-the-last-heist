import { describe, expect, it, vi } from 'vitest';
import { buildLevel } from '../src/sim/level.js';
import { World } from '../src/sim/world.js';
import { compass, directions, findWay, inWords, goTo, LostDetector, placeOf } from '../src/sim/guide.js';
import { objectiveTarget, secretDoor } from '../src/sim/mapModel.js';
import ch1 from '../src/levels/ch1_showcase.js';
import ch2 from '../src/levels/ch2_hidden_work.js';
import ch3 from '../src/levels/ch3_archive_vault.js';
import { EPILOGUE } from '../src/levels/epilogue.js';

vi.setConfig({ testTimeout: 60000 }); // whole chapters are walked
const T = 32;
const DT = 1 / 60;
const ALL = [ch1, ch2, ch3, EPILOGUE];
const load = (def) => {
  const w = new World(buildLevel(def));
  w.guards = [];
  w.drones = [];
  w.cameras = [];
  w.beams = [];
  return w;
};
const goalsOf = (def) => {
  const goals = new Set();
  JSON.stringify(def, (key, v) => {
    if (key === 'objective') for (const t of Array.isArray(v) ? v.map((p) => p[1]) : [v]) goals.add(t);
    if (key === 'requires') for (const [, , t] of v) for (const g of Array.isArray(t) ? t.map((p) => p[1]) : [t]) if (g) goals.add(g);
    return v;
  });
  goals.delete('');
  return [...goals];
};

/**
 * Plays a chapter knowing nothing about it: it only walks where the arrow points
 * and uses what the arrow leads to. Guards are away; this is about finding the way.
 */
function follow(def, each = () => {}) {
  const w = load(def);
  const goals = [];
  let over = false;
  const scene = (id) => {
    const c = def.cutscenes[id];
    for (const s of c.shots) if (s.open) w.openDoor(s.open);
    if (c.ending || c.choice || c.credits) return (over = true);
    if (c.place) Object.assign(w.player, { x: c.place[0] * T, y: c.place[1] * T });
    if (c.lockdown) {
      const { spawn, ...rest } = c.lockdown;
      Object.assign(w.player, { x: spawn[0] * T, y: spawn[1] * T });
      w.beginLockdown({ ...rest, spawn });
    } else w.resume(c.then);
  };
  const scenes = [];
  w.on('cutscene', (id) => scenes.push(id));
  w.on('objective', (o) => goals.push(o));
  w.restore({ id: 'start', x: w.level.start.x, y: w.level.start.y, flags: [...(def.flags ?? [])] });
  if (def === EPILOGUE) w.setObjective(Object.keys(def.targets)[0]);
  const switches = ['sw1', 'sw2']; // the one puzzle out in the open; which switch is the player's to work out
  let t = 0;
  let used = null;
  for (; t < 900 && !over; t += 0.1) {
    if (scenes.length) {
      scene(scenes.shift());
      continue;
    }
    const way = findWay(w);
    if (!way && !w.objective) {
      w.update(DT, { x: 0, y: 0 });
      continue;
    }
    expect(way, `${def.id}: no way to “${w.objective}” from ${(w.player.x / T).toFixed(1)},${(w.player.y / T).toFixed(1)}`).not.toBe(null);
    expect(way.blocked, `${def.id}: “${w.objective}” is behind something shut`).toBe(null);
    each(w, way);
    if (w.player.hidden) {
      if (w.errand) w.finishErrand(); // the officer doing it is away
      if (way.target.id !== w.player.hidden.id) w.interact();
      for (let i = 0; i < 6; i++) w.update(DT, { x: 0, y: 0 });
      continue;
    }
    let { angle } = way;
    if (Array.isArray(def.targets[w.objective]?.[0]?.[1]) && switches.length) {
      const it = w.level.interactables.find((i) => i.id === switches[0]);
      if (w.focus?.id === it.id) {
        w.interact();
        switches.shift();
        continue;
      }
      const all = def.targets[w.objective];
      def.targets[w.objective] = it.id; // as if the arrow named this switch
      ({ angle } = findWay(w));
      def.targets[w.objective] = all;
    } else if (w.focus?.id === way.target.id && used !== `${way.target.id}${w.flags.size}${w.objective}`) {
      w.interact();
      if (w.player.hacking) w.finishHack(true);
      used = `${way.target.id}${w.flags.size}${w.objective}`;
    }
    for (let i = 0; i < 6 && !scenes.length; i++) w.update(DT, { x: Math.cos(angle), y: Math.sin(angle) });
  }
  return { w, goals, over, time: t };
}

describe('the arrow', () => {
  for (const def of ALL) {
    it(`alone is enough to finish ${def.title}`, () => {
      const { over, goals, w } = follow(def);
      expect(over, `stopped at “${w.objective}”`).toBe(true);
      const all = goalsOf(def);
      expect(new Set(goals).size).toBeGreaterThanOrEqual(all.length - (def === EPILOGUE ? 1 : 4));
      for (const g of goals) expect(all, g).toContain(g);
    });
  }
  it('names a real doorway next to this room, and never a secret one', () => {
    for (const def of ALL) {
      follow(def, (w, way) => {
        const { exit } = way;
        if (!exit) return;
        expect(exit.room).not.toBe(exit.from);
        expect(def.rooms[exit.room]).toBeTruthy();
        if (exit.door) expect(secretDoor(w, exit.door)).toBe(false);
        // Both rooms really do meet there.
        const near = new Set();
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) near.add(w.level.rooms[Math.floor(exit.y / T + y) * w.level.cols + Math.floor(exit.x / T + x)]);
        expect(near.has(exit.from) && near.has(exit.room), `${exit.from} to ${exit.room}`).toBe(true);
      });
    }
  });
  it('each lead goes down as you follow it', () => {
    let last = null;
    let worse = 0;
    let n = 0;
    follow(ch3, (w, way) => {
      const key = w.objective + way.target.id;
      if (last?.key === key) {
        n++;
        if (way.length > last.length + 0.8) worse++;
      }
      last = { key, length: way.length };
    });
    expect(worse / n).toBeLessThan(0.02);
  });
  it('leads to a shut door when the goal is behind it', () => {
    const w = load(ch1);
    w.restore({ id: 't', x: 34 * T, y: 26 * T, flags: ['zone:intro'], objective: ch1.renamed['Cross the hall to the secure door'] });
    const way = findWay(w);
    expect(way.blocked.id).toBe('service');
    expect(way.exit.room).toBe('service');
  });
  it('picks the right lever for every state of the barriers', () => {
    const goal = ch3.renamed['Open the light barriers and reach the signal analyser'];
    const aim = (flags, at) => {
      const w = load(ch3);
      w.restore({ id: 't', x: at[0] * T, y: at[1] * T, flags, objective: goal });
      return objectiveTarget(w).id;
    };
    const main = [62, 12];
    expect(aim([], main)).toBe('lever1');
    expect(aim(['open:C'], main)).toBe('lever1');
    expect(aim(['open:B'], main)).toBe('lever2');
    expect(aim(['open:A'], main)).toBe('analyser');
    expect(aim(['open:A', 'open:B', 'open:C'], main)).toBe('analyser');
  });
  it('points at the locked storage door first, then at the tape inside', () => {
    const w = load(ch2);
    const objective = ch2.renamed['Find a comms login in prototype storage'];
    w.restore({ id: 't', x: 34 * T, y: 14 * T, flags: ['power:floor'], objective });
    expect(objectiveTarget(w).id).toBe('storage');
    w.openDoor('storage');
    expect(objectiveTarget(w).id).toBe('sen1');
  });
  it('keeps working from inside a hiding place', () => {
    const w = load(ch2);
    w.restore({ id: 't', x: 22.4 * T, y: 13.4 * T, flags: [], objective: ch2.renamed['Restore power to the research floor'] });
    w.interact();
    expect(w.player.hidden?.id).toBe('hide-w1');
    expect(findWay(w)?.exit?.room).toBe('power');
  });
});

describe('signs', () => {
  const DIR = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
  it('point the way you really have to walk', () => {
    let n = 0;
    for (const def of [ch1, ch2, ch3]) {
      const w = load(def);
      const [sx, sy] = [(d) => d.x + (d.w ?? 0) / 2, (d) => (d.w ? d.y + 1.6 : d.y)];
      for (const s of [...def.floorSigns, ...def.wallArt.filter((a) => a.t === 'waysign')]) {
        n++;
        const spot = def.spots[s.to]?.map((v) => v * T) ?? [w.level.interactables.find((i) => i.id === s.to)].flatMap((i) => [i.x, i.y]);
        const [x, y] = [sx(s) * T, sy(s) * T];
        expect(w.level.at(Math.floor(x / T), Math.floor(y / T)), s.text).toBeTruthy();
        const path = w.openNav.path(x, y, ...spot);
        expect(path, s.text).not.toBe(null);
        // Where you are after walking six metres of it.
        let [left, at] = [6 * T, { x, y }];
        for (const q of path) {
          const d = Math.hypot(q.x - at.x, q.y - at.y);
          const k = Math.min(1, left / (d || 1));
          at = { x: at.x + (q.x - at.x) * k, y: at.y + (q.y - at.y) * k };
          if ((left -= d) <= 0) break;
        }
        const [dx, dy] = DIR[s.dir];
        expect(((at.x - x) * dx + (at.y - y) * dy) / T, `${def.id} ${s.text} ${s.dir}`).toBeGreaterThan(1);
      }
    }
    expect(n).toBeGreaterThan(12);
  });
});

describe('objectives', () => {
  it('say what to do and where, and every one has a place and a description', () => {
    for (const def of ALL) {
      const w = load(def);
      for (const g of goalsOf(def)) {
        expect(g.length, g).toBeGreaterThan(25);
        expect(g.length, g).toBeLessThan(90);
        expect(def.targets[g], g).toBeTruthy();
        expect(def.help[g].length, g).toBeGreaterThanOrEqual(2);
        w.objective = g;
        const target = objectiveTarget(w);
        expect(target, g).not.toBe(null);
        expect(target.words[1], `${g}: ${target.id}`).not.toBe('the marker');
        expect(w.level.at(Math.floor(target.x / T), Math.floor(target.y / T)), g).toBeTruthy();
      }
    }
  });
  it('saves with the old wording still get directions', () => {
    for (const def of ALL) {
      for (const [old, now] of Object.entries(def.renamed)) {
        const w = load(def);
        w.restore({ id: 't', x: w.level.start.x, y: w.level.start.y, flags: [...(def.flags ?? [])], objective: old });
        expect(w.objective).toBe(now);
        expect(objectiveTarget(w), old).not.toBe(null);
      }
    }
  });
  it('directions are the same after saving and reloading', () => {
    for (const def of [ch1, ch2, ch3]) {
      let seen = null;
      follow(def, (w) => {
        if (w.checkpoint === seen || !w.checkpoint.objective || w.frozen) return;
        seen = w.checkpoint;
        const fresh = load(def);
        fresh.restore(JSON.parse(JSON.stringify(seen)));
        const again = load(def);
        again.restore(JSON.parse(JSON.stringify(fresh.checkpoint)));
        expect(findWay(fresh), `${def.id} ${seen.id}`).not.toBe(null);
        expect(findWay(again)).toEqual(findWay(fresh));
      });
    }
  });
  it('reading the Chapter 1 log again does not send you back', () => {
    const w = load(ch1);
    const use = ch1.renamed['Use the staff card on the control room'];
    w.restore({ id: 't', x: 51 * T, y: 13.2 * T, flags: ['zone:theatre', 'zone:wing', 'zone:camera'], objective: use });
    w.interact();
    expect(w.objective).toBe(use);
  });
});

describe('Dev’s directions', () => {
  it('turns angles into words', () => {
    expect([0, Math.PI / 2, Math.PI, -Math.PI / 2, -Math.PI / 4].map(compass)).toEqual(['east', 'south', 'west', 'north', 'north-east']);
    expect(goTo(-Math.PI / 2)).toBe('straight up');
    expect(placeOf(Math.PI)).toBe('on your left');
    expect(inWords('Staff wing')).toBe('the staff wing');
    expect(inWords('FORGE X core')).toBe('the FORGE X core');
    expect(inWords('Dr. Sen’s room')).toBe('Dr. Sen’s room');
  });
  it('always match the layout, and never name a room nobody has found', () => {
    for (const def of ALL) {
      const secret = (def.hidden ?? []).map(([door]) => door);
      const rooms = { 'panel-a': 'hollow wall', 'panel-b': 'behind the shelves', 'panel-bay': 'loading bay', 'panel-tape': 'tape room', 'panel-shop': 'night workshop' };
      follow(def, (w, way) => {
        const { exit } = way;
        const [x, y] = exit ? [exit.x, exit.y] : [way.target.x, way.target.y];
        const said = ['nudge', 'clear', 'dots', 'away', 'still'].map((kind) => directions(w, way, kind));
        expect(new Set(said).size, said.join(' ')).toBe(5);
        for (const say of said) {
          expect(say).not.toMatch(/undefined|null|NaN/);
          const dx = x - w.player.x;
          const dy = y - w.player.y;
          // “left” is never said of something clearly to the right, and so on.
          if (/\bleft\b/.test(say.replace(/look for.*/i, ''))) expect(dx, say).toBeLessThan(1);
          if (/\bright\b/.test(say.replace(/the right room|right through|look for.*/gi, ''))) expect(dx, say).toBeGreaterThan(-1);
          if (/\bup\b/.test(say.replace('and up', ''))) expect(dy, say).toBeLessThan(1);
          if (/\bdown\b/.test(say)) expect(dy, say).toBeGreaterThan(-1);
          if (exit && !/yellow arrow/.test(say)) expect(say).toContain(inWords(def.rooms[exit.room]));
          for (const id of secret) if (secretDoor(w, id)) expect(say.toLowerCase()).not.toContain(rooms[id]);
        }
      });
    }
  });
});

describe('noticing that someone is lost', () => {
  const way = (length, id = 'a') => ({ target: { id }, length });
  const run = (d, seconds, f, opts) => {
    const cues = [];
    for (let t = 0; t < seconds; t += DT) {
      const cue = d.update(DT, way(f(t)), opts);
      if (cue) cues.push([cue, Math.round(t)]);
    }
    return cues;
  };
  it('stays quiet while you make progress', () => {
    const d = new LostDetector();
    expect(run(d, 40, (t) => 100 - t * 2)).toEqual([]);
    expect(d.level).toBe(0);
  });
  it('marks the way after a while in one place, then Dev speaks, then is plainer', () => {
    const d = new LostDetector();
    run(d, 20, () => 20);
    expect(d.level).toBe(1);
    const cues = run(d, 130, () => 20).map(([c]) => c);
    expect(cues).toEqual(['nudge', 'clear', 'dots']); // three times at most, then only the marks stay
    expect(run(d, 200, () => 20)).toEqual([]);
    expect(d.level).toBeGreaterThan(0);
  });
  it('speaks up when you walk away from it, twice at most', () => {
    const d = new LostDetector();
    const cues = run(d, 24, (t) => 10 + t * 3.5);
    expect(cues[0][0]).toBe('away');
    expect(cues[0][1]).toBeLessThan(5);
    expect(cues.length).toBe(1);
    run(d, 100, (t) => 94 + t * 3.5);
    expect(run(d, 60, (t) => 500 + t * 3.5).filter(([c]) => ['away', 'still'].includes(c)).length).toBe(0);
  });
  it('does not count waiting, hiding, puzzles or being watched', () => {
    const d = new LostDetector();
    expect(run(d, 300, () => 20, { busy: true })).toEqual([]);
    expect(d.level).toBe(0);
  });
  it('says nothing to someone already at the goal, and starts over with a new one', () => {
    const d = new LostDetector();
    expect(run(d, 200, () => 1)).toEqual([]);
    run(d, 30, () => 20);
    expect(d.level).toBeGreaterThan(0);
    d.update(DT, way(20, 'b'), {});
    expect(d.level).toBe(0);
  });
  it('a lost player pacing to and fro is noticed too', () => {
    const d = new LostDetector();
    expect(run(d, 90, (t) => 30 + Math.sin(t / 2) * 4).length).toBeGreaterThan(0);
  });
});
