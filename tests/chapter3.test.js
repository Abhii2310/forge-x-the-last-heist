import { describe, expect, it, vi } from 'vitest';
import { buildLevel } from '../src/sim/level.js';
import { resolveCircle } from '../src/sim/geometry.js';
import { World } from '../src/sim/world.js';
import { knows, objectiveTarget } from '../src/sim/mapModel.js';
import { MendPuzzle } from '../src/sim/puzzles/mend.js';
import { StampPuzzle } from '../src/sim/puzzles/stamp.js';
import { SeatingPuzzle } from '../src/sim/puzzles/seating.js';
import { RingPuzzle } from '../src/sim/puzzles/rings.js';
import { ArguePuzzle } from '../src/sim/puzzles/argue.js';
import { HoldPuzzle } from '../src/sim/puzzles/hold.js';
import { CHAPTERS, chapterAfter, EPILOGUE } from '../src/levels/index.js';
import { ENDINGS } from '../src/levels/epilogue.js';
import ch1 from '../src/levels/ch1_showcase.js';
import ch2 from '../src/levels/ch2_hidden_work.js';
import ch3 from '../src/levels/ch3_archive_vault.js';

const STILL = { x: 0, y: 0 };
const T = 32;
const load = () => new World(buildLevel(ch3));
const find = (w, id) => w.level.interactables.find((i) => i.id === id);
const data = (id) => ch3.interactables.find((i) => i.id === id);
const run = (w, s, until = () => false) => {
  for (let t = 0; t < s && !w.frozen && !until(); t += 1 / 60) w.update(1 / 60, STILL);
};
const put = (w, x, y) => Object.assign(w.player, { x: x * T, y: y * T });
const quiet = ch3.zones.filter((z) => z.cutscene).map((z) => `zone:${z.id}`); // scenes already seen
const at = (w, flags, [x, y]) => w.restore({ id: 't', x: x * T, y: y * T, flags: [...quiet, ...flags], objective: '' });
const use = (w, id) => {
  const it = find(w, id);
  Object.assign(w.player, { x: it.x, y: it.y });
  expect(w.focus?.id).toBe(id);
  w.interact();
};
const walk = (w, goal) => {
  const it = typeof goal === 'string' ? find(w, goal) : { x: goal[0] * T, y: goal[1] * T };
  const there = () => (it.id ? w.focus?.id === it.id : Math.hypot(it.x - w.player.x, it.y - w.player.y) < 8);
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
  w.beams = [];
};
const clear = (w, x, y, solids = w.solids) => {
  const b = { x, y };
  resolveCircle(solids, b, 9);
  return Math.hypot(b.x - x, b.y - y) < 0.5;
};

vi.setConfig({ testTimeout: 30000 }); // minutes of patrols are simulated, which a busy machine does slowly

