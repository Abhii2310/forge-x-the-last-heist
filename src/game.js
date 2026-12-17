import Phaser from 'phaser';
import { TILE } from './config.js';
import { Input } from './core/input.js';
import { save, settings } from './core/save.js';
import { audio } from './audio/audio.js';
import { voice } from './audio/voice.js';
import { buildLevel } from './sim/level.js';
import { World } from './sim/world.js';
import { directions, findWay, LostDetector } from './sim/guide.js';
import { GameScene } from './scenes/GameScene.js';
import { Hud } from './ui/hud.js';
import { Phone } from './ui/phone.js';
import { Minimap } from './ui/minimap.js';
import { setupTouch } from './ui/touch.js';
import { CHAPTERS, chapterAfter, chapterById, EPILOGUE } from './levels/index.js';
import { ENDINGS } from './levels/epilogue.js';

const $ = (s) => document.querySelector(s);
const show = (sel, on = true) => ($(sel).hidden = !on);
const STEP = 1 / 60;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Connects simulation, scene and interface, and owns the overall game flow. */
class Game {
  mode = 'title'; // title | play | paused | cutscene | choice | ended
  attempts = {};
  heard = new Set(); // conversations that follow a note play once
  timers = [];
  sharpest = 2; // most canvas pixels per screen pixel
  losses = 0; // times the phone has taken the picture away
  helped = new Map(); // objective -> hints Dev has given
  advised = new Map(); // cause of being caught -> times Dev has explained it
  stuck = 0; // seconds on the current objective
  guide = { way: null, help: 0 }; // the way to the objective, and how plainly to show it
  lost = new LostDetector();
  asked = 0; // seconds left of the trail the player asked for
  asks = 0; // how often in a row, so that each answer is plainer than the last
  quiet = 0; // seconds since Dev last offered anything unasked

  constructor() {
    this.def = chapterById(save.load()?.level);
    this.input = new Input();
    this.hud = new Hud();
    this.phone = new Phone(this.input);
    this.fullMap = new Minimap($('#map canvas'), { follow: false });
    this.world = new World(buildLevel(this.def));
    setupTouch(this.input);
    this.#bindWorld();
    this.#bindInput();
    this.#bindMenus();
    this.#startPhaser();
  }

  // ---------- rendering surface ----------

