import { describe, expect, it, vi } from 'vitest';
import { buildLevel } from '../src/sim/level.js';
import { resolveCircle } from '../src/sim/geometry.js';
import { World } from '../src/sim/world.js';
import { lightAt } from '../src/sim/detection.js';
import { knows, objectiveTarget } from '../src/sim/mapModel.js';
import { PredictPuzzle } from '../src/sim/puzzles/predict.js';
import { WavePuzzle } from '../src/sim/puzzles/wave.js';
import ch1 from '../src/levels/ch1_showcase.js';
import ch2 from '../src/levels/ch2_hidden_work.js';

const STILL = { x: 0, y: 0 };
const T = 32;
const DARK = ['off:a', 'off:b', 'off:c'];
const load = () => new World(buildLevel(ch2));
const find = (w, id) => w.level.interactables.find((i) => i.id === id);
const data = (id) => ch2.interactables.find((i) => i.id === id);
const run = (w, s, until = () => false) => {
  for (let t = 0; t < s && !w.frozen && !until(); t += 1 / 60) w.update(1 / 60, STILL);
};
const put = (w, x, y) => Object.assign(w.player, { x: x * T, y: y * T });
const at = (w, flags, [x, y]) => w.restore({ id: 't', x: x * T, y: y * T, flags: [...ch2.flags, ...flags], objective: '' });
const use = (w, id) => {
  const it = find(w, id);
  Object.assign(w.player, { x: it.x, y: it.y });
  expect(w.focus?.id).toBe(id);
  w.interact();
};
const walk = (w, goal, crouch = false) => {
  const it = typeof goal === 'string' ? find(w, goal) : { x: goal[0] * T, y: goal[1] * T };
  const there = () => (it.id ? w.focus?.id === it.id : Math.hypot(it.x - w.player.x, it.y - w.player.y) < 8);
  if (w.player.crouching !== crouch) w.toggleCrouch();
  const path = w.nav.path(w.player.x, w.player.y, it.x, it.y) ?? [];
  for (let i = 0; i < 5400 && !there(); i++) {
    if (w.frozen) return false;
    const t = path[0] ?? it;
    const d = Math.hypot(t.x - w.player.x, t.y - w.player.y);
    if (d < 4 && path.length) path.shift();
    else w.update(1 / 60, { x: (t.x - w.player.x) / d, y: (t.y - w.player.y) / d });
  }
  return there();
};
const empty = (w) => {
  w.guards = [];
  w.drones = [];
  w.cameras = [];
};

describe('new puzzles', () => {
  it('flight control: every path stays on the radar and the rule is the only answer', () => {
    const p = new PredictPuzzle(data('fleet').predict);
    for (const r of p.rounds) for (const [x, y] of [...r.path, r.answer]) expect(x >= 0 && y >= 0 && x < p.size && y < p.size).toBe(true);
    expect(p.guess(0, 0)).toBe('wrong');
    while (!p.solved) p.guess(...p.now.answer);
  });
  it('transmitter: needs the right shape held, and its hints finish it', () => {
    const p = new WavePuzzle(data('transmitter').wave);
    expect(p.matched).toBe(false);
    p.turn('s', 8);
    expect(p.set.s).toBe(0); // locked in round one
    let n = 0;
    while (!p.solved && n++ < 2000) {
      p.fixNext();
      p.update(1 / 60);
    }
    expect(p.solved).toBe(true);
  });
  it('no puzzle kind from Chapter 1 comes back, and none repeats', () => {
    const kinds = (c) => c.interactables.filter((i) => i.type === 'hack').map((i) => i.puzzle ?? 'tile');
    const mine = kinds(ch2);
    expect(new Set(mine).size).toBe(mine.length);
    expect(mine.length).toBe(2);
    expect(mine.filter((k) => kinds(ch1).includes(k))).toEqual([]);
  });
  it('every device has two written hints', () => {
    for (const i of ch2.interactables.filter((q) => q.type === 'hack' || q.type === 'pin')) expect(i.tips.length, i.id).toBe(2);
  });
});

