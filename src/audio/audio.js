import { settings } from '../core/save.js';

/** All sound is synthesised here, except Dev’s voice (voice.js), which is recorded. */
class Audio {
  ctx = null;
  wakingUntil = 0; // coming back to the page, sound takes a moment to start again

  /** Browsers only allow sound after a tap or key press, so this is called from one. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = settings.data.volume;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    const n = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, n * 2, n);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.#ambience();
  }

  setVolume(v) {
    settings.set('volume', v);
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  suspend(on) {
    if (!this.ctx) return;
    if (on) this.ctx.suspend();
    else {
      this.wakingUntil = performance.now() + 1000;
      this.ctx.resume();
    }
  }

  get running() {
    return this.ctx?.state === 'running';
  }

  /** Older iPhones only take callbacks here. */
  decode(file) {
    return new Promise((done, fail) => this.ctx.decodeAudioData(file, done, fail)?.catch(fail));
  }

  #osc(type, freq, gain, dest = this.master) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.value = gain;
    o.connect(g).connect(dest);
    o.start();
    return { o, g };
  }

  #ambience() {
    const { ctx } = this;
    // night air
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuf;
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.05;
    wind.connect(lp).connect(this.windGain).connect(this.master);
    wind.start();
    // low bed: two detuned notes that beat slowly against each other
    this.#osc('sine', 55, 0.07);
    this.#osc('sine', 55.4, 0.06);
    // tension layer, silent until someone starts to notice you
    this.tense = ctx.createGain();
    this.tense.gain.value = 0;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 500;
    this.tense.connect(f).connect(this.master);
    this.#osc('sawtooth', 110, 0.12, this.tense);
    this.#osc('sawtooth', 116.5, 0.12, this.tense);
    this.beatAt = 0;
  }

  /** Called every frame with 0..1 threat. Heartbeat quickens with danger. */
  mood(threat, outdoors, alarm = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tense.gain.setTargetAtTime(threat * threat * 0.5, t, 0.25);
    this.windGain.gain.setTargetAtTime(outdoors ? 0.09 : 0.03, t, 0.6);
    if (alarm && t > (this.alarmAt ?? 0)) {
      this.alarmAt = t + 1.96;
      this.tone(311, 0.7, { type: 'triangle', gain: 0.035, to: 294 });
      this.tone(233, 0.7, { type: 'triangle', gain: 0.03, to: 220, delay: 0.5 });
    }
    if (threat > 0.15 && t > this.beatAt) {
      this.beatAt = t + 1.05 - threat * 0.6;
      this.tone(58, 0.12, { type: 'sine', gain: 0.35 * threat + 0.08, to: 40 });
      this.tone(52, 0.1, { type: 'sine', gain: 0.25 * threat + 0.05, to: 38, delay: 0.16 });
    }
  }

  tone(freq, dur, { type = 'triangle', gain = 0.12, to, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  hiss(dur, { freq = 1200, q = 0.8, gain = 0.1, type = 'bandpass', delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur);
  }

  step(floor, quiet) {
    const freq = { court: 900, hall: 1900, service: 1500, corridor: 2100, stage: 500, lab: 2000, workshop: 800, secure: 600, power: 2600, depot: 1500, comms: 450, gate: 1300, quarters: 600, vault: 1000, archive: 1300, filing: 450, restrict: 1500, process: 2700, passage: 1600, core: 2200 }[floor] ?? 1200;
    this.hiss(0.07, { freq: freq * (0.9 + Math.random() * 0.2), gain: quiet ? 0.025 : 0.09 });
    if (!quiet) this.tone(95, 0.06, { type: 'sine', gain: 0.1, to: 60 });
  }

  play(name) {
    const s = {
      click: () => this.tone(620, 0.05, { gain: 0.06 }),
      tile: () => { this.tone(440, 0.05, { gain: 0.07, type: 'square' }); this.hiss(0.03, { freq: 3000, gain: 0.04 }); },
      phone: () => { this.tone(520, 0.08, { gain: 0.07 }); this.tone(780, 0.1, { gain: 0.07, delay: 0.07 }); },
      success: () => [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, { gain: 0.08, delay: i * 0.07 })),
      deny: () => { this.tone(190, 0.16, { type: 'square', gain: 0.07 }); this.tone(150, 0.22, { type: 'square', gain: 0.07, delay: 0.12 }); },
      door: () => { this.hiss(0.6, { freq: 420, gain: 0.16, q: 0.5 }); this.tone(70, 0.5, { type: 'sawtooth', gain: 0.06, to: 48 }); },
      locker: () => { this.hiss(0.12, { freq: 1700, gain: 0.14 }); this.tone(210, 0.12, { type: 'square', gain: 0.05, to: 130 }); },
      notice: () => { this.tone(392, 0.16, { gain: 0.1 }); this.tone(466, 0.3, { gain: 0.1, delay: 0.1 }); },
      alert: () => { [220, 233, 330].forEach((f) => this.tone(f, 0.9, { type: 'sawtooth', gain: 0.08, to: f * 1.06 })); this.hiss(0.3, { freq: 2400, gain: 0.1 }); },
      drone: () => { for (let i = 0; i < 3; i++) this.tone(1180, 0.12, { type: 'square', gain: 0.05, to: 880, delay: i * 0.16 }); this.tone(196, 0.8, { type: 'sawtooth', gain: 0.06, to: 208 }); },
      caught: () => { [110, 116, 82].forEach((f) => this.tone(f, 1.6, { type: 'sawtooth', gain: 0.11, to: f * 0.6 })); this.tone(50, 0.8, { type: 'sine', gain: 0.4, to: 30 }); },
      checkpoint: () => { this.tone(659, 0.4, { gain: 0.06 }); this.tone(988, 0.6, { gain: 0.05, delay: 0.12 }); },
      lift: () => { this.tone(784, 0.7, { type: 'sine', gain: 0.12 }); this.tone(622, 0.9, { type: 'sine', gain: 0.1, delay: 0.22 }); },
      wire: () => { this.hiss(0.05, { freq: 2200, gain: 0.08 }); this.tone(330, 0.07, { type: 'square', gain: 0.05 }); },
      spark: () => { this.hiss(0.18, { freq: 5200, gain: 0.16, q: 0.4 }); this.hiss(0.06, { freq: 3000, gain: 0.14, delay: 0.1 }); },
      power: () => { this.tone(60, 1.1, { type: 'sawtooth', gain: 0.1, to: 120 }); this.tone(120, 1, { type: 'sine', gain: 0.12, to: 240 }); },
      down: () => { [220, 110, 55].forEach((f, i) => this.tone(f, 2.4, { type: 'sine', gain: 0.14, to: f * 0.3, delay: i * 0.12 })); this.hiss(1.6, { freq: 300, gain: 0.08, q: 0.4 }); },
      switch: () => { this.hiss(0.05, { freq: 900, gain: 0.2 }); this.tone(120, 0.07, { type: 'square', gain: 0.1, to: 70 }); },
      static: () => this.hiss(0.05, { freq: 3400, gain: 0.035 }),
      note0: () => this.tone(392, 0.3, { gain: 0.11 }),
      note1: () => this.tone(494, 0.3, { gain: 0.11 }),
      note2: () => this.tone(587, 0.3, { gain: 0.11 }),
      note3: () => this.tone(740, 0.3, { gain: 0.11 }),
      cut: () => { this.hiss(0.12, { freq: 1800, gain: 0.12 }); this.tone(60, 0.14, { type: 'square', gain: 0.05 }); },
      radio: () => this.hiss(0.09, { freq: 2600, q: 3, gain: 0.07 }),
      forge: () => { this.tone(73, 1.4, { type: 'sawtooth', gain: 0.12 }); this.tone(146.8, 1.2, { type: 'square', gain: 0.03 }); },
      lure: () => { for (let i = 0; i < 4; i++) this.tone(1480, 0.5, { type: 'sine', gain: 0.07, to: 1900, delay: i * 0.4 }); },
    }[name];
    s?.();
  }
}

export const audio = new Audio();