  #startPhaser() {
    const size = () => {
      const { innerWidth: w, innerHeight: h } = window;
      // Full sharpness up to 2x, capped at about 1440 lines to keep phones cool.
      const ratio = Math.min(window.devicePixelRatio || 1, this.sharpest, Math.max(1, 1440 / h));
      return { w: Math.round(w * ratio), h: Math.round(h * ratio), ratio };
    };
    this.surfaceSize = size;
    this.quality = matchMedia('(pointer: coarse)').matches ? 'low' : 'high';
    this.#openStage(Phaser.AUTO).then(() => {
      this.toTitle();
      this.#curtain(false);
      this.#openFromLink();
    });
    const resize = () => {
      const n = size();
      this.phaser.scale.setZoom(1 / n.ratio);
      this.phaser.scale.resize(n.w, n.h);
      if (!$('#map').hidden) this.fullMap.draw(this.world, 1, this.guide.way);
    };
    window.addEventListener('resize', resize);
    // iOS reports the old size for a moment after turning the phone.
    window.addEventListener('orientationchange', () => setTimeout(resize, 350));
  }

  /** Create the canvas and the scene that draws this.world on it. */
  async #openStage(type) {
    const s = this.surfaceSize();
    this.phaser = new Phaser.Game({
      type,
      parent: 'game',
      backgroundColor: '#080a16',
      width: s.w,
      height: s.h,
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / s.ratio },
      render: { antialias: true, powerPreference: 'high-performance' },
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false },
      banner: false,
      // Unused, and their buffers would take about 50 MB of graphics memory on a phone.
      disablePreFX: true,
      disablePostFX: true,
      scene: [],
    });
    this.scene = new GameScene();
    this.phaser.scene.add('game', this.scene, true, {
      world: this.world,
      tick: (dt) => this.tick(dt),
      guide: () => this.guide,
      quality: this.quality,
    });
    while (!this.scene.view) await wait(50);
    const { canvas, renderer } = this.phaser;
    // Phaser picks its blend modes before its own test for them has finished, and unblended light hides everything.
    if (renderer.type === Phaser.CANVAS) renderer.blendModes[Phaser.BlendModes.MULTIPLY] = 'multiply';
    canvas.addEventListener('webglcontextlost', () => this.#blinded());
    canvas.addEventListener('webglcontextrestored', () => this.#rebuild()); // Phaser's own restore leaves the art black
    if (renderer.contextLost) this.#blinded();
  }

  // ---------- losing the picture ----------

  /**
   * Phones take the graphics chip away when memory runs short, and the browser then shows a
   * white canvas. Stop the night where it is, and don't let anyone play blind.
   */
  #blinded() {
    if (this.blind) return;
    this.blind = true;
    voice.hold(true);
    this.input.reset();
    show('#game', false);
    this.#curtain(true, 'Getting the picture back…');
    clearTimeout(this.blindTimer);
    this.blindTimer = setTimeout(() => this.#rebuild(), 2500); // in case the browser never gives it back
  }

  /** Draw the same world on a new canvas, without WebGL if the browser now refuses it. */
  async #rebuild() {
    if (this.rebuilding) return;
    this.rebuilding = true;
    clearTimeout(this.blindTimer);
    while (document.hidden || this.mode === 'loading') await wait(200);
    const { shot, stage, focusX, focusY } = this.scene;
    this.scene.retire();
    this.phaser.destroy(true);
    await wait(120);
    this.losses += 1;
    this.sharpest = 1.5;
    this.quality = 'low';
    await this.#openStage(this.losses < 4 && document.createElement('canvas').getContext('webgl') ? Phaser.WEBGL : Phaser.CANVAS);
    this.scene.setStage(stage);
    this.scene.setShot(shot, { cut: true });
    Object.assign(this.scene, { focusX, focusY });
    this.rebuilding = false;
    if (this.phaser.renderer.contextLost) return this.#rebuild();
    this.blind = false;
    this.hud.map.key = this.fullMap.key = null; // the maps' drawings were wiped too
    show('#game');
    this.#curtain(false);
  }

  // ---------- chapters ----------

  #curtain(on, text) {
    if (text) $('#loading p').textContent = text;
    clearTimeout(this.curtainTimer);
    $('#loading').classList.toggle('gone', !on);
    if (on) show('#loading');
    else this.curtainTimer = setTimeout(() => show('#loading', false), 1000);
  }

  /** Swap the building: a fresh world, and the scene drawn again for it. */
  async #load(def) {
    if (this.def === def) return;
    this.mode = 'loading';
    this.#curtain(true, def.loading);
    await new Promise((r) => setTimeout(r, 120)); // let the curtain paint first
    this.def = def;
    this.world = new World(buildLevel(def));
    this.hud.map.marker = this.fullMap.marker = null;
    this.#bindWorld();
    const ready = new Promise((r) => this.scene.events.once('ready', r));
    this.scene.scene.restart({ world: this.world, tick: (dt) => this.tick(dt), guide: () => this.guide, quality: this.quality });
    await ready;
    this.#curtain(false);
  }

  /** `intro` is a cutscene to show before the chapter begins; the world waits for it. */
  async playChapter(def, checkpoint = null, intro = null) {
    if (this.mode === 'loading') return;
    this.#reset();
    await this.#load(def);
    this.play(checkpoint);
    if (intro) {
      this.world.frozen = true;
      this.#startCutscene(intro);
    }
  }

  /** Open a chapter directly with ?chapter=2, for testing. Starts it over, so a checkpoint saved elsewhere is replaced. */
  #openFromLink() {
    const n = Number(new URLSearchParams(location.search).get('chapter'));
    // A link never skips ahead of what has been finished, except on the dev server.
    if (CHAPTERS[n - 1] && (import.meta.env.DEV || this.#unlocked(n - 1))) this.playChapter(CHAPTERS[n - 1]);
  }

  #unlocked(i) {
    return i === 0 || save.done.includes(CHAPTERS[i - 1].id);
  }

  #chapterList() {
    $('#chapters nav').innerHTML = CHAPTERS.map((c, i) => {
      const open = this.#unlocked(i);
      return `<button data-n="${i}" ${open ? '' : 'disabled'}><small>${c.chapter}</small>${c.title}${open ? '' : '<em>Finish the chapter before it</em>'}</button>`;
    }).join('');
    show('#chapters');
  }

  // ---------- frame ----------

  tick(dt) {
    if (this.blind) return;
    const playing = this.mode === 'play';
    voice.hold(!playing && this.mode !== 'cutscene');
    if (playing) {
      // Fixed steps keep stealth identical at 30, 60 or 120 fps.
      this.carry = Math.min((this.carry ?? 0) + dt, 0.1);
      const { move } = this.input;
      while (this.carry >= STEP) {
        this.carry -= STEP;
        this.world.update(STEP, move);
      }
      this.phone.update(dt);
      this.#navigate(dt);
      this.#offerHelp(dt);
    }
    if (playing || this.mode === 'cutscene') this.hud.update(dt, this.world, this.guide);
    if (this.mode === 'cutscene') this.#runCutscene(dt);
    const { world } = this;
    const outdoors = world.floorAt(world.player.x, world.player.y) === 'court';
    audio.mood(playing ? world.threat : 0, outdoors, playing && world.has('lockdown'));
  }

  // ---------- world events ----------

  #bindWorld() {
    const w = this.world;
    w.on('zone', (z) => {
      if (z.say) this.hud.say(z.say);
    });
    w.on('objective', (text, done) => {
      this.stuck = 0;
      this.hud.objective(text, done);
      voice.prepare(this.#hints());
    });
    w.on('item', () => audio.play('success'));
    w.on('denied', ({ say }) => {
      audio.play('deny');
      this.hud.silence();
      this.hud.say(say);
    });
    w.on('timer', () => audio.play('lift'));
    w.on('lights', () => audio.play('switch'));
    w.on('met', ({ say }) => say && this.hud.say(say));
    w.on('beam-alarm', () => {
      audio.play('alert');
      this.hud.say([['dev', 'You touched the curtain. Someone’s coming to look. Hide.']]);
    });
    w.on('shut', () => audio.play('door'));
    w.on('drone-alarm', () => {
      audio.play('drone');
      this.hud.say([['dev', 'The drone’s calling it in. Get out of its light.']]);
    });
    w.on('hide-checked', () => audio.play('locker'));
    w.on('power', () => audio.play('power'));
    w.on('cutscene', (id) => this.#startCutscene(id));
    w.on('checkpoint', (cp) => {
      save.store({ level: this.def.id, checkpoint: cp, ...(this.def.id === EPILOGUE.id && { ending: this.ending, record: this.#record }) });
      this.hud.saved();
    });
    w.on('step', (s) => audio.step(s.floor, s.crouching));
    w.on('door', () => audio.play('door'));
    w.on('hide', () => audio.play('locker'));
    w.on('unhide', () => audio.play('locker'));
    w.on('lure', () => audio.play('lure'));
    w.on('hack-start', (it) => {
      this.phone.open(it, {
        attempt: this.attempts[it.id] ?? 0,
        onDone: (ok) => w.finishHack(ok),
        onTraced: () => w.traced(),
        has: (flag) => w.has(flag),
      });
    });
    w.on('hack-end', ({ it, success }) => {
      this.attempts[it.id] = (this.attempts[it.id] ?? 0) + 1;
      // A line's third entry is a flag that makes it out of date.
      if (success && it.done) this.hud.say(it.done.filter(([, , stale]) => !stale || !w.has(stale)));
    });
    w.on('traced', () => this.hud.say([['dev', 'It traced you. Someone is coming. Hide.']]));
    w.on('guard-state', ({ from, to }) => {
      if (to === 'suspicious' || (to === 'investigate' && from === 'patrol')) audio.play('notice');
      if (to === 'chase') {
        audio.play('alert');
        this.scene.shake(0.35);
      }
    });
    w.on('camera-alarm', () => {
      audio.play('alert');
      this.hud.say([['dev', 'The camera flagged you. He’s on his way over.']]);
    });
    w.on('camera-online', () => this.hud.say([['dev', 'Camera’s live again.']]));
    w.on('caught', ({ guard }) => this.#caught(guard));
    w.on('use', (it) => {
      if (it.type === 'read') return this.#read(it);
      audio.play('success');
      if (it.after) this.hud.say(it.after);
    });
  }

  /** What Dev can tell you about the current objective. */
  #hints() {
    const { world } = this;
    // A line can depend on what has happened: [flag, line], or ['!flag', line].
    return (this.def.help[world.objective] ?? [])
      .filter((l) => !Array.isArray(l) || (l[0][0] === '!' ? !world.has(l[0].slice(1)) : world.has(l[0])))
      .map((l) => (Array.isArray(l) ? l[1] : l));
  }

  /** Dev's next hint for the current objective. The last one repeats. */
  help() {
    const lines = this.#hints();
    if (!lines.length || this.mode !== 'play' || this.world.frozen) return;
    this.lost.cool = Math.max(this.lost.cool, 22); // one piece of help at a time
    const n = this.helped.get(this.world.objective) ?? 0;
    this.helped.set(this.world.objective, n + 1);
    this.hud.silence();
    this.hud.say([['dev', lines[Math.min(n, lines.length - 1)]]]);
  }

  // ---------- finding the way ----------

  #lookForWay() {
    this.wayWait = 0.2;
    this.wayKey = `${this.world.objective}/${this.world.mapVersion}`;
    this.guide.way = findWay(this.world);
    const next = this.guide.way && directions(this.world, this.guide.way, 'nudge');
    if (next && next !== this.nextWay) voice.prepare([next]); // so that asking is answered at once
    this.nextWay = next;
  }

  #navigate(dt) {
    const { world } = this;
    this.wayWait -= dt;
    this.asked -= dt;
    this.quiet += dt;
    if (this.wayWait <= 0 || this.wayKey !== `${world.objective}/${world.mapVersion}`) this.#lookForWay();
    const { way } = this.guide;
    const p = world.player;
    const busy = world.frozen || p.hacking || p.hidden || this.hud.talking || world.threat >= 0.2 || !this.phone.root.hidden;
    const cue = this.lost.update(dt, way, { busy: Boolean(busy), objective: world.objective });
    this.guide.help = this.asked > 0 ? 2 : world.threat >= 0.5 ? 0 : this.lost.level;
    if (cue) {
      this.quiet = 0;
      this.hud.say([['dev', directions(world, way, cue)]]);
    }
  }

  /** The player asks which way. This never touches the puzzle hints. */
  where() {
    if (this.mode !== 'play' || this.world.frozen || this.world.player.hacking) return;
    this.#lookForWay();
    const { way } = this.guide;
    if (!way) return;
    this.hud.silence();
    this.hud.say([['dev', directions(this.world, way, ['nudge', 'clear', 'dots'][this.asked > 0 ? (this.asks = (this.asks + 1) % 3) : (this.asks = 0)])]]);
    this.asked = 12;
  }

  /** After a while on one objective Dev speaks up unasked, but never over a chase or a puzzle. */
  #offerHelp(dt) {
    const { world } = this;
    if (world.frozen || !this.phone.root.hidden) return;
    this.stuck += dt;
    const given = this.helped.get(world.objective) ?? 0;
    const due = given === 0 ? 50 : given === 1 ? 110 : Infinity;
    if (this.stuck > due && this.quiet > 22 && !this.hud.talking && world.threat < 0.2) this.help();
  }

  #after(seconds, fn) {
    this.timers.push(setTimeout(fn, seconds * 1000));
  }

  #clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  #caught(guard) {
    this.phone.dismiss();
    this.hud.silence();
    audio.play('caught');
    this.scene.shake(0.5);
    this.scene.setShot({ x: this.world.player.x, y: this.world.player.y - 18, zoom: 1.5, ease: 4 });
    this.#after(0.45, () => {
      $('#caught p').textContent = guard.def.caught ?? `${guard.def.name} walks you out. Back to the last checkpoint.`;
      show('#caught');
    });
    this.#after(2.1, () => this.#respawn());
  }

  #respawn() {
    this.#clearTimers();
    this.input.reset();
    this.phone.dismiss();
    this.hud.silence();
    this.scene.setShot(null);
    const why = this.world.alertedBy ?? 'guard';
    const wasCaught = this.world.frozen;
    this.world.restore(undefined, { restart: true });
    this.#restoreObjective();
    this.lost.reset();
    this.#lookForWay();
    show('#caught', false);
    // Dev explains what gave you away, once per cause and then a second way round it.
    const advice = wasCaught && this.def.advice?.[why];
    if (advice) {
      const n = this.advised.get(why) ?? 0;
      this.advised.set(why, n + 1);
      if (advice[n]) this.hud.say([['dev', advice[n]]]);
    }
  }

  #restoreObjective() {
    const { world } = this;
    // Saves from the first build have no stored objective; work it out instead.
    const last = this.def.zones.filter((z) => z.objective && world.has(`zone:${z.id}`)).at(-1);
    this.hud.objective(world.objective || last?.objective || '');
  }

  #read(it) {
    $('#card h2').textContent = it.title;
    $('#card p').textContent = it.text;
    this.reading = this.heard.has(it.id) ? null : it;
    audio.play('click');
    this.#sheet('#card');
  }

  // ---------- cutscenes ----------

  #startCutscene(id) {
    this.phone.dismiss();
    this.hud.silence();
    this.input.reset();
    this.mode = 'cutscene';
    this.scenePlay = { def: this.def.cutscenes[id], i: -1, t: 0 };
    voice.prepare(this.scenePlay.def.shots.flatMap((s) => s.say ?? []).filter(([who]) => who === 'dev').map(([, text]) => text));
    $('#btn-skip').textContent = this.scenePlay.def.skip ?? 'Skip';
    document.body.dataset.cinema = '1';
    show('#touch', false);
    show('#cinema');
    const at = this.scenePlay.def.place; // where the Builder stands for it
    if (at) Object.assign(this.world.player, { x: at[0] * TILE, y: at[1] * TILE, angle: -Math.PI / 2, crouching: false });
    if (this.scenePlay.def.closeDoor) {
      this.scene.closeDoor(this.scenePlay.def.closeDoor);
      audio.play('door');
    }
    this.#nextShot();
  }

  #nextShot() {
    const play = this.scenePlay;
    const before = play.def.shots[play.i];
    const shot = play.def.shots[++play.i];
    if (!shot) return this.#endCutscene();
    play.t = 0;
    const footage = Boolean(shot.cctv);
    this.scene.setShot(
      { x: shot.x * 32, y: shot.y * 32, zoom: shot.zoom, ease: shot.ease ?? 2.2, pulse: shot.pulse },
      { cut: footage || Boolean(before?.cctv) || Boolean(shot.fade) }
    );
    this.scene.setStage({ hero: !footage, cast: shot.cast, alarm: shot.alarm });
    document.body.dataset.cctv = footage ? '1' : '0';
    $('#cctv-label').textContent = shot.cctv ?? '';
    $('#cctv-time').textContent = shot.time ?? '';
    this.#caption(shot);
    if (footage) audio.play('cut');
    if (shot.alarm) audio.play('alert');
    if (shot.open) this.world.openDoor(shot.open);
    if (shot.set) {
      for (const f of shot.set) this.world.flags.add(f);
      this.world.emit('flag', shot.set[0]);
    }
    if (shot.sound) audio.play(shot.sound);
    play.waiting = shot.say;
  }

  /** Narration over the picture. New elements each time, so their animations start again. */
  #caption({ card = [], fade }) {
    const el = $('#cinema-card');
    el.replaceChildren(...card.map((text) => Object.assign(document.createElement('span'), { textContent: text })));
    el.dataset.on = card.length ? '1' : '0';
    if (fade) el.append(Object.assign(document.createElement('i'), { className: 'veil' }));
  }

  #runCutscene(dt) {
    const play = this.scenePlay;
    play.t += dt;
    // A beat to take the picture in before anyone speaks.
    if (play.waiting && play.t > 0.8) {
      this.hud.say(play.waiting);
      play.waiting = null;
    }
    const shot = play.def.shots[play.i];
    if (!play.waiting && !this.hud.talking && play.t > (shot.stay ?? 1.6)) this.#nextShot();
  }

  #endCutscene() {
    const { def } = this.scenePlay;
    this.scenePlay = null;
    this.hud.silence();
    document.body.dataset.cinema = document.body.dataset.cctv = '0';
    show('#cinema', false);
    if (def.ending) return this.#finish();
    if (def.choice) return this.#choose();
    if (def.verdict) return this.#epilogue(def.verdict);
    if (def.credits) return this.#complete();
    this.scene.setStage(null);
    this.scene.setShot(null);
    this.mode = 'play';
    show('#touch');
    if (def.lockdown) {
      const { spawn, ...rest } = def.lockdown;
      Object.assign(this.world.player, { x: spawn[0] * 32, y: spawn[1] * 32 });
      this.world.beginLockdown({ ...rest, spawn });
    } else this.world.resume(def.then);
    if (def.then?.say) this.hud.say(def.then.say);
    this.scene.snapCamera();
  }

  #finish() {
    this.mode = 'ended';
    const next = chapterAfter(this.def.id);
    save.finish(this.def.id, next?.id);
    show('#btn-next', Boolean(next));
    if (next) $('#btn-next').textContent = `Start ${next.chapter}`;
    const { secrets } = this.def;
    show('#s-secrets-row', Boolean(secrets));
    if (secrets) $('#s-secrets').textContent = `${secrets.filter((f) => this.world.has(f)).length} of ${secrets.length}`;
    const { time, spotted, restarts } = this.world.stats;
    $('#ending h2').textContent = this.def.ending.title;
    $('.end-text').textContent = this.def.ending.text;
    $('.end-next').textContent = this.def.ending.next;
    $('#s-time').textContent = this.#clock(time);
    $('#s-spotted').textContent = spotted;
    $('#s-restarts').textContent = restarts;
    show('#hud', false);
    show('#ending');
  }

  // ---------- the end of the game ----------

  /** The last decision. Nothing is timed, and nothing can catch you here. */
  #choose() {
    this.mode = 'choice';
    this.input.reset();
    show('#hud', false);
    show('#choice');
    $('#choice button').focus({ preventScroll: true });
  }

  #decide(id) {
    if (this.mode !== 'choice') return;
    show('#choice', false);
    show('#hud');
    this.beforeChoice = this.world.checkpoint; // so the other ending is one button away
    this.#startCutscene(id);
  }

  async #epilogue(ending) {
    save.finish(this.def.id, EPILOGUE.id);
    this.finalStats = { ...this.world.stats, secrets: this.def.secrets.filter((f) => this.world.has(f)).length, of: this.def.secrets.length };
    save.store({ level: EPILOGUE.id, ending, record: this.#record });
    await this.#playEpilogue(ending);
  }

  /** Kept in the save, so the last screen is complete even after a reload. */
  get #record() {
    return { stats: this.finalStats, before: this.beforeChoice };
  }

  async #playEpilogue(ending, checkpoint = null) {
    this.#reset();
    await this.#load(EPILOGUE);
    this.ending = ending;
    this.play(checkpoint);
    this.ending = ending;
    save.store({ level: EPILOGUE.id, checkpoint, ending, record: this.#record });
    this.world.flags.add(`end:${ending}`);
    if (!checkpoint) {
      this.world.frozen = true;
      this.#startCutscene(`morning:${ending}`);
    }
  }

  #complete() {
    const { ending } = this;
    const { title, text } = ENDINGS[ending];
    save.complete('ch3', ending, CHAPTERS[0].id);
    this.mode = 'ended';
    $('#f-ending').textContent = title;
    $('#f-text').textContent = text;
    const s = this.finalStats;
    show('#f-stats', Boolean(s));
    if (s) {
      $('#f-time').textContent = this.#clock(s.time);
      $('#f-spotted').textContent = s.spotted;
      $('#f-secrets').textContent = `${s.secrets} of ${s.of}`;
    }
    show('#f-other', Boolean(this.beforeChoice));
    show('#hud', false);
    show('#touch', false);
    show('#finale');
    $('#finale .roll').scrollTop = 0;
  }

  #clock = (time) => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;

  // ---------- input ----------

  #bindInput() {
    this.input.on('interact', () => {
      if (this.mode === 'play') this.world.interact();
      else if (this.mode === 'cutscene') this.hud.advance();
    });
    $('#cinema').addEventListener('click', () => this.hud.advance());
    this.input.on('crouch', () => this.mode === 'play' && this.world.toggleCrouch());
    this.input.on('help', () => this.help());
    this.input.on('where', () => this.where());
    this.input.on('map', () => {
      if (!$('#map').hidden) this.#closeTop();
      else if (this.mode === 'play' && !this.world.frozen) this.openMap();
    });
    this.input.on('pause', () => {
      if (this.mode === 'play' && !this.world.frozen) this.pause();
      else if (this.mode === 'paused') this.#closeTop();
      else if (this.mode === 'cutscene') this.#endCutscene();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.mode === 'play' && !this.world.frozen) this.pause();
      audio.suspend(document.hidden);
    });
  }

  // ---------- menus ----------

  #bindMenus() {
    const click = (sel, fn) =>
      $(sel).addEventListener('click', () => {
        audio.unlock();
        audio.play('click');
        fn();
      });
    click('#btn-new', () => this.playChapter(CHAPTERS[0], null, 'intro'));
    click('#f-again', () => this.playChapter(CHAPTERS[0]));
    click('#f-menu', () => this.toTitle());
    click('#f-other', () => this.playChapter(chapterById('ch3'), this.beforeChoice));
    for (const b of document.querySelectorAll('#choice button')) b.addEventListener('click', () => (audio.play('power'), this.#decide(b.dataset.end)));
    click('#btn-continue', () => {
      const s = save.load();
      if (s?.level === EPILOGUE.id) {
        this.finalStats = s.record?.stats;
        this.beforeChoice = s.record?.before;
        return this.#playEpilogue(s.ending ?? 'shutdown', s.checkpoint);
      }
      this.playChapter(chapterById(s?.level), s?.checkpoint);
    });
    click('#btn-chapters', () => this.#chapterList());
    click('#chapters [data-close]', () => show('#chapters', false));
    $('#chapters nav').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      audio.unlock();
      audio.play('click');
      this.playChapter(CHAPTERS[b.dataset.n]);
    });
    click('#btn-next', () => this.playChapter(chapterAfter(this.def.id) ?? this.def));
    click('#btn-skip', () => this.mode === 'cutscene' && this.#endCutscene());
    click('#btn-how', () => show('#how'));
    click('#btn-help', () => show('#how'));
    click('#btn-pause', () => this.mode === 'play' && !this.world.frozen && this.pause());
    click('#btn-hint', () => this.help());
    click('#way', () => this.where());
    click('#minimap', () => this.mode === 'play' && !this.world.frozen && this.openMap());
    click('#map [data-close]', () => this.#closeTop());
    click('#btn-resume', () => this.resume());
    click('#btn-retry', () => {
      this.resume();
      this.#respawn();
    });
    click('#btn-quit', () => this.toTitle());
    click('#btn-again', () => this.play(null));
    click('#btn-title', () => this.toTitle());
    click('#how [data-close]', () => show('#how', false));
    click('#card [data-close]', () => this.#closeTop());
    for (const sel of ['#volume', '#volume2']) {
      const el = $(sel);
      el.value = settings.data.volume;
      el.addEventListener('input', () => {
        audio.unlock();
        audio.setVolume(Number(el.value));
        $('#volume').value = $('#volume2').value = el.value;
      });
    }
    this.#bindVoice();
    // Browsers keep sound off until the first tap or key, whatever it lands on.
    for (const e of ['click', 'keydown']) window.addEventListener(e, () => audio.unlock(), true);
  }

  /** Dev's voice has its own switch and slider, on the title and in the pause menu. */
  #bindVoice() {
    const all = [...document.querySelectorAll('.voice')].map((el) => [el.querySelector('input'), el.querySelector('button')]);
    const draw = () => {
      const { voice: on, voiceVolume } = settings.data;
      for (const [slider, button] of all) {
        slider.value = on ? voiceVolume : 0;
        button.textContent = on && voiceVolume ? 'Mute' : 'Unmute';
        button.setAttribute('aria-label', `${button.textContent} Dev’s voice`);
      }
    };
    for (const [slider, button] of all) {
      slider.addEventListener('input', () => {
        voice.mute(Number(slider.value) === 0);
        if (Number(slider.value)) voice.setVolume(Number(slider.value));
        draw();
      });
      button.addEventListener('click', () => {
        audio.play('click');
        voice.mute(settings.data.voice);
        draw();
      });
    }
    draw();
  }

  #sheet(sel) {
    this.mode = 'paused';
    this.input.reset();
    show(sel);
    $(`${sel} button`).focus({ preventScroll: true });
  }

  #closeTop() {
    if (!$('#how').hidden) return show('#how', false);
    this.resume();
    const it = this.reading;
    this.reading = null;
    if (it?.after) {
      this.heard.add(it.id);
      this.hud.say(it.after);
    }
  }

  openMap() {
    this.#sheet('#map');
    this.hud.learnedMap();
    $('#map-goal').textContent = this.world.objective;
    this.fullMap.draw(this.world, 1, this.guide.way);
  }

  pause() {
    this.phone.close(false);
    this.#sheet('#pause');
  }

  resume() {
    show('#pause', false);
    show('#map', false);
    show('#card', false);
    show('#how', false);
    document.activeElement?.blur();
    this.mode = 'play';
  }

  toTitle() {
    this.#reset();
    this.mode = 'title';
    this.world.restore(this.#fresh());
    show('#title');
    const saved = save.load();
    this.ending = undefined;
    show('#btn-continue', Boolean(saved && (saved.checkpoint || chapterById(saved.level) !== CHAPTERS[0])));
    show('#btn-chapters', save.done.length > 0);
    const { from, to } = this.def.titleShot;
    this.scene.setShot({ x: to[0] * 32, y: to[1] * 32, zoom: 1, ease: 0.6 });
    this.scene.focusX = from[0] * 32;
    this.scene.focusY = from[1] * 32;
  }

  #fresh() {
    const { x, y } = this.world.level.start;
    return { id: 'start', x, y, flags: [...(this.def.flags ?? [])], stats: { time: 0, spotted: 0, restarts: 0 } };
  }

  #reset() {
    this.#clearTimers();
    this.phone.dismiss();
    this.hud.silence();
    this.input.reset();
    this.attempts = {};
    this.heard.clear();
    this.phone.failures.clear();
    this.phone.hints.clear();
    this.helped.clear();
    this.advised.clear();
    this.stuck = this.asked = 0;
    this.quiet = 0;
    this.lost.reset();
    this.guide.way = null;
    this.hud.forget();
    this.reading = this.scenePlay = null;
    this.scene.setStage(null);
    document.body.dataset.cinema = document.body.dataset.cctv = document.body.dataset.hidden = document.body.dataset.chase = '0';
    for (const s of ['#title', '#chapters', '#hud', '#touch', '#pause', '#map', '#card', '#how', '#caught', '#ending', '#choice', '#finale', '#cinema']) show(s, false);
  }

  play(checkpoint) {
    this.#reset();
    // Starting a chapter over drops its checkpoint, never the list of finished chapters.
    if (!checkpoint) save.store({ level: this.def.id });
    this.world.restore(checkpoint ?? this.#fresh());
    this.scene.setShot(null);
    this.scene.snapCamera();
    this.hud.objective('');
    this.#restoreObjective();
    this.#lookForWay();
    this.hud.turn = this.guide.way?.angle ?? 0;
    show('#hud');
    show('#touch');
    document.activeElement?.blur();
    this.mode = 'play';
  }
}

export function start() {
  const game = new Game();
  if (import.meta.env.DEV) {
    window.forge = game; // console access while developing
    import('./dev.js').then((m) => m.attachDev(game));
  }
}