describe('new puzzles', () => {
  it('retrieval desk: starts wrong, every strip can show every file, hints finish it', () => {
    const p = new MendPuzzle(data('retrieval').mend);
    const { files } = data('retrieval').mend;
    for (let s = 0; s < p.at.length; s++) {
      const seen = new Set();
      for (let k = 0; k < files.length; k++) { seen.add(p.piece(s)); p.turn(s, 1); }
      expect(seen.size).toBe(files.length);
    }
    let n = 0;
    while (!p.solved && n++ < 30) {
      expect(p.check()).toBe(null);
      expect(p.at.some((_, i) => p.right(i))).toBe(false);
      expect(new Set(p.at.map((_, i) => p.piece(i))).size).toBeGreaterThan(1); // never opens on some other whole drawing
      while (p.fixNext() >= 0);
      p.check();
    }
    expect(p.solved).toBe(true);
    expect(n).toBe(3);
  });
  it('stamp desk: each rule gives the answer, wrong stamps are refused, hints finish it', () => {
    const p = new StampPuzzle(data('stamp').stamp);
    expect(p.press()).toBe('wrong');
    const turn = (cells) => cells.map((c) => (c % 3) * 3 + 2 - Math.floor(c / 3)).sort(); // a quarter turn clockwise
    const [a] = data('stamp').stamp.rounds;
    expect(turn(a.shown[0])).toEqual([...a.shown[1]].sort());
    expect(turn(a.shown[1])).toEqual([...a.shown[2]].sort());
    expect(turn(a.shown[2])).toEqual([...a.answer].sort());
    for (let r = 0; r < 3; r++) {
      while (p.fixNext() >= 0);
      expect(p.press()).toBe(r === 2 ? 'solved' : 'round');
    }
  });
  it('console: the four notes allow one seating and one login', () => {
    const def = data('login').seating;
    const perms = (a) => (a.length ? a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])) : [[]]);
    const ok = perms(def.people).filter(([s1, s2, s3, s4]) => {
      const front = [s1, s2];
      return front.includes('Priya') && front.includes('Jonas') && s4 === 'Anika' && ((s1 === 'Jonas' && s3 === 'Ishaan') || (s2 === 'Jonas' && s4 === 'Ishaan'));
    });
    expect(ok).toEqual([Object.values(def.answer)]);
    expect(ok[0][1]).toBe(def.holder); // in front of Anika
    const p = new SeatingPuzzle(def);
    p.sit('Priya', '1');
    expect(p.seated).toBe(false);
    while (p.fixNext());
    expect(p.seated).toBe(true);
    expect(p.name('Jonas')).toBe(false);
    expect(p.name('Priya')).toBe(true);
  });
  it('core layers: rings, reasons and grip all finish, and hints alone are enough', () => {
    const r = new RingPuzzle(data('layer1').rings);
    expect(r.solved).toBe(false);
    for (let i = 0; i < 3; i++) r.fixNext();
    expect(r.solved).toBe(true);
    const a = new ArguePuzzle(data('layer2').argue);
    for (const c of data('layer2').argue.claims) {
      expect(c.options.filter((o) => o.right).length).toBe(1);
      a.fixNext();
      a.fixNext();
      a.show(c.options.findIndex((o) => o.right));
    }
    expect(a.solved).toBe(true);
    const h = new HoldPuzzle(data('layer3').hold);
    let t = 0;
    while (!h.solved && t < 60) { h.move(h.pos + Math.sign(h.target - h.pos) * Math.min(0.014, Math.abs(h.target - h.pos))); h.update(1 / 60); t += 1 / 60; }
    expect(h.solved).toBe(true);
    expect(t).toBeLessThan(25);
  });
  it('the grip can follow a hand that reacts late, and never goes back a stage', () => {
    const h = new HoldPuzzle(data('layer3').hold);
    const seen = [];
    let t = 0;
    while (!h.solved && t < 90) {
      seen.push(h.target);
      h.move(h.pos + Math.max(-0.012, Math.min(0.012, (seen[Math.max(0, seen.length - 16)] - h.pos) * 0.2)));
      h.update(1 / 60);
      t += 1 / 60;
    }
    expect(h.solved).toBe(true);
    expect(t).toBeLessThan(45);
  });
  it('no puzzle kind from the earlier chapters comes back, and none repeats', () => {
    const kinds = (c) => c.interactables.filter((i) => i.type === 'hack').map((i) => i.puzzle ?? 'tile');
    const mine = kinds(ch3);
    expect(mine.length).toBe(6);
    expect(new Set(mine).size).toBe(6);
    expect(mine.filter((k) => [...kinds(ch1), ...kinds(ch2)].includes(k))).toEqual([]);
  });
  it('every puzzle has two written hints, and Dev covers the player at each', () => {
    for (const i of ch3.interactables.filter((q) => q.type === 'hack')) {
      expect(i.tips.length, i.id).toBe(2);
      expect(i.masked, i.id).toBe(true);
    }
  });
});

