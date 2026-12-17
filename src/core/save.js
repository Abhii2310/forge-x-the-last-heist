const KEY = 'forgex.save.v1';
const SETTINGS = 'forgex.settings.v1';

// Private browsing can make storage throw; the game must still run.
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* progress just won't persist */
  }
};

/**
 * { level, checkpoint, done, endings, ending }. `done` lists finished chapters
 * and `endings` the endings seen; both survive a new game. `ending` is the one
 * being played out in the epilogue, and `record` is what its last screen needs
 * after a reload: { stats, before } (`before` is the checkpoint ahead of the choice). Saves from before Chapter 2 have no `done`:
 * a finished one only says { level: 'ch1', complete: true }.
 */
export const save = {
  load() {
    const s = read(KEY);
    // Finished Chapter 1 before there was a Chapter 2: carry on from there.
    if (s?.complete) return { level: 'ch2', checkpoint: null, done: [s.level] };
    // The same for a Chapter 2 finished before there was a Chapter 3.
    if (s?.level === 'ch2' && !s.checkpoint && s.done?.includes('ch2')) return { ...s, level: 'ch3' };
    return s;
  },
  get done() {
    const s = read(KEY);
    return s?.done ?? (s?.complete ? [s.level] : []);
  },
  get endings() {
    return read(KEY)?.endings ?? [];
  },
  /** Progress inside a chapter, or just the chapter to start next. */
  store({ level, checkpoint = null, ending, record }) {
    write(KEY, { level, checkpoint, ending, record, done: this.done, endings: this.endings });
  },
  finish(level, next) {
    write(KEY, { level: next ?? level, checkpoint: null, done: [...new Set([...this.done, level])], endings: this.endings });
  },
  /** The whole game is done: nothing left to continue, every chapter open. */
  complete(level, ending, first) {
    write(KEY, { level: first, checkpoint: null, done: [...new Set([...this.done, level])], endings: [...new Set([...this.endings, ending])] });
  },
};

export const settings = {
  // The local dev server always starts muted; the slider still works. Built versions are unaffected.
  data: { volume: 0.8, voice: true, voiceVolume: 1, ...(read(SETTINGS) ?? {}), ...(import.meta.env?.DEV ? { volume: 0 } : {}) },
  set(key, value) {
    this.data[key] = value;
    write(SETTINGS, this.data);
  },
};