describe('workshop lamps', () => {
  it('switches change real light, one set of switches opens the door, flipping everything does not', () => {
    const w = load();
    empty(w);
    const spot = [17 * T, 29.6 * T];
    expect(lightAt(w, ...spot)).toBeGreaterThan(0.5);
    const combos = [];
    for (let m = 0; m < 8; m++) {
      const v = load();
      empty(v);
      for (let i = 0; i < 3; i++) if (m & (1 << i)) use(v, `sw${i + 1}`);
      if (DARK.every((f) => v.has(f))) combos.push(m);
    }
    expect(combos).toEqual([3]); // boxes 1 and 2 only
    use(w, 'sw1');
    use(w, 'sw2');
    expect(lightAt(w, ...spot)).toBeLessThan(0.1);
    expect(w.checkpoint.id).toBe('dark');
    expect(w.checkpoint.objective).toBe(w.objective);
    use(w, 'sw3'); // lights back on: the door stays open
    expect(w.has('open:photo')).toBe(true);
  });
  it('being caught puts the lamps back as they were saved', () => {
    const w = load();
    empty(w);
    use(w, 'sw3');
    expect(w.has('off:a')).toBe(true);
    w.restore(undefined, { restart: true });
    expect(w.has('off:a')).toBe(false);
    expect(w.has('off:b')).toBe(true);
  });
});

describe('drones', () => {
  const lab = () => {
    const w = load();
    w.guards = w.guards.filter((g) => g.id === 'vale');
    w.drones = w.drones.filter((d) => d.id === 'd-lab');
    return w;
  };
  it('see over low cover but not through tall things', () => {
    const w = lab();
    const [d] = w.drones;
    Object.assign(d, { x: 22.6 * T, y: 41 * T, angle: -Math.PI / 2, state: 'patrol', waiting: 1 });
    w.player.crouching = true;
    put(w, 22.6, 38.5); // crouched behind the bench
    w.player.light = 1;
    d.update(1 / 60, w);
    expect(d.sees).toBe(true);
    put(w, 22.6, 37.2); // behind the glass
    d.update(1 / 60, w);
    expect(d.sees).toBe(false);
  });
  it('take far longer to notice someone in the dark', () => {
    const time = (flags) => {
      const w = load();
      w.guards = [];
      w.cameras = [];
      w.drones = w.drones.filter((d) => d.id === 'd-shop');
      at(w, flags, [17, 30]);
      const [d] = w.drones;
      let s = 0;
      while (d.awareness < 1 && s < 30) {
        Object.assign(d, { x: 19.6 * T, y: 30.9 * T, angle: Math.atan2(-0.9, -2.6), path: null, waiting: 1, state: 'patrol' });
        w.update(1 / 60, STILL);
        s += 1 / 60;
      }
      return s;
    };
    expect(time(DARK)).toBeGreaterThan(time([]) * 3);
  });
  it('never catch you themselves: they call guards, and cameras turn to look', () => {
    const w = load();
    at(w, ['power:floor', 'open:photo'], [41, 14]);
    const [cam] = w.cameras.filter((c) => c.id === 'cam-w1');
    w.droneAlarm(w.drones.find((d) => d.id === 'd-wing'));
    expect(w.guards.filter((g) => g.state === 'investigate').length).toBeGreaterThan(0);
    expect(cam.cue).not.toBe(null);
    expect(w.frozen).toBe(false);
  });
  it('a camera alarm brings the drones', () => {
    const w = load();
    at(w, ['power:floor', 'open:photo'], [41, 14]);
    run(w, 1);
    w.cameraAlarm(w.cameras[1]);
    expect(w.drones.find((d) => d.id === 'd-wing').state).toBe('inspect');
  });
  it('the wing drone and cameras wait for power; flight control grounds it for good', () => {
    const w = load();
    at(w, ['open:photo'], [28, 20.3]);
    const d = w.drones.find((q) => q.id === 'd-wing');
    const cam = w.cameras.find((c) => c.id === 'cam-w2');
    w.guards = [];
    run(w, 1);
    expect(d.state).toBe('docked');
    expect(cam.on(w)).toBe(false);
    w.flags.add('power:floor');
    run(w, 8);
    expect(d.state).not.toBe('docked');
    expect(cam.on(w)).toBe(true);
    use(w, 'fleet');
    w.finishHack(true);
    run(w, 30);
    expect(d.state).toBe('docked');
    expect(Math.hypot(d.x - d.def.route[0].x, d.y - d.def.route[0].y)).toBeLessThan(2);
  });
  it('fly their whole route without getting stuck', () => {
    const w = load();
    at(w, ['power:floor'], [4.5, 32.4]);
    w.guards = [];
    for (const d of w.drones) {
      const seen = new Set();
      for (let t = 0; t < 120 * 60 && seen.size < d.def.route.length; t++) {
        d.update(1 / 60, w);
        seen.add(d.leg);
      }
      expect(seen.size, d.id).toBe(d.def.route.length);
    }
  });
});

