import { describe, expect, it } from 'vitest';
import { buildLevel } from '../src/sim/level.js';
import { World } from '../src/sim/world.js';
import { currentRoom, knownDoors, knownPlaces, knownRoute, knows, objectiveTarget, packCells, unpackCells } from '../src/sim/mapModel.js';
import ch1 from '../src/levels/ch1_showcase.js';
import ch2 from '../src/levels/ch2_hidden_work.js';
import ch3 from '../src/levels/ch3_archive_vault.js';

const T = 32;
const goal = (was) => ch1.renamed[was];
const HACK = goal('Hack the service door');
const LIFT = goal('Reach the lift and call it');
const THEATRE = goal('Reach the FORGE X demo theatre');
const STILL = { x: 0, y: 0 };
const load = () => new World(buildLevel(ch1));
const put = (w, x, y) => {
  Object.assign(w.player, { x: x * T, y: y * T });
  w.explore();
};
const seenRooms = (w) => new Set(w.level.rooms.filter((r, i) => r && w.explored[i]));

describe('what the map knows', () => {
  it('starts with only the courtyard', () => {
    const w = load();
    w.update(1 / 60, STILL);
    expect([...seenRooms(w)]).toEqual(['courtyard']);
    expect(currentRoom(w)).toBe('courtyard');
  });
  it('never marks anything that is not real floor', () => {
    const w = load();
    for (const z of ch1.zones) put(w, z.x + z.w / 2, z.y + z.h / 2);
    w.explored.forEach((on, i) => on && expect(w.level.grid[i]).toBeTruthy());
  });
  it('a closed door hides what is behind it; opening it shows some', () => {
    const w = load();
    put(w, 34.5, 25);
    expect(seenRooms(w).has('service')).toBe(false);
    w.openDoor('service');
    w.explore();
    expect(seenRooms(w).has('service')).toBe(true);
    expect(seenRooms(w).has('hall')).toBe(false);
  });
  it('entering a room shows all of it', () => {
    const w = load();
    put(w, 64, 10);
    w.level.rooms.forEach((r, i) => r === 'office' && expect(w.explored[i]).toBe(1));
    expect(seenRooms(w).has('control')).toBe(false);
  });
  it('shows doors, hiding places and devices only once found, and never notes', () => {
    const w = load();
    put(w, 34.5, 25);
    expect(knownDoors(w)).toMatchObject([{ id: 'service', open: false }]);
    expect(knownPlaces(w).map((p) => p.id)).toEqual(['service']);
    w.openDoor('service');
    expect(knownDoors(w).find((d) => d.id === 'service').open).toBe(true);
    put(w, 64, 10);
    expect(knownPlaces(w).map((p) => p.id)).toContain('safe');
    for (const z of ch1.zones) put(w, z.x + z.w / 2, z.y + z.h / 2);
    expect(knownPlaces(w).some((p) => p.id.startsWith('note-'))).toBe(false);
  });
});

describe('objective marker', () => {
  it('every objective in the chapter points somewhere real', () => {
    const w = load();
    const goals = new Set();
    JSON.stringify(ch1, (key, v) => {
      if (key === 'objective') for (const t of Array.isArray(v) ? v.map((p) => p[1]) : [v]) goals.add(t);
      if (key === 'requires') for (const [, , t] of v) if (t) goals.add(t);
      return v;
    });
    goals.delete('');
    expect(goals.size).toBeGreaterThan(10);
    for (const g of goals) {
      w.objective = g;
      const t = objectiveTarget(w);
      expect(t, g).not.toBe(null);
      expect(w.level.at(Math.floor(t.x / T), Math.floor(t.y / T)), g).toBeTruthy();
    }
  });
  it('moves on when the objective does', () => {
    const w = load();
    w.setObjective(HACK);
    expect(objectiveTarget(w).id).toBe('service');
    w.setObjective(LIFT);
    expect(objectiveTarget(w).id).toBe('lift');
  });
  it('the route stops where explored floor ends', () => {
    const w = load();
    put(w, 34.5, 21);
    w.openDoor('service');
    w.openDoor('exit');
    w.explore();
    w.setObjective(THEATRE);
    const route = knownRoute(w, objectiveTarget(w));
    expect(route.length).toBeGreaterThan(1);
    for (const p of route) expect(knows(w, p.x, p.y)).toBe(true);
  });
});

describe('map in saves', () => {
  it('packs and unpacks exactly, and rejects the wrong size', () => {
    const cells = Uint8Array.from({ length: 1003 }, (_, i) => (i * 7) % 3 === 0 ? 1 : 0);
    expect(unpackCells(packCells(cells), cells.length)).toEqual(cells);
    expect(unpackCells(packCells(cells), 2000)).toBe(null);
    expect(unpackCells(undefined, 10)).toBe(null);
  });
  it('a secret door and its push-panel stay off the map until they are opened', () => {
    for (const def of [ch2, ch3]) {
      const w = new World(buildLevel(def));
      w.explored.fill(1);
      const secret = def.doors.filter((d) => d.look === 'panel').map((d) => d.id);
      expect(secret.length).toBeGreaterThan(1);
      for (const id of secret) {
        expect(knownDoors(w).some((d) => d.id === id), id).toBe(false);
        expect(knownPlaces(w).some((d) => d.id === id), id).toBe(false);
        w.openDoor(id);
        expect(knownDoors(w).some((d) => d.id === id), id).toBe(true);
      }
    }
  });
  it('comes back after a refresh', () => {
    const w = load();
    put(w, 64, 10);
    w.saveCheckpoint('t', w.player);
    const w2 = load();
    w2.restore(JSON.parse(JSON.stringify(w.checkpoint)));
    expect(w2.explored).toEqual(w.explored);
  });
  it('being caught keeps what was learned', () => {
    const w = load();
    put(w, 64, 10);
    w.restore(undefined, { restart: true });
    expect(seenRooms(w).has('office')).toBe(true);
  });
  it('saves from before the map show the rooms already visited', () => {
    const w = load();
    w.restore({ id: 'x', x: 60.8 * T, y: 17 * T, flags: ch1.zones.filter((z) => z.id !== 'lift').map((z) => `zone:${z.id}`), objective: '' });
    expect(seenRooms(w).has('hall')).toBe(true);
    expect(seenRooms(w).has('lift')).toBe(false);
  });
});
