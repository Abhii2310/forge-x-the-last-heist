import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HackPuzzle } from '../src/sim/hackPuzzle.js';
import { CircuitPuzzle } from '../src/sim/puzzles/circuit.js';
import { DeductionPuzzle } from '../src/sim/puzzles/deduction.js';
import { PatternPuzzle } from '../src/sim/puzzles/pattern.js';
import { SequencePuzzle, solutions } from '../src/sim/puzzles/sequence.js';
import { TuningPuzzle } from '../src/sim/puzzles/tuning.js';
import ch1 from '../src/levels/ch1_showcase.js';

const it_ = (id) => ch1.interactables.find((i) => i.id === id);

describe('circuit', () => {
  const parts = it_('breaker').circuit;
  const chain = ['supply', 'fuse', 'transformer', 'filter', 'rectifier', 'reader'];
  it('solves with the full chain, in any wiring order and direction', () => {
    const p = new CircuitPuzzle(parts);
    for (let i = chain.length - 1; i > 0; i--) {
      expect(p.solved).toBe(false);
      expect(p.connect(chain[i - 1], chain[i])).toBe('wired');
    }
    expect(p.solved).toBe(true);
    const q = new CircuitPuzzle(parts);
    expect(q.connect('fuse', 'supply')).toBe('wired'); // dragged from the far end
    expect(q.live).toEqual(['supply', 'fuse']);
  });
  it('refuses mismatched voltages and circles', () => {
    const p = new CircuitPuzzle(parts);
    expect(p.connect('supply', 'rectifier')).toBe('mismatch');
    expect(p.connect('supply', 'reader')).toBe('mismatch');
    const q = new CircuitPuzzle([{ id: 's', out: 1 }, { id: 'a', in: 1, out: 1 }, { id: 'b', in: 1, out: 1 }, { id: 'l', in: 1 }]);
    q.connect('a', 'b');
    expect(q.connect('b', 'a')).toBe('loop');
  });
  it('trips if a part is skipped', () => {
    const p = new CircuitPuzzle(parts);
    for (const [a, b] of [['supply', 'transformer'], ['transformer', 'rectifier'], ['rectifier', 'reader']]) p.connect(a, b);
    expect(p.bypassed).toBe(true);
    expect(p.solved).toBe(false);
  });
  it('has exactly one answer in Chapter 1', () => {
    let count = 0;
    const go = (id, used) => {
      const part = parts.find((q) => q.id === id);
      if (part.out === undefined) return void (used.length === parts.length && count++);
      for (const n of parts) if (!used.includes(n.id) && n.in === part.out) go(n.id, [...used, n.id]);
    };
    go('supply', ['supply']);
    expect(count).toBe(1);
  });
  it('each part takes one wire in and one out', () => {
    const p = new CircuitPuzzle(parts);
    p.connect('supply', 'fuse');
    p.connect('supply', 'transformer');
    expect(p.links.size).toBe(1);
    p.cut('transformer');
    expect(p.links.size).toBe(0);
  });
});

describe('pattern', () => {
  it('grows each round, and a mistake repeats only the current round', () => {
    const p = new PatternPuzzle({ rounds: [3, 4], seed: 31 });
    const first = p.shown;
    expect(first.slice(0, 2).map((x) => p.press(x))).toEqual(['next', 'next']);
    expect(p.press(first[2])).toBe('round');
    expect(p.shown.slice(0, 3)).toEqual(first);
    expect(p.press((p.shown[0] + 1) % 4)).toBe('wrong');
    expect(p.round).toBe(1);
    expect(p.shown.map((x) => p.press(x)).at(-1)).toBe('solved');
  });
  it('never shows the same light twice running', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { sequence } = new PatternPuzzle({ rounds: [6], seed });
      sequence.forEach((x, i) => expect(x).not.toBe(sequence[i - 1]));
    }
  });
});