describe('sharp guards', () => {
  const chased = (hide) => {
    const w = load();
    at(w, [], [28, 43]);
    w.drones = [];
    w.guards = w.guards.filter((g) => g.id === 'vale');
    const [g] = w.guards;
    const it = find(w, 'hide-lab');
    Object.assign(g, { x: 20 * T, y: 45 * T });
    g.setState('chase', w);
    g.unseen = 1.3;
    g.awareness = 1;
    g.target = hide ? { x: it.x - 40, y: it.y } : { x: 8 * T, y: 41 * T };
    Object.assign(w.player, { hidden: it, x: it.x, y: it.y, returnTo: { x: it.x, y: it.y } });
    let caught = false;
    w.on('caught', () => (caught = true));
    run(w, 14);
    return [caught, w.alertedBy];
  };
  it('check the hiding place nearest to where they lost you', () => expect(chased(true)).toEqual([true, 'hide']));
  it('do not check one that is far away', () => expect(chased(false)[0]).toBe(false));
  it('radio each other when one starts a chase', () => {
    const w = load();
    const [a, b] = [w.guards[1], w.guards[2]];
    Object.assign(b, { x: a.x - 200, y: a.y });
    w.radioFor(a);
    expect(b.state).toBe('investigate');
  });
  it('look behind them now and then', () => {
    const w = load();
    put(w, 4.5, 32.4);
    const g = w.guards.find((q) => q.id === 'rowe');
    let turned = false;
    for (let t = 0; t < 40 * 60; t++) {
      g.update(1 / 60, w);
      if (g.glancing > 0 && Math.cos(g.angle - g.heading) < -0.8) turned = true;
    }
    expect(turned).toBe(true);
  });
  it('Chapter 1 guards keep their old habits', () => expect(ch1.guards.some((g) => g.sharp)).toBe(false));
});

describe('story flow', () => {
  it('runs from the lift to the vault, with the right objective at each step', () => {
    const w = load();
    const officer = w.guards.find((g) => g.id === 'rowe');
    empty(w);
    const scenes = [];
    w.on('cutscene', (id) => scenes.push(id));
    const goals = [];
    w.on('objective', (o) => goals.push(o));
    run(w, 0.1);
    const step = (id, hack = false) => {
      expect(walk(w, id), id).toBe(true);
      w.interact();
      if (hack) w.finishHack(true);
    };
    step('log');
    expect(w.has('open:lab')).toBe(true);
    step('sw1');
    step('sw2');
    expect(w.has('open:photo')).toBe(true);
    expect(walk(w, [44.4, 20])).toBe(true);
    w.player.x = 45 * T;
    w.interact(); // storage, before the power is on
    expect(w.has('open:storage')).toBe(false);
    step('switchgear');
    w.guards = [officer];
    walk(w, 'hide-power');
    w.interact();
    run(w, 45, () => w.has('power:floor'));
    expect(w.has('power:floor')).toBe(true);
    w.guards = [];
    w.interact();
    step('storage');
    step('records'); // locked until her tapes have been heard
    expect(w.has('item:login')).toBe(false);
    step('sen1');
    step('sen2');
    step('records');
    step('comms');
    step('transmitter', true);
    expect(scenes).toEqual(['signal']);
    w.beginLockdown({ ...ch2.cutscenes.signal.lockdown });
    expect(w.has('item:voice')).toBe(true);
    step('approach');
    walk(w, [67, 5]);
    expect(scenes).toEqual(['signal', 'vault']);
    expect(goals.length).toBe(11);
    expect(new Set(goals).size).toBe(11); // never goes back a step
  });
  it('reading the log late does not undo progress', () => {
    const w = load();
    empty(w);
    use(w, 'log');
    use(w, 'sw1');
    use(w, 'sw2');
    const before = w.objective;
    use(w, 'log');
    expect(w.objective).toBe(before);
  });
  it('the private room’s code can be learned from the world and is never spelled out', () => {
    const { code } = data('sen');
    expect(code).toBe('0906');
    expect(data('note-boot').text).toContain('09 JUNE');
    expect(ch2.interactables.some((i) => i.text?.includes(code))).toBe(false);
  });
  it('nothing optional is needed, and the three prototypes save when taken', () => {
    for (const [door, id, perk] of [['panel-a', 'soles', 'perk:soles'], ['panel-b', 'moth', 'perk:moth'], ['sen', 'echo', 'perk:echo']]) {
      const w = load();
      empty(w);
      w.openDoor(door);
      const it = find(w, id);
      const end = w.nav.path(it.x, it.y, find(w, door).x, find(w, door).y);
      expect(end, id).not.toBe(null);
      use(w, id);
      expect(w.checkpoint.flags).toContain(perk);
      expect(ch2.secrets).toContain(perk);
    }
  });
  it('soft soles really are quieter', () => {
    const w = load();
    const before = w.stepNoise;
    w.flags.add('perk:soles');
    expect(w.stepNoise).toBeLessThan(before * 0.6);
  });
});

