// Development helpers, only loaded by the dev server.
export function attachDev(game) {
  let now = performance.now();
  game.dev = {
    /** Advance frames by hand, e.g. when the tab is in the background. */
    run(seconds) {
      if (game.mode === 'paused') game.resume();
      game.phaser.loop.sleep();
      for (let i = 0; i < seconds * 60; i++) game.phaser.step((now += 1000 / 60), 1000 / 60);
    },
    /** Walk somewhere with real key events. Resolves true on arrival. */
    walk(goal) {
      const w = game.world;
      const it = typeof goal === 'string' ? w.level.interactables.find((i) => i.id === goal) : { x: goal[0] * 32, y: goal[1] * 32 };
      const send = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
      const release = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach((k) => send(k, 'keyup'));
      const there = () => (it.id ? w.focus?.id === it.id : Math.hypot(it.x - w.player.x, it.y - w.player.y) < 10);
      let path = w.nav.path(w.player.x, w.player.y, it.x, it.y) ?? [];
      let [lx, ly] = [0, 0];
      for (let i = 0; i < 4000 && !there() && game.mode === 'play' && !w.frozen; i++) {
        if (i % 40 === 39) {
          // Eight-way keys can catch on a corner the route cuts close; plan again.
          if (Math.hypot(w.player.x - lx, w.player.y - ly) < 8) path = w.nav.path(w.player.x, w.player.y, it.x, it.y) ?? [];
          [lx, ly] = [w.player.x, w.player.y];
        }
        const t = path[0] ?? it;
        const dx = t.x - w.player.x;
        const dy = t.y - w.player.y;
        if (Math.hypot(dx, dy) < 6 && path.length) {
          path.shift();
          continue;
        }
        release();
        if (Math.abs(dx) > 2) send(dx > 0 ? 'KeyD' : 'KeyA', 'keydown');
        if (Math.abs(dy) > 2) send(dy > 0 ? 'KeyS' : 'KeyW', 'keydown');
        this.run(1 / 60);
      }
      release();
      return there();
    },
    key: (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })),
    /** Walk to a device, open the phone and solve it by tapping tiles. */
    async hack(id) {
      const ok = this.walk(id);
      this.key('KeyE');
      if (game.phone.view) return (await this.solve()) && ok;
      const p = game.phone.puzzle;
      for (let i = 0; p && i < p.base.length && !p.solved; i++) {
        while (p.turns[i] % 4 && !p.solved) {
          game.phone.cells[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          this.run(0.15);
        }
      }
      await new Promise((r) => setTimeout(r, 800));
      return ok && game.phone.root.hidden;
    },
    /** Solve the open puzzle with the pointer events a person would cause. */
    async solve() {
      const { view, kind, board } = game.phone;
      const q = view.puzzle;
      const hit = (el, type = 'pointerdown') => {
        const b = el.getBoundingClientRect();
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }));
      };
      const el = (sel) => board.querySelector(sel);
      if (kind === 'circuit') {
        const chain = ['supply', 'fuse', 'transformer', 'filter', 'rectifier', 'reader'];
        for (let i = 1; i < chain.length; i++) {
          hit(el(`[data-id="${chain[i - 1]}"]`));
          hit(el(`[data-id="${chain[i]}"]`), 'pointermove');
          hit(el(`[data-id="${chain[i]}"]`), 'pointerup');
          this.run(0.1);
        }
      }
      if (kind === 'pattern') {
        while (!q.solved) {
          while (view.play) this.run(0.1);
          const { round, at } = q;
          hit(view.lights[q.shown[at]]);
          this.run(0.1);
          if (q.round === round && q.at === at) break;
        }
      }
      if (kind === 'tuning') {
        const goal = q.stations.find((s) => s.target).f;
        const b = el('.dial').getBoundingClientRect();
        el('.dial').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: b.x + (b.width * (goal - q.min)) / (q.max - q.min), clientY: b.y + 4 }));
        this.run(1.4);
      }
      if (kind === 'deduction') {
        hit(view.rows[q.records.findIndex((r) => r.id === q.answer)]);
        hit(el('.release'));
      }
      if (kind === 'sequence') for (const id of q.order) hit(el(`[data-id="${id}"]`));
      if (kind === 'predict') {
        while (!q.solved) {
          const { round, now } = q;
          for (let i = 0; i < 200 && view.step < now.path.length - 1; i++) this.run(0.1);
          hit(view.cells[now.answer[1] * q.size + now.answer[0]]);
          if (q.round === round) break;
        }
      }
      if (kind === 'wave') {
        while (!q.solved) {
          const { round } = q;
          for (const k of q.knobs) {
            const f = el(`.fader[data-k="${k}"]`);
            const b = f.querySelector('.rail').getBoundingClientRect();
            f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: b.x + (b.width * q.goal[k]) / 8, clientY: b.y }));
            window.dispatchEvent(new PointerEvent('pointerup'));
          }
          this.run(1);
          if (q.round === round) break;
        }
      }
      // ---- Chapter 3 ----
      const drag = (el, pts) => pts.forEach(([x, y], i) => (i && i === pts.length - 1 ? window : el).dispatchEvent(new PointerEvent(i === 0 ? 'pointerdown' : i === pts.length - 1 ? 'pointerup' : 'pointermove', { bubbles: true, clientX: x, clientY: y })));
      if (kind === 'mend') {
        for (let r = 0; r < 3; r++) {
          q.at.forEach((_, i) => { for (let n = 0; n < 6 && !q.right(i) && !(view.wait > 0); n++) hit(el(`.strip[data-i="${i}"] [data-by="1"]`)); });
          this.run(1.3);
        }
      }
      if (kind === 'stamp') {
        for (let r = 0; r < 3; r++) {
          for (const i of q.now.answer) hit(view.cells[i]);
          hit(el('.press'));
        }
      }
      if (kind === 'seating') {
        for (const [seat, name] of Object.entries(q.answer)) { hit(el(`[data-name="${name}"]`)); hit(el(`[data-seat="${seat}"]`)); }
        hit(el(`[data-name="${q.holder}"]`));
      }
      if (kind === 'rings') for (let i = 0; i < 3; i++) for (let n = 0; n < 12 && !q.open(i); n++) hit(el(`.turns [data-i="${i}"] [data-by="1"]`));
      if (kind === 'argue') {
        for (let r = 0; r < 3; r++) {
          hit(view.buttons[q.now.options.findIndex((o) => o.right)]);
          this.run(5);
        }
      }
      if (kind === 'hold') {
        const b = view.track.getBoundingClientRect();
        const to = (type) => board.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: b.x + b.width * q.target, clientY: b.y + 20 }));
        to('pointerdown');
        for (let n = 0; n < 4000 && !q.solved; n++) { to('pointermove'); this.run(1 / 60); }
        to('pointerup');
      }
      await new Promise((r) => setTimeout(r, 1100));
      return game.phone.root.hidden;
    },
    /** Freeze every guard, drone and camera. */
    calm() {
      const w = game.world;
      for (const a of [...w.guards, ...w.drones, ...w.cameras, ...w.beams]) a.update = () => {};
    },
    /** Jump to a device with these flags set, open it, and report anything that does not fit its panel. */
    open(id, flags = []) {
      const w = game.world;
      const it = w.level.interactables.find((i) => i.id === id);
      w.restore({ id: 'dev', x: it.x, y: it.y, flags: [...(w.level.def.flags ?? []), ...flags, ...w.level.def.zones.filter((z) => !z.cutscene).map((z) => `zone:${z.id}`)], objective: w.objective });
      this.calm();
      this.run(0.5);
      this.key('KeyE');
      this.run(0.6);
      const box = (e) => e.getBoundingClientRect();
      const b = box(game.phone.board);
      const h = box(document.querySelector('.handset'));
      const all = [...game.phone.board.querySelectorAll('*')];
      return {
        kind: game.phone.kind,
        board: [Math.round(b.width), Math.round(b.height)],
        spills: all.filter((e) => box(e).width && (box(e).right > b.right + 3 || box(e).bottom > b.bottom + 3 || box(e).left < b.left - 3 || box(e).top < b.top - 3)).map((e) => e.outerHTML.slice(0, 60)),
        cut: all.filter((e) => /^(BUTTON|P)$/.test(e.tagName) && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2)).map((e) => e.textContent.slice(0, 30)),
        onScreen: h.top >= 0 && h.left >= 0 && h.bottom <= innerHeight && h.right <= innerWidth,
      };
    },
    at(x, y) {
      Object.assign(game.world.player, { x: x * 32, y: y * 32 });
      game.scene.snapCamera();
    },
    sheet(name, zoom = 2) {
      document.querySelector('#dev-sheet')?.remove();
      const c = document.createElement('canvas');
      c.id = 'dev-sheet';
      c.width = 1280;
      c.height = 720;
      c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;background:#8a8f98';
      const x = c.getContext('2d');
      const rows = name === 'builder' ? ['s', 'c'] : ['s'];
      rows.forEach((g, j) => {
        for (let d = 0; d < 5; d++) {
          ['i0', 'w1', 'w3'].forEach((f, k) => {
            const fr = game.scene.textures.get(game.scene.atlas.frames.get(`${name}-${g}-${d}-${f}`).key).get(`${name}-${g}-${d}-${f}`);
            x.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, d * 252 + k * 80, j * 340 + 20, 58 * zoom, 66 * zoom);
          });
        }
      });
      document.body.append(c);
    },
  };
}
