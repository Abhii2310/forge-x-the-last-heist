import { describe, expect, it } from 'vitest';
import { buildLevel } from '../src/sim/level.js';
import { resolveCircle } from '../src/sim/geometry.js';
import { World } from '../src/sim/world.js';
import ch1 from '../src/levels/ch1_showcase.js';

const STILL = { x: 0, y: 0 };
const T = 32;
const load = () => new World(buildLevel(ch1));
const find = (w, id) => w.level.interactables.find((i) => i.id === id);
const run = (w, s) => {
  for (let t = 0; t < s && !w.frozen; t += 1 / 60) w.update(1 / 60, STILL);
};
const put = (w, x, y) => Object.assign(w.player, { x: x * T, y: y * T });
const use = (w, id) => {
  const it = find(w, id);
  Object.assign(w.player, { x: it.x, y: it.y });
  expect(w.focus?.id).toBe(id);
  w.interact();
};
const at = (w, flags, [x, y]) => w.restore({ id: 't', x: x * T, y: y * T, flags, objective: '' });

/** Walks to an interactable or point with real movement. False if caught on the way. */
const walk = (w, goal, crouch = false) => {
  const it = typeof goal === 'string' ? find(w, goal) : { x: goal[0] * T, y: goal[1] * T };
  const there = () => (it.id ? w.focus?.id === it.id : Math.hypot(it.x - w.player.x, it.y - w.player.y) < 8);
  if (w.player.crouching !== crouch) w.toggleCrouch();
  const path = w.nav.path(w.player.x, w.player.y, it.x, it.y) ?? [];
  for (let i = 0; i < 3600 && !there(); i++) {
    if (w.frozen) return false;
    const t = path[0] ?? it;
    const d = Math.hypot(t.x - w.player.x, t.y - w.player.y);
    if (d < 4 && path.length) path.shift();
    else w.update(1 / 60, { x: (t.x - w.player.x) / d, y: (t.y - w.player.y) / d });
  }
  return there();
};
const hack = (w, id, seconds) => {
  if (!walk(w, id)) return false;
  w.interact();
  run(w, seconds);
  if (w.frozen) return false;
  w.finishHack(true);
  return true;
};

describe('access card', () => {
  it('reader needs the card, then power, says why each time, and opens with both', () => {
    const w = load();
    const denied = [];
    w.on('denied', (d) => denied.push(d));
    use(w, 'control');
    expect(denied[0].say.length).toBeGreaterThan(0);
    expect(w.has('open:control')).toBe(false);
    w.player.x = 0;
    use(w, 'safe');
    w.finishHack(true);
    expect(w.has('item:card')).toBe(true);
    expect(w.objective).toBe(ch1.renamed['Restore power to the card reader']);
    use(w, 'control');
    expect(w.has('open:control')).toBe(false);
    expect(denied.length).toBe(2);
    use(w, 'breaker');
    w.finishHack(true);
    expect(w.checkpoint.id).toBe('power');
    expect(w.objective).toBe(ch1.renamed['Use the staff card on the control room']);
    use(w, 'control');
    expect(w.has('open:control')).toBe(true);
  });
  it('power can be restored before finding the card without skipping a step', () => {
    const w = load();
    use(w, 'control');
    expect(w.objective).toBe(ch1.renamed['Get a staff card from the key safe']);
    use(w, 'breaker');
    w.finishHack(true);
    expect(w.objective).toBe(ch1.renamed['Get a staff card from the key safe']);
    use(w, 'safe');
    w.finishHack(true);
    expect(w.objective).toBe(ch1.renamed['Use the staff card on the control room']);
  });
  it('taking the card saves a checkpoint that still has it', () => {
    const w = load();
    use(w, 'safe');
    w.finishHack(true);
    expect(w.checkpoint.id).toBe('card');
    w.restore(undefined, { restart: true });
    expect(w.has('item:card')).toBe(true);
    expect(w.available(find(w, 'safe'))).toBe(false);
  });
});

describe('console, lockdown and lift', () => {
  it('a wrong or abandoned PIN changes nothing; the right one starts the reveal', () => {
    const w = load();
    let scene = null;
    w.on('cutscene', (id) => (scene = id));
    use(w, 'console');
    w.finishHack(false);
    expect(scene).toBe(null);
    use(w, 'console');
    w.finishHack(true);
    expect(scene).toBe('reveal');
    expect(w.frozen).toBe(true);
  });
  it('the PIN can be learned from the world', () => {
    const { code } = find(load(), 'console');
    expect(find(load(), 'note-plaque').text).toContain(code);
    expect(find(load(), 'note-trophy').text).toContain(code);
    expect(find(load(), 'note-rota').text).not.toContain(code); // the memo is a clue, not the answer
  });
  it('lift is dead before the lockdown, then takes time to arrive', () => {
    const w = load();
    w.flags.add('item:card');
    use(w, 'lift');
    expect(w.timers.length).toBe(0);
    w.beginLockdown({ ...ch1.cutscenes.reveal.lockdown });
    use(w, 'lift');
    put(w, 80.6, 23.05); // wait inside the store locker
    w.interact();
    run(w, 12);
    expect(w.has('open:lift')).toBe(false);
    run(w, 3);
    expect(w.has('open:lift')).toBe(true);
  });
  it('being caught while the lift is coming lets you call it again', () => {
    const w = load();
    w.flags.add('item:card');
    w.beginLockdown({ ...ch1.cutscenes.reveal.lockdown });
    use(w, 'lift');
    w.caught(w.guards[0]);
    w.restore(undefined, { restart: true });
    expect(w.timers.length).toBe(0);
    expect(w.available(find(w, 'lift'))).toBe(true);
    expect(w.has('lockdown')).toBe(true);
  });
  it('lockdown moves guards to the wing and survives a save', () => {
    const w = load();
    w.beginLockdown({ ...ch1.cutscenes.reveal.lockdown });
    const saved = JSON.parse(JSON.stringify(w.checkpoint)); // what localStorage does
    const w2 = load();
    w2.restore(saved);
    expect(w2.has('lockdown')).toBe(true);
    expect(w2.objective).toBe(ch1.cutscenes.reveal.lockdown.objective);
    expect(w2.guards.filter((g) => g.x > 60 * T).length).toBe(2);
  });
  it('stepping into the open lift starts the finale', () => {
    const w = load();
    let scene = null;
    w.on('cutscene', (id) => (scene = id));
    w.openDoor('lift');
    put(w, 80.5, 11.5);
    run(w, 0.1);
    expect(scene).toBe('finale');
  });
});