describe('the officer who mends the power', () => {
  const pulled = () => {
    const w = load();
    at(w, ['open:lab', 'open:photo', 'off:a', 'off:c', 'zone:arrive'], [34.8, 4]);
    w.interact();
    return w;
  };
  it('always gets it done, wherever he was when the fuse went', () => {
    for (let i = 0; i < 12; i++) {
      const w = pulled();
      put(w, 4.5, 32.4); // nobody in his way
      const spare = w.guards.find((g) => g.id === 'rowe');
      for (let t = 0; t < i * 4 * 60; t++) spare.patrol(1 / 60, { ...w, errand: null, nav: w.nav, solids: w.solids, random: () => 0.5, emit() {} });
      run(w, 60, () => w.has('power:floor'));
      expect(w.has('power:floor'), `start ${i}`).toBe(true);
      expect(w.checkpoint.flags).toContain('power:floor');
    }
  });
  it('goes back to it after being distracted', () => {
    const w = pulled();
    put(w, 4.5, 32.4);
    run(w, 5);
    w.guards.find((g) => g.id === 'rowe').alertTo(30 * T, 18 * T, w, true);
    run(w, 60, () => w.has('power:floor'));
    expect(w.has('power:floor')).toBe(true);
  });
  it('leaves time to reach the crate, wherever everyone is', () => {
    for (let i = 0; i < 20; i++) {
      const w = load();
      at(w, ['open:lab', 'open:photo', 'off:a', 'off:c', 'zone:arrive'], [4.5, 32.4]);
      run(w, i * 2.7);
      put(w, 34.8, 4);
      w.interact();
      expect(walk(w, 'hide-power')).toBe(true);
      w.interact();
      run(w, 60, () => w.has('power:floor'));
      expect(w.frozen, `start ${i}`).toBe(false);
      expect(w.has('power:floor'), `start ${i}`).toBe(true);
    }
  });
  it('does not find you in the crate, and being caught lets you pull it again', () => {
    const w = pulled();
    walk(w, 'hide-power');
    w.interact();
    run(w, 45, () => w.has('power:floor'));
    expect(w.frozen).toBe(false);
    const again = pulled();
    again.restore(undefined, { restart: true });
    expect(again.errand).toBe(null);
    put(again, 34.8, 4);
    expect(again.focus?.id).toBe('switchgear');
  });
});

