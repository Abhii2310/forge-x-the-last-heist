import { describe, expect, it } from 'vitest';
import { HackPuzzle } from '../src/sim/hackPuzzle.js';
import { lineClear, raycast, resolveCircle } from '../src/sim/geometry.js';
import { canSee, lightAt } from '../src/sim/detection.js';
import { buildLevel } from '../src/sim/level.js';
import { World } from '../src/sim/world.js';
import ch1 from '../src/levels/ch1_showcase.js';

const STILL = { x: 0, y: 0 };
const run = (world, seconds, move = STILL) => {
  for (let t = 0; t < seconds; t += 1 / 60) world.update(1 / 60, typeof move === 'function' ? move() : move);
};

/** A small empty room with one guard, for testing rules in isolation. */
const room = (extra = {}) =>
  new World(
    buildLevel({
      cols: 22, rows: 14, start: { x: 12, y: 7 }, floors: [['hall', 1, 1, 20, 12]],
      doors: [], props: [], lights: [], cameras: [], interactables: [], zones: [],
      guards: [{ id: 'g', route: [{ x: 8, y: 7, look: 0 }] }], ...extra,
    })
  );

describe('geometry', () => {
  const wall = { x: 50, y: 0, w: 10, h: 100, tall: true };
  it('blocks rays at the wall face', () => {
    expect(raycast([wall], 0, 50, 1, 0, 200).t).toBeCloseTo(50);
    expect(lineClear([wall], 0, 50, 100, 50)).toBe(false);
    expect(lineClear([wall], 0, 150, 100, 150)).toBe(true);
  });
  it('slides a circle out of a wall', () => {
    const body = { x: 45, y: 50 };
    resolveCircle([wall], body, 9);
    expect(body.x).toBeCloseTo(41);
    expect(body.y).toBeCloseTo(50);
  });
});

describe('hack puzzle', () => {
  it('is never pre-solved and always solvable', () => {
    for (const size of [3, 4]) {
      for (let seed = 1; seed <= 60; seed++) {
        const p = new HackPuzzle({ size, seed });
        expect(p.solved).toBe(false);
        // turns = 0 everywhere is the original cut route.
        p.turns.fill(0);
        expect(p.solved).toBe(true);
      }
    }
  });
});

describe('detection', () => {
  it('sees ahead, not behind', () => {
    const w = room();
    const [g] = w.guards;
    g.angle = 0;
    expect(canSee(w, g, w.player)).toBe(true);
    g.angle = Math.PI;
    expect(canSee(w, g, w.player)).toBe(false);
  });
  it('low cover hides a crouching player but not a standing one', () => {
    const w = room({ props: [{ t: 'planter', x: 11, y: 7, w: 0.6, d: 3 }] });
    const [g] = w.guards;
    g.angle = 0;
    expect(canSee(w, g, w.player)).toBe(true);
    w.player.crouching = true;
    expect(canSee(w, g, w.player)).toBe(false);
  });
  it('darkness slows detection', () => {
    const lit = room({ lights: [{ x: 12, y: 7, r: 5, i: 1 }] });
    expect(lightAt(lit, lit.player.x, lit.player.y)).toBeGreaterThan(0.8);
    const dark = room();
    run(lit, 0.3);
    run(dark, 0.3);
    expect(lit.guards[0].awareness).toBeGreaterThan(dark.guards[0].awareness);
  });
});

describe('guard', () => {
  it('escalates to a chase and catches a player who stands still', () => {
    const w = room();
    let caught = false;
    w.on('caught', () => (caught = true));
    run(w, 8);
    expect(caught).toBe(true);
    expect(w.frozen).toBe(true);
  });
  it('loses a hidden player and goes back to patrol', () => {
    const w = room({ interactables: [{ id: 'h', type: 'hide', x: 12, y: 7.2 }] });
    const [g] = w.guards;
    w.player.x = 12 * 32;
    w.interact();
    g.setState('chase', w);
    g.target = { x: w.player.x, y: w.player.y };
    run(w, 30);
    expect(w.frozen).toBe(false);
    expect(g.state).toBe('patrol');
  });
  it('hears walking behind him but not crouching', () => {
    const go = (crouching) => {
      const w = room({ start: { x: 6.5, y: 7 } });
      w.guards[0].angle = 0;
      w.player.crouching = crouching;
      let heard = false;
      w.on('guard-state', () => (heard = true));
      let flip = 0;
      run(w, 1, () => ({ x: 0, y: flip++ % 60 < 30 ? 1 : -1 }));
      return heard;
    };
    expect(go(false)).toBe(true);
    expect(go(true)).toBe(false);
  });
});