describe('saves', () => {
  it('every checkpoint stores its objective and reloads in place', () => {
    for (const z of ch1.zones.filter((q) => q.checkpoint)) {
      const w = load();
      put(w, z.x + z.w / 2, z.y + z.h / 2);
      w.update(1 / 60, STILL);
      expect(w.checkpoint.id).toBe(z.id);
      const w2 = load();
      w2.restore(JSON.parse(JSON.stringify(w.checkpoint)));
      expect(w2.objective).toBe(z.objective);
      expect(w2.player.x).toBeCloseTo(z.spawn[0] * T);
    }
  });
  it('accepts saves from the first build, which had no objective', () => {
    const w = load();
    w.restore({ id: 'corridor', x: 34 * T, y: 4.4 * T, flags: ['open:service', 'open:exit'], stats: { time: 90, spotted: 1, restarts: 2 } });
    run(w, 1);
    expect(w.stats.restarts).toBe(2);
    expect(w.objective).not.toBe('');
  });
});

describe('level layout', () => {
  const clear = (w, x, y) => {
    const b = { x, y };
    resolveCircle(w.solids, b, 9);
    return Math.hypot(b.x - x, b.y - y) < 0.5;
  };
  it('all routes, spawns and hiding exits are on open floor and connected', () => {
    const w = load();
    for (const d of w.level.doors) w.flags.add(`open:${d.id}`);
    w.rebuild();
    for (const g of w.level.guards) {
      for (const route of [g.route, g.lockRoute ?? []]) {
        route.forEach((p, i) => {
          expect(clear(w, p.x, p.y), `${g.id} ${i}`).toBe(true);
          const n = route[(i + 1) % route.length];
          expect(w.nav.path(p.x, p.y, n.x, n.y), `${g.id} ${i}`).not.toBe(null);
        });
      }
    }
    const spawns = [...ch1.zones.filter((z) => z.spawn).map((z) => z.spawn), [63.9, 11.4], [77.6, 29.5], ch1.cutscenes.reveal.lockdown.spawn];
    for (const s of spawns) expect(clear(w, s[0] * T, s[1] * T), `${s}`).toBe(true);
    for (const it of w.level.interactables) {
      const end = w.nav.path(w.player.x, w.player.y, it.x, it.y)?.at(-1);
      expect(end && Math.hypot(end.x - it.x, end.y - it.y) < 42, it.id).toBe(true);
    }
  });
  it('lift and control room are sealed until opened', () => {
    const w = load();
    for (const id of ['service', 'exit']) w.openDoor(id);
    for (const p of [[74, 10], [80.5, 11.5]]) {
      const path = w.nav.path(w.player.x, w.player.y, p[0] * T, p[1] * T);
      const end = path?.at(-1);
      expect(end && Math.hypot(end.x - p[0] * T, end.y - p[1] * T) < 30).toBeFalsy();
    }
  });
});

/**
 * Fairness: from each checkpoint, set off at 20 different moments. A plain
 * walking bot must get through sometimes, so a careful player always can.
 */
describe('fairness', () => {
  const base = ['open:service', 'open:exit', 'zone:intro'];
  const odds = (flags, spawn, plan) => {
    let wins = 0;
    for (let i = 0; i < 20; i++) {
      const w = load();
      at(w, flags, spawn);
      let caught = false;
      w.on('caught', () => (caught = true));
      run(w, i * 2.5);
      if (plan(w) && !caught) wins++;
    }
    return wins;
  };
  const report = (name, wins) => {
    console.log(`${name}: ${wins}/20 start times succeed`);
    expect(wins).toBeGreaterThanOrEqual(3);
  };
  it('hall', () => report('hall', odds(['open:service', 'zone:intro'], [34.4, 21], (w) => hack(w, 'camera', 5) && hack(w, 'exit', 10))));
  it('duty office', () => report('office', odds(base, [60.8, 17], (w) => hack(w, 'safe', 12))));
  it('breaker cabinet', () => report('breaker', odds([...base, 'item:card'], [63.9, 11.4], (w) => hack(w, 'breaker', 15))));
  it('control room', () => report('control', odds([...base, 'item:card', 'power:wing', 'done:breaker'], [77.6, 29.5, 11.4], (w) => {
    if (!walk(w, 'control')) return false;
    w.interact();
    return walk(w, [74, 11]);
  })));
  it('lift escape', () => report('lift', odds([...base, 'item:card', 'open:control', 'lockdown'], [74, 11.2], (w) => {
    if (!walk(w, 'lift')) return false;
    w.interact();
    if (!walk(w, 'hide-wing')) return false;
    w.interact();
    run(w, 15);
    w.interact();
    return !w.frozen && w.has('open:lift') && (walk(w, [80.5, 11.5]) || w.has('zone:lift'));
  })));
});
