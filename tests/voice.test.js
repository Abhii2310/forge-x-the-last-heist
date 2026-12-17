import { existsSync, readdirSync, statSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL, directionParts, writtenLines } from '../tools/dev-voice/lines.mjs';
import { clipId, partsOf } from '../src/audio/speech.js';
import { audio } from '../src/audio/audio.js';
import { voice } from '../src/audio/voice.js';
import { settings } from '../src/core/save.js';
import { buildLevel } from '../src/sim/level.js';
import { World } from '../src/sim/world.js';
import { directions, findWay } from '../src/sim/guide.js';

vi.setConfig({ testTimeout: 120000 });
const DIR = new URL('../public/voice/', import.meta.url);
const has = (text) => existsSync(new URL(`${clipId(text)}.m4a`, DIR));

describe('recordings', () => {
  it('has one for every line Dev says in the story, hints, advice and warnings', () => {
    const lines = writtenLines();
    expect(lines.length).toBeGreaterThan(250);
    expect(lines.filter((l) => !has(l))).toEqual([]);
  });

  it('never mistakes a written line for a direction', () => {
    for (const line of writtenLines()) expect(partsOf(line)).toEqual([line]);
  });

  it('can speak every direction, from anywhere in the building', () => {
    const missing = new Set();
    let said = 0;
    for (const def of ALL) {
      const w = new World(buildLevel(def));
      for (const objective of Object.keys(def.targets ?? {})) {
        w.objective = objective;
        for (let y = 1; y < w.level.rows; y += 4) {
          for (let x = 1; x < w.level.cols; x += 3) {
            Object.assign(w.player, { x: x * 32 + 16, y: y * 32 + 16 });
            const way = findWay(w);
            if (!way) continue;
            for (const kind of ['nudge', 'clear', 'dots', 'away', 'still']) {
              const text = directions(w, way, kind);
              const parts = partsOf(text);
              expect(parts.join(' ')).toBe(text); // the pieces say exactly what the screen says
              said++;
              for (const p of parts) if (!has(p)) missing.add(p);
            }
          }
        }
      }
    }
    expect(said).toBeGreaterThan(2000);
    expect([...missing]).toEqual([]);
  });

  it('keeps no recording that nothing uses, and none that is empty', () => {
    const used = new Set([...writtenLines(), ...directionParts()].map((t) => `${clipId(t)}.m4a`));
    const files = readdirSync(DIR).filter((f) => f.endsWith('.m4a'));
    expect(files.filter((f) => !used.has(f))).toEqual([]);
    expect(files.filter((f) => statSync(new URL(f, DIR)).size < 1500)).toEqual([]);
    expect(used.size).toBe(new Set([...writtenLines(), ...directionParts()]).size); // no two lines share a name
  });
});

describe('playing them', () => {
  const started = [];
  const node = (more) => ({ connect: (to) => to, gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} }, ...more });
  const playing = () => started.filter((s) => !s.stopped);
  const settle = () => new Promise((r) => setTimeout(r, 5));

  beforeEach(() => {
    started.length = 0;
    Object.assign(settings.data, { volume: 0.8, voice: true, voiceVolume: 1 });
    audio.master = node();
    audio.ctx = {
      state: 'running', currentTime: 10,
      createGain: () => node(),
      createBuffer: (_, length, sampleRate) => ({ length, sampleRate, duration: length / sampleRate, getChannelData: () => new Float32Array(length) }),
      createBufferSource: () => node({ start(when, from) { Object.assign(this, { from }); started.push(this); }, stop() { this.stopped = true; } }),
      decodeAudioData: (file, done) => void done({ length: 24000, sampleRate: 24000, duration: 1, getChannelData: () => new Float32Array(24000) }),
    };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
    voice.files.clear();
    voice.held = false;
  });
  afterEach(() => {
    voice.stop();
    audio.ctx = null;
    vi.unstubAllGlobals();
  });

  it('speaks a line and reports when it is over', async () => {
    voice.say('One.');
    expect(voice.busy).toBe(true);
    await settle();
    expect(playing()).toHaveLength(1);
    started[0].onended();
    expect(voice.busy).toBe(false);
  });

  it('never speaks two lines at once, even if the first arrives late', async () => {
    voice.say('One.');
    voice.say('Two.');
    await settle();
    expect(started).toHaveLength(1);
    voice.say('Three.');
    await settle();
    expect(playing()).toHaveLength(1);
    started[0].onended(); // the old line ending says nothing about the new one
    expect(voice.busy).toBe(true);
  });

  it('stops when told to', async () => {
    voice.say('One.');
    await settle();
    voice.stop();
    expect(playing()).toHaveLength(0);
    expect(voice.busy).toBe(false);
  });

  it('waits behind a menu and carries on from the same place', async () => {
    voice.say('One.');
    await settle();
    audio.ctx.currentTime = 10.7;
    voice.hold(true);
    expect(playing()).toHaveLength(0);
    started[0].onended();
    expect(voice.busy).toBe(true);
    voice.hold(false);
    expect(playing()).toHaveLength(1);
    expect(started[1].from).toBeCloseTo(0.45, 5);
  });

  it('joins the pieces of a direction into one', async () => {
    voice.say('Take the door on your left, into the staff wing. The lift is past that.');
    await settle();
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(started).toHaveLength(1);
    expect(started[0].buffer.length).toBe(72000 + 480 + 4320);
  });

  it('leaves the words alone when a recording is missing', async () => {
    fetch.mockImplementation(async () => ({ ok: false, status: 404 }));
    voice.say('One.');
    await settle();
    expect(voice.busy).toBe(false);
    expect(started).toHaveLength(0);
    expect(voice.files.size).toBe(0);
  });

  it('is silent, and fetches nothing, when muted or before the first tap', async () => {
    voice.say('One.');
    await settle();
    voice.mute(true);
    expect(playing()).toHaveLength(0);
    fetch.mockClear();
    voice.prepare(['Two.']);
    voice.say('Two.');
    voice.mute(false);
    audio.ctx.state = 'suspended';
    voice.say('Three.');
    await settle();
    expect(fetch).not.toHaveBeenCalled();
    expect(voice.busy).toBe(false);
  });
});