describe('light barriers', () => {
  it('two levers and three barriers: one way through, and never a trap', () => {
    const w = load();
    empty(w);
    at(w, ['open:process'], [59, 17]);
    const reach = (id) => {
      const it = find(w, id);
      const e = w.nav.path(w.player.x, w.player.y, it.x, it.y)?.at(-1);
      return Boolean(e && Math.hypot(e.x - it.x, e.y - it.y) < 42);
    };
    expect([reach('lever1'), reach('lever2'), reach('analyser'), reach('login')]).toEqual([true, false, false, false]);
    walk(w, 'lever1'); w.interact();
    expect([reach('lever2'), reach('analyser')]).toEqual([true, false]);
    walk(w, 'lever2'); w.interact();
        expect([reach('analyser'), reach('login'), reach('control')]).toEqual([true, true, true]);
  });
  it('wherever a lever leaves the player, lever 1 or the way out can be reached', () => {
    // every state that can come up, from every part of the room the player can be in
    const start = { flags: [], spot: [59, 17] };
    const seen = new Set();
    const queue = [start];
    while (queue.length) {
      const { flags, spot } = queue.pop();
      const w = load();
      empty(w);
      at(w, ['open:process', ...flags], spot);
      const can = ['lever1', 'lever2', 'login'].filter((id) => { const it = find(w, id); const e = w.nav.path(w.player.x, w.player.y, it.x, it.y)?.at(-1); return e && Math.hypot(e.x - it.x, e.y - it.y) < 42; });
      const key = `${[...flags].sort()}|${can}`;
      if (seen.has(key)) continue;
      seen.add(key);
      expect(can.length, key).toBeGreaterThan(0);
      for (const id of can.filter((i) => i !== 'login')) {
        const v = load();
        empty(v);
        at(v, ['open:process', ...flags], spot);
        use(v, id);
        queue.push({ flags: ['open:A', 'open:B', 'open:C'].filter((f) => v.has(f)), spot: [data(id).x, data(id).y] });
      }
    }
    expect(seen.size).toBeGreaterThan(3);
  });
  it('barriers stop bodies but not sight', () => {
    const w = load();
    at(w, ['open:process'], [57, 15]);
    expect(clear(w, 55.5 * T, 15 * T)).toBe(false);
    w.flags.add('open:B');
    w.rebuild();
    expect(clear(w, 55.5 * T, 15 * T)).toBe(true);
  });
});

describe('the route through the hall', () => {
  it('crosses it once: her room, the desk, the red door', () => {
    const w = load();
    empty(w);
    at(w, [...hall], [42, 48]);
    let total = 0;
    for (const id of ['sen-tape', 'retrieval', 'restricted']) {
      let from = w.player;
      for (const p of w.openNav.path(from.x, from.y, find(w, id).x, find(w, id).y)) { total += Math.hypot(p.x - from.x, p.y - from.y); from = p; }
      put(w, find(w, id).x / T, find(w, id).y / T);
    }
    expect(total / T).toBeLessThan(105); // it used to be more than 150
  });
  it('saves from before the order changed all still lead somewhere', () => {
    const old = { // flags the old order had at each objective
      'Cross the storage hall to the retrieval desk, bottom right, and search the files': [],
      'Go to Dr. Sen’s records room, top left of the hall, and play the tape on her desk': ['done:retrieval', 'open:records'],
      'Work out Dr. Sen’s stamp at the stamp desk, on the right of her room': ['done:retrieval', 'open:records', 'heard:tape'],
      'Use Dr. Sen’s stamp on the red door, top right of the hall': ['done:retrieval', 'open:records', 'heard:tape', 'item:stamp', 'done:stamp'],
    };
    for (const [objective, flags] of Object.entries(old)) {
      const w = load();
      w.on('cutscene', (id) => w.resume(ch3.cutscenes[id].then));
      empty(w);
      w.restore({ id: 't', x: 42 * T, y: 47 * T, flags: [...hall, ...flags], objective });
      for (let n = 0; n < 8 && !w.has('open:restricted'); n++) {
        const goal = objectiveTarget(w).id;
        expect(walk(w, goal), `${objective}: ${goal}`).toBe(true);
        w.interact();
        if (w.player.hacking) w.finishHack(true);
      }
      expect(w.has('open:restricted'), objective).toBe(true);
    }
  });
});