describe('level', () => {
  const clear = (w, x, y, solids = w.solids) => {
    const b = { x, y };
    resolveCircle(solids, b, 9);
    return Math.hypot(b.x - x, b.y - y) < 0.5;
  };
  const opened = () => {
    const w = load();
    for (const d of w.level.doors) w.flags.add(`open:${d.id}`);
    w.rebuild();
    return w;
  };
  it('routes, spawns and devices are on open floor and connected', () => {
    const w = opened();
    for (const g of w.level.guards) {
      for (const route of [g.route, g.lockRoute ?? []]) {
        route.forEach((p, i) => expect(clear(w, p.x, p.y), `${g.id} ${i}`).toBe(true));
      }
    }
    for (const d of w.level.drones) d.route.forEach((p, i) => expect(clear(w, p.x, p.y, w.airSolids), `${d.id} ${i}`).toBe(true));
    const saves = JSON.stringify(ch2).match(/"spawn":\[[\d.]+,[\d.]+\]/g).map((s) => JSON.parse(s.slice(8)));
    expect(saves.length).toBeGreaterThan(8);
    for (const [x, y] of saves) expect(clear(w, x * T, y * T), `spawn ${x},${y}`).toBe(true);
    for (const it of w.level.interactables) {
      const end = w.nav.path(w.player.x, w.player.y, it.x, it.y)?.at(-1);
      expect(end && Math.hypot(end.x - it.x, end.y - it.y) < 42, it.id).toBe(true);
    }
  });
  it('no locked area can be reached early', () => {
    const w = load();
    const reach = (x, y) => {
      const end = w.nav.path(w.player.x, w.player.y, x * T, y * T)?.at(-1);
      return Boolean(end && Math.hypot(end.x - x * T, end.y - y * T) < 30);
    };
    expect(reach(27, 32)).toBe(false);
    w.openDoor('lab');
    expect(reach(28, 18)).toBe(false);
    w.openDoor('photo');
    for (const p of [[45, 26], [51, 8], [67, 8], [66, 24], [10, 31], [41, 37]]) expect(reach(...p), `${p}`).toBe(false);
    w.openDoor('approach');
    expect(reach(67, 1.5)).toBe(false);
  });
  it('every objective has a place on the map and at least two hints', () => {
    const w = load();
    for (const [goal, spot] of Object.entries(ch2.targets)) {
      w.objective = goal;
      expect(objectiveTarget(w), `${spot}`).not.toBe(null);
      expect(ch2.help[goal]?.length, goal).toBeGreaterThanOrEqual(2);
      const always = ch2.help[goal].filter((l) => !Array.isArray(l)).length;
      expect(always + 1, goal).toBeGreaterThanOrEqual(2);
    }
  });
  it('the map starts empty and hides the secret rooms until they are opened', () => {
    const w = load();
    for (const z of ch2.zones) {
      put(w, z.x + z.w / 2, z.y + z.h / 2);
      w.explore();
    }
    expect(knows(w, 10 * T, 30 * T)).toBe(false);
    expect(knows(w, 41 * T, 37 * T)).toBe(false);
    expect(w.level.doors.length).toBe(ch2.doors.length);
  });
  it('checkpoints survive being written to storage and read back', () => {
    const w = load();
    empty(w);
    use(w, 'sw1');
    use(w, 'sw2');
    const spare = load();
    w.guards = [spare.guards.find((g) => g.id === 'rowe')];
    use(w, 'switchgear');
    put(w, 45, 26);
    run(w, 45, () => w.has('power:floor'));
    const w2 = load();
    w2.restore(JSON.parse(JSON.stringify(w.checkpoint)));
    expect(w2.has('power:floor')).toBe(true);
    expect(w2.lightOn({ unless: 'off:a' })).toBe(false);
    expect(w2.objective).toBe(w.objective);
  });
});