describe('tuning', () => {
  const make = () => new TuningPuzzle(it_('pa').tuning);
  const hold = (p, s) => {
    const out = [];
    for (let t = 0; t < s; t += 1 / 60) out.push(p.update(1 / 60));
    return out.filter(Boolean);
  };
  it('locks only after holding the right station', () => {
    const p = make();
    const goal = p.stations.find((s) => s.target);
    p.set(goal.f);
    expect(hold(p, 0.6)).toEqual([]);
    expect(hold(p, 0.8)).toEqual(['solved']);
  });
  it('sweeping past does not lock, and a wrong station counts once', () => {
    const p = make();
    for (let f = p.min; f <= p.max; f += 0.1) {
      p.set(f);
      p.update(1 / 60);
    }
    expect(p.solved).toBe(false);
    p.set(p.stations.find((s) => !s.target).f);
    expect(hold(p, 6)).toEqual(['wrong']);
  });
  it('starts on static, and only the goal has the shape asked for', () => {
    const p = make();
    expect(p.tuned).toBe(false);
    expect(p.stations.filter((s) => s.shape === it_('pa').tuning.shape)).toEqual([p.stations.find((s) => s.target)]);
  });
});

describe('deduction', () => {
  it('accepts only the right card and explains every wrong one', () => {
    const { deduction } = it_('safe');
    for (const r of deduction.records) {
      const result = new DeductionPuzzle(deduction).choose(r.id);
      expect(result.ok).toBe(r.id === deduction.answer);
      if (!result.ok) expect(result.why.length).toBeGreaterThan(10);
    }
  });
});

describe('sequence', () => {
  const { sequence } = it_('camera-wing');
  it('has exactly one order that fits the card', () => {
    expect(solutions(sequence.switches.map(([id]) => id), sequence.rules)).toEqual([['alarm', 'recorder', 'lens', 'link']]);
  });
  it('a wrong switch resets, the right order finishes', () => {
    const p = new SequencePuzzle(sequence);
    expect(p.throw('alarm')).toBe('on');
    expect(p.throw('link')).toBe('wrong');
    expect(p.thrown).toEqual([]);
    expect(p.order.map((id) => p.throw(id)).at(-1)).toBe('solved');
  });
});

describe('help', () => {
  it('every objective has two hints', () => {
    for (const goal of Object.keys(ch1.targets)) expect(ch1.help[goal]?.length, goal).toBe(2);
    expect(Object.keys(ch1.help).sort()).toEqual(Object.keys(ch1.targets).sort());
  });
  it('tile routing: single steps always finish the board', () => {
    for (let seed = 1; seed < 200; seed++) {
      const p = new HackPuzzle({ size: 3 + (seed % 2), seed });
      let steps = 0;
      while (!p.solved && steps++ < 20) p.fixNext();
      expect(p.solved, `seed ${seed}`).toBe(true);
    }
  });
  it('circuit: single steps finish it, even from a wrong wiring', () => {
    const p = new CircuitPuzzle(it_('breaker').circuit);
    for (const [a, b] of [['supply', 'transformer'], ['transformer', 'rectifier'], ['rectifier', 'reader']]) p.connect(a, b);
    for (let i = 0; i < 8 && !p.solved; i++) p.connect(...p.nextWire);
    expect(p.solved).toBe(true);
    expect(p.nextWire).toBe(null);
  });
  it('records: single steps leave only the right card', () => {
    const { deduction } = it_('safe');
    const p = new DeductionPuzzle(deduction);
    while (p.ruleOutNext());
    expect(p.ruledOut.size).toBe(deduction.records.length - 1);
    expect(p.ruledOut.has(deduction.answer)).toBe(false);
  });
});

describe('variety in Chapter 1', () => {
  it('uses at least five kinds, and gives a hint for each', () => {
    const devices = ch1.interactables.filter((i) => ['hack', 'pin'].includes(i.type));
    const kinds = new Set(devices.map((d) => (d.type === 'pin' ? 'pin' : d.puzzle ?? 'tile')));
    expect(kinds.size).toBeGreaterThanOrEqual(5);
    for (const d of devices) expect(d.tips?.length, d.id).toBe(2);
  });
});

describe('page', () => {
  it('has no two elements with the same id', () => {
    const ids = [...readFileSync('index.html', 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});
