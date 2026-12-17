import { settings } from '../core/save.js';
import { audio } from './audio.js';
import { clipId, partsOf } from './speech.js';

const LATE = 2500; // ms: a recording slower than this is dropped, and the words stand alone
const LEAD = 0.1; // seconds after the radio click

/**
 * Dev's voice: one line at a time, recorded. It only ever adds to the text. Without
 * sound, a tap, a connection or a recording, the line is simply read instead of heard.
 */
class Voice {
  files = new Map(); // clip id -> the file, still compressed
  job = null; // the line being fetched or spoken
  held = false;

  get on() {
    const { voice, voiceVolume, volume } = settings.data;
    return voice && voiceVolume > 0 && volume > 0;
  }

  /** Is he still speaking, or just about to? The words stay up until he isn't. */
  get busy() {
    if (!this.job) return false;
    return audio.running || performance.now() < audio.wakingUntil;
  }

  #file(id) {
    if (!this.files.has(id)) {
      const file = fetch(`${import.meta.env?.BASE_URL ?? './'}voice/${id}.m4a`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))));
      file.catch(() => this.files.delete(id)); // try again next time
      this.files.set(id, file);
    }
    return this.files.get(id);
  }

  /** Fetch lines that are about to be needed. */
  prepare(texts) {
    if (!this.on) return;
    for (const text of texts) for (const part of partsOf(text)) this.#file(clipId(part));
  }

  /** Speak a line, cutting off whatever he was saying. */
  async say(text) {
    this.stop();
    if (!this.on || !audio.running) return;
    const job = (this.job = { at: 0 });
    const timer = setTimeout(() => this.job === job && !job.buffer && this.stop(), LATE);
    try {
      const parts = partsOf(text);
      const clips = await Promise.all(parts.map(async (p) => audio.decode((await this.#file(clipId(p))).slice(0)))); // decoding empties its buffer
      if (this.job !== job) return; // something else was said, or he was stopped
      job.buffer = clips.length > 1 ? this.#join(clips, parts) : clips[0];
      if (!this.held) this.#start(job);
    } catch {
      if (this.job === job) this.job = null;
    } finally {
      clearTimeout(timer);
    }
  }

  /** Directions come in pieces; put them together with the pauses a speaker would leave. */
  #join(clips, parts) {
    const rate = clips[0].sampleRate;
    const gaps = parts.map((p, i) => (i === parts.length - 1 ? 0 : Math.round(rate * (p.endsWith('.') ? 0.18 : 0.02))));
    const all = audio.ctx.createBuffer(1, clips.reduce((n, c, i) => n + c.length + gaps[i], 0), rate);
    const out = all.getChannelData(0);
    let at = 0;
    clips.forEach((c, i) => {
      out.set(c.getChannelData(0), at);
      at += c.length + gaps[i];
    });
    return all;
  }

  #start(job) {
    const { ctx } = audio;
    if (!this.gain) {
      this.gain = ctx.createGain();
      this.gain.gain.value = settings.data.voiceVolume;
      this.gain.connect(audio.master);
    }
    const source = ctx.createBufferSource();
    const fade = ctx.createGain();
    source.buffer = job.buffer;
    source.connect(fade).connect(this.gain);
    source.onended = () => {
      if (this.job === job && job.source === source) this.job = null;
    };
    job.source = source;
    job.fade = fade;
    job.began = ctx.currentTime + LEAD - job.at;
    source.start(ctx.currentTime + LEAD, job.at);
  }

  #cut({ source, fade }) {
    if (!source) return;
    const t = audio.ctx.currentTime;
    fade.gain.setValueAtTime(1, t);
    fade.gain.linearRampToValueAtTime(0, t + 0.03); // no click
    source.stop(t + 0.04);
  }

  stop() {
    const { job } = this;
    this.job = null;
    if (job) this.#cut(job);
  }

  /** Menus, notes and the map stop him mid-line; he carries on from there afterwards. */
  hold(on) {
    if (on === this.held) return;
    this.held = on;
    const { job } = this;
    if (!job?.buffer) return;
    if (on) {
      job.at = Math.max(0, Math.min(job.buffer.duration, audio.ctx.currentTime - job.began) - 0.15);
      this.#cut(job);
      job.source = null;
    } else this.#start(job);
  }

  mute(off) {
    settings.set('voice', !off);
    if (off) this.stop();
  }

  setVolume(v) {
    settings.set('voiceVolume', v);
    if (!v) this.stop();
    else if (this.gain) this.gain.gain.setTargetAtTime(v, audio.ctx.currentTime, 0.05);
  }
}

export const voice = new Voice();