/** From each checkpoint, at 20 different moments, a plain walking bot that never hides must sometimes get through. */
describe('fairness', () => {
  const odds = (flags, spawn, plan) => {
    let wins = 0;
    for (let i = 0; i < 20; i++) {
      const w = load();
      at(w, flags, spawn);
      run(w, i * 2.3);
      if (!w.frozen && plan(w) && !w.frozen) wins++;
    }
    return wins;
  };
  const report = (name, wins) => {
    console.log(`ch2 ${name}: ${wins}/20 start times succeed`);
    expect(wins).toBeGreaterThanOrEqual(3);
  };
  const hack = (w, id, s) => walk(w, id) && (w.interact(), run(w, s), !w.frozen) && (w.finishHack(true), true);
  const wing = ['open:lab', 'open:photo', ...DARK.filter((f) => f !== 'off:b'), 'zone:arrive'];
  const powered = [...wing, 'power:floor'];
  it('lab', () => report('lab', odds(['zone:arrive'], [4.5, 32.4], (w) => walk(w, 'log') && (w.interact(), walk(w, [27, 32.8])))));
  it('workshop', () => report('workshop', odds(['open:lab', 'zone:arrive'], [27, 32.8], (w) => walk(w, 'sw2') && (w.interact(), walk(w, 'sw1')) && (w.interact(), w.has('open:photo')))));
  it('wing to power', () => report('power', odds(wing, [28, 20.3], (w) => walk(w, 'switchgear') && (w.interact(), walk(w, 'hide-power')) && (w.interact(), run(w, 45, () => w.has('power:floor')), w.has('power:floor')))));
  it('power to storage', () => report('storage', odds(powered, [33.6, 7.6], (w) => walk(w, 'storage') && (w.interact(), walk(w, [45, 23.4])))));
  it('storage to records', () => report('records', odds([...powered, 'open:storage'], [45, 23.4], (w) => walk(w, 'sen1') && (w.interact(), walk(w, 'sen2')) && (w.interact(), walk(w, 'records')) && (w.interact(), w.has('item:login')))));
  it('records to comms', () => report('comms', odds([...powered, 'open:storage', 'item:login'], [54, 32.6], (w) => walk(w, 'comms') && (w.interact(), walk(w, [51, 9])))));
  it('escape to the gate', () => report('gate', odds([...powered, 'open:comms', 'item:login', 'item:voice', 'lockdown'], [51, 9.6], (w) => walk(w, 'approach') && (w.interact(), walk(w, [67, 10])))));
});

/** Being caught while solving a puzzle, or straight after a respawn, is never the player's fault. */
describe('safe places', () => {
  const lab = ['zone:arrive'];
  const wing = [...lab, 'open:lab', 'open:photo', 'off:a', 'off:c'];
  const powered = [...wing, 'power:floor'];
  const stored = [...powered, 'open:storage'];
  const comms = [...stored, 'item:login', 'open:comms'];
  const locked = [...comms, 'item:voice', 'lockdown'];
  const standsStill = (flags, spot, wait) => {
    const w = load();
    at(w, flags, [4.5, 32.4]);
    run(w, wait);
    put(w, ...spot);
    run(w, 50);
    return !w.frozen;
  };
  it.each([
    ['fleet', wing], ['fleet', powered], ['records', stored], ['transmitter', comms], ['sen', locked],
  ])('%s can be solved without being seen', (id, flags) => {
    for (let i = 0; i < 12; i++) expect(standsStill(flags, [data(id).x, data(id).y], i * 3.1), `start ${i}`).toBe(true);
  });
  const zone = (id) => ch2.zones.find((z) => z.id === id).spawn;
  it.each([
    ['arrive', lab, zone('arrive')], ['workshop', [...lab, 'open:lab'], zone('workshop')], ['dark', wing, [28, 23.2]], ['wing', wing, zone('wing')],
    ['power', powered, [33.6, 7.6]], ['login', [...stored, 'item:login'], [54, 32.6]], ['comms', comms, zone('comms')],
    ['lockdown', locked, ch2.cutscenes.signal.lockdown.spawn], ['approach', locked, zone('approach')],
  ])('respawning at %s is safe', (_, flags, spawn) => {
    const w = load();
    at(w, flags, spawn);
    run(w, 50);
    expect(w.frozen).toBe(false);
  });
});

describe('saves', () => {
  it('a Chapter 1 save from before this update continues into Chapter 2, and finishing keeps its record', async () => {
    const box = {};
    vi.stubGlobal('localStorage', { getItem: (k) => box[k] ?? null, setItem: (k, v) => (box[k] = v) });
    const { save } = await import('../src/core/save.js');
    box['forgex.save.v1'] = JSON.stringify({ level: 'ch1', complete: true });
    expect(save.load()).toEqual({ level: 'ch2', checkpoint: null, done: ['ch1'] });
    save.store({ level: 'ch2', checkpoint: { id: 'wing' } });
    expect(save.load().checkpoint.id).toBe('wing');
    save.finish('ch2');
    expect(save.done).toEqual(['ch1', 'ch2']);
    save.store({ level: 'ch1' }); // a new game does not lock Chapter 2 again
    expect(save.done).toEqual(['ch1', 'ch2']);
    vi.unstubAllGlobals();
  });
});