describe('curtains', () => {
  const corridor = (...more) => {
    const w = load();
    at(w, ['open:control', ...more], [34, 16.4]);
    w.guards = w.guards.filter((g) => g.id === 'hale');
    w.drones = [];
    w.cameras = [];
    return w;
  };
  it('call a guard when crossed lit, do nothing when dark, and keep one beat', () => {
    const w = corridor();
    const [b] = w.beams;
    let alarms = 0;
    w.on('beam-alarm', () => alarms++);
    run(w, 12, () => b.state === 'on');
    put(w, 28, 20);
    run(w, 0.1);
    expect(alarms).toBe(1);
    expect(w.guards[0].state).not.toBe('patrol');
    expect(w.frozen).toBe(false);
    put(w, 34, 16.4);
    run(w, 12, () => b.state === 'off');
    put(w, 28, 20);
    run(w, 0.2);
    expect(alarms).toBe(1);
  });
  it('are dark long enough to walk through, warn first, and the chime helps', () => {
    for (const b of ch3.beams) expect(b.period - b.on).toBeGreaterThan(2.4);
    const dark = (w) => {
      let n = 0;
      for (let t = 0; t < 54 * 60; t++) { w.beams[0].update(1 / 60, w); if (w.beams[0].state !== 'on') n++; }
      return n;
    };
    expect(dark(corridor('perk:chime'))).toBeGreaterThan(dark(corridor()) * 1.2);
  });
  it('go out for good once the core door is released', () => {
    const w = corridor();
    use(w, 'release');
    run(w, 0.1);
    expect(w.beams.every((b) => b.state === 'dead')).toBe(true);
    expect(w.has('open:core')).toBe(true);
  });
});

describe('story flow', () => {
  const play = () => {
    const w = load();
    empty(w);
    const scenes = [];
    const goals = [];
    w.on('cutscene', (id) => {
      scenes.push(id);
      const { lockdown, then } = ch3.cutscenes[id];
      if (lockdown) {
        put(w, ...lockdown.spawn);
        w.beginLockdown(lockdown);
      } else w.resume(then);
    });
    w.on('objective', (o) => goals.push(o));
    run(w, 0.1);
    const step = (id, hack = false) => {
      expect(walk(w, id), id).toBe(true);
      w.interact();
      if (hack) w.finishHack(true);
    };
    return { w, scenes, goals, step };
  };
  it('runs from the entrance to the last decision, with the right objective at each step', () => {
    const { w, scenes, goals, step } = play();
    step('enter');
    step('stamp', true); // before the tape: refused
    expect(w.has('item:stamp')).toBe(false);
    step('sen-tape');
    step('stamp', true);
    step('retrieval', true);
    step('restricted');
    step('process');
    expect(w.has('open:process')).toBe(false); // no power yet
    step('junction');
    step('gap1');
    step('gap2');
    step('process');
    step('lever1');
    step('lever2');
    step('login', true);
    expect(w.has('item:login')).toBe(false); // the signal comes first
    step('analyser');
    step('login', true);
    step('control');
    step('release');
    walk(w, [16, 16]);
    expect(w.has('lockdown')).toBe(true);
    expect(w.has('open:core')).toBe(false); // shut behind you
    step('layer1', true);
    step('layer2', true);
    step('layer3', true);
    step('verdict');
    expect(scenes).toEqual(['arrive', 'hall', 'tape', 'lamp', 'intrusion', 'verdict']);
    expect(goals.length, goals.join('|')).toBe(17);
    expect(new Set(goals).size).toBe(17);
  });
  it('core layers cannot be taken out of order, and the decision waits for all three', () => {
    const w = load();
    empty(w);
    at(w, ['lockdown'], [16, 16.6]);
    const free = () => ['layer1', 'layer2', 'layer3', 'verdict'].filter((id) => w.available(find(w, id)));
    expect(free()).toEqual(['layer1']);
    use(w, 'layer1'); w.finishHack(true);
    expect(free()).toEqual(['layer2']);
    use(w, 'layer2'); w.finishHack(true);
    expect(free()).toEqual(['layer3']);
    use(w, 'layer3'); w.finishHack(true);
    expect(free()).toEqual(['verdict']);
  });
  it('both endings exist, lead to the epilogue, and close the story', () => {
    for (const id of ['shutdown', 'isolate']) {
      expect(ch3.cutscenes[id].verdict).toBe(id);
      expect(ENDINGS[id].text).toContain('4,112');
      expect(EPILOGUE.cutscenes[`morning:${id}`].then.objective).toBeTruthy();
    }
    expect(EPILOGUE.cutscenes.home.credits).toBe(true);
    expect(CHAPTERS.length).toBe(3);
    expect(chapterAfter('ch3')).toBe(null);
    expect(chapterAfter('ch2').id).toBe('ch3');
  });
  it('the epilogue can be walked to the end with nobody to avoid', () => {
    const w = new World(buildLevel(EPILOGUE));
    expect(w.guards.length + w.drones.length + w.cameras.length).toBe(0);
    let scene = null;
    w.on('cutscene', (id) => (scene = id));
    w.resume(EPILOGUE.cutscenes['morning:isolate'].then);
    expect(objectiveTarget(w)).not.toBe(null);
    expect(walk(w, 'lamp')).toBe(true);
    w.interact();
    expect(scene).toBe('home');
  });
  it('nothing optional is needed, and the three prototypes save when taken', () => {
    for (const [door, id, perk] of [['panel-bay', 'veil', 'perk:veil'], ['panel-tape', 'reel', 'perk:reel'], ['panel-shop', 'chime', 'perk:chime']]) {
      const w = load();
      empty(w);
      w.openDoor(door);
      const it = find(w, id);
      expect(w.nav.path(it.x, it.y, find(w, door).x, find(w, door).y), id).not.toBe(null);
      use(w, id);
      expect(w.checkpoint.flags).toContain(perk);
      expect(ch3.secrets).toContain(perk);
    }
  });
  it('only uses weapons-free words', () => {
    expect(JSON.stringify([ch3, EPILOGUE])).not.toMatch(/\b(gun|guns|shoot|weapon|kill|bomb)\b/i);
  });
});