describe('chapter 1 section', () => {
  const load = () => new World(buildLevel(ch1));
  const find = (w, id) => w.level.interactables.find((i) => i.id === id);

  it('starts with the player and every guard waypoint on open floor', () => {
    const w = load();
    const clear = (x, y, r = 9) => {
      const b = { x, y };
      resolveCircle(w.solids, b, r);
      return Math.hypot(b.x - x, b.y - y) < 0.5;
    };
    expect(clear(w.player.x, w.player.y)).toBe(true);
    for (const p of w.level.guards[0].route) expect(clear(p.x, p.y), JSON.stringify(p)).toBe(true);
    for (const z of w.level.zones) if (z.spawn) expect(clear(z.spawn[0] * 32, z.spawn[1] * 32), z.id).toBe(true);
  });

  it('gates progress behind each door, in order', () => {
    const w = load();
    const reach = (id) => {
      const it = find(w, id);
      const path = w.nav.path(w.player.x, w.player.y, it.x, it.y);
      const end = path?.at(-1);
      return Boolean(end) && Math.hypot(end.x - it.x, end.y - it.y) < 40;
    };
    expect(reach('service')).toBe(true);
    expect(reach('note-board')).toBe(true);
    expect(reach('exit')).toBe(false);
    w.openDoor('service');
    for (const id of ['pa', 'camera', 'exit', 'hide-service', 'hide-hall', 'note-plinth']) expect(reach(id), id).toBe(true);
    expect(reach('forge')).toBe(false);
    w.openDoor('exit');
    for (const id of ['forge', 'note-desk']) expect(reach(id), id).toBe(true);
  });

  it('patrols its whole route without getting stuck', () => {
    const w = load();
    const [g] = w.guards;
    const seen = new Set();
    for (let i = 0; i < 60 * 90; i++) {
      w.update(1 / 60, STILL);
      seen.add(g.leg);
    }
    expect(seen.size).toBe(g.def.route.length);
  });

  it('respawns at the checkpoint with doors kept open', () => {
    const w = load();
    w.openDoor('service');
    w.player.x = 34.4 * 32;
    w.player.y = 21 * 32;
    run(w, 0.1);
    expect(w.checkpoint.id).toBe('service-room');
    w.player.x = 20 * 32;
    w.caught(w.guards[0]);
    w.restore(undefined, { restart: true });
    expect(w.player.x).toBeCloseTo(34.4 * 32);
    expect(w.has('open:service')).toBe(true);
    expect(w.stats.restarts).toBe(1);
  });

  /** A bot plays the section end to end through the same rules a person uses. */
  it('can be completed start to finish using only player actions', () => {
    const w = load();
    let used = null;
    let caught = 0;
    w.on('use', (it) => (used = it.id));
    w.on('caught', () => caught++);
    const [g] = w.guards;
    const tick = (m = STILL) => w.update(1 / 60, m);
    const walk = (id) => {
      const it = find(w, id);
      let path = null;
      for (let i = 0; i < 60 * 60 && w.focus?.id !== id; i++) {
        if (w.frozen) return false;
        path ??= w.nav.path(w.player.x, w.player.y, it.x, it.y);
        const t = path[0] ?? it;
        const dx = t.x - w.player.x;
        const dy = t.y - w.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 4 && path.length) path.shift();
        else tick({ x: dx / d, y: dy / d });
      }
      return w.focus?.id === id;
    };
    const hack = (id, seconds) => {
      expect(walk(id), id).toBe(true);
      w.interact();
      run(w, seconds);
      w.finishHack(true);
    };
    hack('service', 6);
    expect(walk('hide-service')).toBe(true);
    w.interact();
    // Wait out the patrol in the locker, then lure him to the far corner.
    for (let i = 0; i < 60 * 90 && !(g.leg === 2 && g.y < 18 * 32); i++) tick();
    w.interact();
    hack('pa', 5);
    hack('camera', 5);
    hack('exit', 12);
    expect(walk('forge')).toBe(true);
    w.interact();
    expect(used).toBe('forge');
    expect(caught).toBe(0);
    expect(w.checkpoint.id).toBe('corridor');
  });
});