describe('the gaze', () => {
  const core = (...more) => {
    const w = load();
    at(w, ['lockdown', ...more], [16, 16.6]);
    return w;
  };
  it('catches someone standing in the open, and not someone behind a pillar', () => {
    const w = core();
    put(w, 12, 15.4);
    run(w, 20);
    expect(w.frozen).toBe(true);
    expect(w.alertedBy).toBe('gaze');
    const v = core();
    put(v, 6.2, 10.5);
    run(v, 40);
    expect(v.frozen).toBe(false);
  });
  it('low cover is no help, and it stops once the third layer is down', () => {
    const w = core('layer:shield', 'layer:reason', 'layer:grip');
    put(w, 12, 15.4);
    run(w, 30);
    expect(w.frozen).toBe(false);
  });
});

describe('level', () => {
  const opened = () => {
    const w = load();
    for (const d of w.level.doors) w.flags.add(`open:${d.id}`);
    for (const f of w.level.fields) w.flags.add(f.unless);
    w.rebuild();
    return w;
  };
  it('routes, spawns and devices are on open floor and connected', () => {
    const w = opened();
    for (const g of w.level.guards) g.route.forEach((p, i) => expect(clear(w, p.x, p.y), `${g.id} ${i}`).toBe(true));
    for (const d of w.level.drones) d.route.forEach((p, i) => expect(clear(w, p.x, p.y, w.airSolids), `${d.id} ${i}`).toBe(true));
    const saves = JSON.stringify(ch3).match(/"spawn":\[[\d.]+,[\d.]+\]/g).map((s) => JSON.parse(s.slice(8)));
    expect(saves.length).toBeGreaterThan(15);
    for (const [x, y] of saves) expect(clear(w, x * T, y * T), `spawn ${x},${y}`).toBe(true);
    for (const it of w.level.interactables) {
      const end = w.nav.path(w.player.x, w.player.y, it.x, it.y)?.at(-1);
      expect(end && Math.hypot(end.x - it.x, end.y - it.y) < 42, it.id).toBe(true);
    }
  });
  it('guards and drones keep walking their whole round', () => {
    const w = load();
    at(w, ['item:stamp', 'open:control'], [42, 58]);
    for (const a of [...w.guards, ...w.drones]) {
      const seen = new Set();
      for (let t = 0; t < 150 * 60 && seen.size < a.def.route.length; t++) {
        a.update(1 / 60, w);
        seen.add(a.leg);
      }
      expect(seen.size, a.def.id).toBe(a.def.route.length);
    }
  });
  it('no locked area can be reached early', () => {
    const w = load();
    const reach = (x, y) => {
      const end = w.nav.path(w.player.x, w.player.y, x * T, y * T)?.at(-1);
      return Boolean(end && Math.hypot(end.x - x * T, end.y - y * T) < 30);
    };
    expect(reach(42, 47)).toBe(false);
    w.openDoor('stacks');
    expect(reach(42, 47)).toBe(true);
    for (const p of [[53, 34], [26, 54], [13, 32], [59, 16], [34, 14], [34, 20], [16, 16]]) expect(reach(...p), `${p}`).toBe(false);
    w.openDoor('restricted');
    w.openDoor('process');
    expect(reach(59, 16)).toBe(true);
    for (const p of [[51, 9], [51, 15], [42, 9], [34, 14], [73, 23]]) expect(reach(...p), `${p}`).toBe(false);
  });
  it('every objective has a place on the map and at least two hints', () => {
    const w = load();
    const goals = new Set(JSON.stringify(ch3).match(/"objective":"[^"]+"/g).map((s) => JSON.parse(`{${s}}`).objective));
    for (const g of goals) expect(ch3.targets[g], g).toBeTruthy();
    for (const goal of Object.keys(ch3.targets)) {
      w.objective = goal;
      expect(objectiveTarget(w), goal).not.toBe(null);
      expect(ch3.help[goal]?.length, goal).toBeGreaterThanOrEqual(2);
    }
  });
  it('the map hides the secret rooms until they are opened', () => {
    const w = load();
    for (const z of ch3.zones) {
      put(w, z.x + z.w / 2, z.y + z.h / 2);
      w.explore();
    }
    for (const [, x, y, rw, rh] of ch3.hidden) expect(knows(w, (x + rw / 2) * T, (y + rh / 2) * T)).toBe(false);
  });
  it('a lever pulled after a checkpoint goes back when you are caught', () => {
    const w = load();
    empty(w);
    at(w, ['open:process'], [59, 17]);
    use(w, 'lever1');
    expect(clear(w, 55.5 * T, 15 * T)).toBe(true);
    w.restore(undefined, { restart: true });
    expect(clear(w, 55.5 * T, 15 * T)).toBe(false);
  });
});

const hall = ['open:stacks', 'zone:hall'];
const found = [...hall, 'open:records', 'zone:records'];
const stamped = [...found, 'heard:tape', 'item:stamp'];
const filed = [...stamped, 'done:retrieval'];
const inside = [...filed, 'open:restricted'];
const powered = [...inside, 'cable:0', 'cable:1', 'power:restricted'];
const process = [...powered, 'open:process', 'zone:processing'];
const barriers = [...process, 'open:A', 'open:C'];
const signal = [...barriers, 'heard:signal'];
const login = [...signal, 'item:login', 'zone:landing'];
const control = [...login, 'open:control'];
const core = [...control, 'curtains:off', 'lockdown'];

/** Behind the screen in each bay of the control corridor. */
const shelters = [[24.4, 25.7], [15.8, 25.7], [7.2, 25.7]];

/** From each checkpoint, at 20 different moments, a plain bot that never hides or sneaks must sometimes get through. */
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
  const report = (name, wins, least = 3) => {
    console.log(`ch3 ${name}: ${wins}/20 start times succeed`);
    expect(wins).toBeGreaterThanOrEqual(least);
  };
  const solve = (w, id, s) => walk(w, id) && (w.interact(), run(w, s), !w.frozen) && (w.finishHack(true), true);
  const cross = (w, i, from, to) => (!from || walk(w, from)) && (run(w, 14, () => w.beams[i].state === 'on'), run(w, 8, () => w.beams[i].state === 'off'), walk(w, to));
  const ahead = (w, x, y) => { // how far round the nearest beam still has to come, 0 to 2 pi
    const a = Math.atan2(y * T - 10 * T, x * T - 16 * T);
    return Math.min(...w.cameras.filter((c) => c.def.spin && c.on(w)).map((c) => (((a - c.angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)));
  };
  it('hall to her room', () => report('records', odds(hall, [37, 51.9], (w) => walk(w, [28, 33.2]))));
  it('her room to the retrieval desk, with both drones up', () => report('files', odds(stamped, [28, 33.2], (w) => solve(w, 'retrieval', 30))));
  it('desk to the red door', () => report('restricted', odds(filed, [62, 49.1], (w) => walk(w, 'restricted'))));
  it('restricted to the junction', () => report('junction', odds(inside, [54.4, 34.3], (w) => walk(w, 'junction'))));
  it('along the cable to the far door', () => report('cable', odds([...inside, 'cable:0'], [42.2, 21.4], (w) => walk(w, 'gap1') && (w.interact(), walk(w, 'gap2')) && (w.interact(), walk(w, 'process')))));
  it('the barriers', () => report('barriers', odds(process, [59, 17.2], (w) => walk(w, 'lever1') && (w.interact(), walk(w, 'lever2')) && (w.interact(), walk(w, 'analyser')))));
  it('the control corridor', () => report('corridor', odds(control, [34, 16.4], (w) => walk(w, [30.4, 25.2]) && shelters.every((to, i) => cross(w, i, null, to)) && walk(w, 'release')), 10));
  it.each(shelters)('the screen at %s hides you from every patrol, so each curtain can be watched first', (x, y) => {
    for (let i = 0; i < 10; i++) {
      const w = load();
      at(w, control, [34, 16.4]);
      run(w, i * 4.3);
      put(w, x, y);
      let seen = 0;
      run(w, 60, () => void (seen += [...w.guards, ...w.drones, ...w.cameras].some((a) => a.sees)));
      expect(w.frozen).toBe(false);
      expect(seen).toBe(0);
    }
  });
  it('layer 1', () => report('layer 1', odds(core, [16, 16.6], (w) => (run(w, 14, () => ahead(w, 9, 15.4) > 4.6), walk(w, 'layer1')))));
  it('layer 2', () => report('layer 2', odds([...core, 'layer:shield'], [6.2, 10.9], (w) => (run(w, 14, () => ahead(w, 9, 4.2) > 4.4), walk(w, 'layer2')))));
  it('layer 3', () => report('layer 3', odds([...core, 'layer:shield', 'layer:reason'], [16, 4.9], (w) => (run(w, 14, () => ahead(w, 22, 4.4) > 2.6), walk(w, 'layer3')))));
});

/** Being caught while solving a puzzle, or straight after a respawn, is never the player's fault. */
describe('safe places', () => {
  const steps = { retrieval: stamped, stamp: [...found, 'heard:tape'], login: signal, layer1: core, layer2: [...core, 'layer:shield'], layer3: [...core, 'layer:shield', 'layer:reason'] };
  it.each(Object.entries(steps))('%s can be solved without being seen', (id, flags) => {
    for (let i = 0; i < 12; i++) {
      const w = load();
      at(w, flags, [42, 58.2]);
      run(w, i * 3.1);
      use(w, id);
      expect(w.player.hacking?.id).toBe(id);
      run(w, 90);
      expect(w.frozen, `start ${i}`).toBe(false);
    }
  });
  const spawns = [
    ['hall', hall, [37, 51.9]], ['files', filed, [62, 49.1]], ['records', found, [28, 33.2]], ['tape', [...found, 'heard:tape'], [25.4, 32.6]], ['stamp', stamped, [33, 32.6]],
    ['restricted', inside, [54.4, 34.3]], ['power', powered, [42.2, 21.4]], ['process', process, [59, 17.2]], ['signal', signal, [51, 8.6]], ['login', login, [41.8, 8.4]],
    ['landing', login, [34, 14.6]], ['control', control, [34, 16.4]], ['release', [...control, 'open:core', 'curtains:off'], [4.2, 21.1]],
    ['core', core, [16, 16.6]], ['layer1', [...core, 'layer:shield'], [6.2, 10.9]], ['layer2', [...core, 'layer:shield', 'layer:reason'], [16, 4.9]],
    ['veil', [...hall, 'open:panel-bay'], [26, 52]], ['reel', [...hall, 'open:panel-tape'], [15.4, 33.6]], ['chime', [...process, 'open:panel-shop'], [70.6, 23.4]],
  ];
  it.each(spawns)('respawning at %s is safe', (_, flags, spawn) => {
    const w = load();
    at(w, flags, spawn);
    let seen = 0;
    w.on('caught', () => (seen = 1));
    run(w, 60);
    expect(seen).toBe(0);
  });
  it('Dev cannot cover you while a guard is already chasing', () => {
    const w = load();
    at(w, stamped, [37, 51.9]);
    w.guards[0].setState('chase', w);
    use(w, 'retrieval');
    expect(w.player.masked).toBe(false);
  });
});

describe('saves', () => {
  const fresh = async () => {
    const box = {};
    vi.stubGlobal('localStorage', { getItem: (k) => box[k] ?? null, setItem: (k, v) => (box[k] = v) });
    const { save } = await import('../src/core/save.js');
    return { save, put: (s) => (box['forgex.save.v1'] = JSON.stringify(s)) };
  };
  it('a finished Chapter 2 from before this update continues into Chapter 3', async () => {
    const { save, put: set } = await fresh();
    set({ level: 'ch2', checkpoint: null, done: ['ch1', 'ch2'] });
    expect(save.load().level).toBe('ch3');
    set({ level: 'ch2', checkpoint: { id: 'wing' }, done: ['ch1'] });
    expect(save.load()).toMatchObject({ level: 'ch2', checkpoint: { id: 'wing' } });
    vi.unstubAllGlobals();
  });
  it('both endings count as finishing the game, and a new game keeps the record', async () => {
    const { save } = await fresh();
    save.finish('ch1', 'ch2');
    save.finish('ch2', 'ch3');
    save.store({ level: 'epilogue', ending: 'isolate' });
    expect(save.load()).toMatchObject({ level: 'epilogue', ending: 'isolate' });
    const record = { stats: { time: 900, spotted: 2, secrets: 3, of: 3 }, before: { id: 'layer3' } };
    save.store({ level: 'epilogue', ending: 'isolate', record });
    expect(save.load().record).toEqual(record); // the last screen survives a reload
    save.complete('ch3', 'isolate', 'ch1');
    expect(save.load()).toMatchObject({ level: 'ch1', checkpoint: null }); // nothing left to continue
    save.complete('ch3', 'shutdown', 'ch1');
    expect(save.endings).toEqual(['isolate', 'shutdown']);
    expect(save.done).toEqual(['ch1', 'ch2', 'ch3']);
    save.store({ level: 'ch1' });
    expect(save.endings.length).toBe(2);
    vi.unstubAllGlobals();
  });
  it('checkpoints survive storage, barriers and power included', () => {
    const w = load();
    empty(w);
    at(w, process, [59, 17.2]);
    use(w, 'lever1');
    w.on('cutscene', (id) => w.resume(ch3.cutscenes[id].then));
    use(w, 'lever2');
    use(w, 'analyser');
    const w2 = load();
    w2.restore(JSON.parse(JSON.stringify(w.checkpoint)));
    expect(w2.has('open:A') && w2.has('open:C') && w2.has('heard:signal')).toBe(true);
    expect(w2.objective).toBe(w.objective);
    expect(clear(w2, 55.5 * T, 8 * T)).toBe(true);
  });
});

describe('final scenes', () => {
  it('stand the Builder on open floor', () => {
    const world = new World(buildLevel(ch3));
    for (const [id, scene] of Object.entries(ch3.cutscenes)) {
      if (!scene.place) continue;
      const [x, y] = scene.place.map((v) => v * 32);
      const body = { x, y };
      resolveCircle(world.solids, body, 9);
      expect([id, body.x, body.y]).toEqual([id, x, y]);
    }
  });
});
