// Chapter 3's art: the Archive Vault. Same helpers and angled view as the rest
// of the game; kept apart so the earlier chapters' painters stay as they were.
import { TILE as T } from '../config.js';
import { rng } from '../core/rng.js';
import { alpha, box, dot, fill, line, mix, rr, shade, speckle, text, vgrad } from './paint.js';

const ICE = '#8fe6ff';
const CYAN = '#3fb4dc';
const NAVY = '#26344f';
const RED = '#ff5a36';
const INK = '#0c1222';
const hash = (x, y) => rng(x * 7919 + y * 104729 + 13);

// ---------- small things on plinths ----------

export const ARCHIVE_ITEMS = {
  veil(c, x, y) { // a folded grey cape
    c.beginPath();
    c.moveTo(x - 11, y + 2); c.quadraticCurveTo(x - 7, y - 12, x, y - 15); c.quadraticCurveTo(x + 7, y - 12, x + 11, y + 2);
    c.closePath();
    c.fillStyle = '#7f90a8'; c.fill();
    for (let i = -2; i < 3; i++) line(c, 'rgba(235,245,255,.6)', 1, x + i * 1.2, y - 12, x + i * 4, y + 1);
    dot(c, ICE, x, y - 14, 2);
  },
  chime(c, x, y) { // a tuning fork on a block
    box(c, x - 7, y - 3, 0, 14, 6, 4, '#a87848');
    line(c, '#e7edf5', 2, x, y - 5, x, y - 11);
    line(c, '#e7edf5', 2, x - 4, y - 23, x - 4, y - 13, x, y - 11, x + 4, y - 13, x + 4, y - 23);
  },
  reel(c, x, y) { // the first tape
    dot(c, '#20253a', x, y - 4, 11, 9);
    dot(c, '#e7dfcb', x, y - 5, 10, 8);
    dot(c, '#8a4b34', x, y - 5, 8, 6.2);
    for (let i = 0; i < 3; i++) dot(c, '#20253a', x + Math.cos(i * 2.1) * 4.6, y - 5 + Math.sin(i * 2.1) * 3.4, 1.5);
    dot(c, '#e7dfcb', x, y - 5, 1.8);
  },
  lumen(c, x, y) { // the Builder's lamp, finished and lit
    dot(c, 'rgba(255,226,150,.55)', x + 5, y + 1, 12, 5);
    dot(c, '#e9dfca', x - 3, y, 7, 3.4);
    line(c, '#4d8a88', 2.4, x - 3, y - 2, x - 8, y - 11, x + 1, y - 19);
    dot(c, '#39426a', x - 8, y - 11, 1.8);
    dot(c, '#c9553f', x + 4, y - 19, 6, 4.8);
    dot(c, '#fff1bd', x + 6, y - 16.6, 3.8, 2.8);
  },
  scarf(c, x, y) {
    for (let i = 0; i < 4; i++) { rr(c, x - 11, y - 3 - i * 3.6, 22, 5, 2.4); c.fillStyle = ['#c9553f', '#e9dfca', '#4d8a88', '#d9a441'][i]; c.fill(); }
    for (let i = 0; i < 5; i++) line(c, '#c9553f', 1.2, x - 9 + i * 4.4, y + 1, x - 9 + i * 4.4, y + 5);
  },
  chess(c, x, y) {
    box(c, x - 12, y - 6, 0, 24, 11, 3, '#8a5b3a');
    for (let i = 0; i < 18; i++) if ((i + Math.floor(i / 6)) % 2) fill(c, '#ecdcb8', x - 11 + (i % 6) * 3.7, y - 8 + Math.floor(i / 6) * 3.4, 3.7, 3.4);
    for (const [dx, col] of [[-7, '#fff6e2'], [1, '#22253a'], [7, '#fff6e2']]) { line(c, col, 2.6, x + dx, y - 5, x + dx, y - 12); dot(c, col, x + dx, y - 13, 2.2); }
  },
  song(c, x, y) {
    box(c, x - 10, y - 4, 0, 20, 8, 13, '#4f7f9a');
    dot(c, '#16203a', x - 4, y - 2, 4); dot(c, '#9fdcf0', x - 4, y - 2, 1.6);
    for (let i = 0; i < 3; i++) fill(c, '#f2d08a', x + 3 + i * 2.4, y - 3 - i * 1.6, 1.5, 4 + i * 1.6);
  },
};

// Tiny silhouettes of kept things, seen through the glass of a storage tower.
const KEPT = [
  (c, x, y, k) => { dot(c, k, x, y - 3, 3.4, 3); fill(c, k, x - 3.4, y - 2, 6.8, 2); },
  (c, x, y, k) => { fill(c, k, x - 4, y - 4, 8, 3); dot(c, k, x - 2.6, y - 0.6, 1.4); dot(c, k, x + 2.6, y - 0.6, 1.4); },
  (c, x, y, k) => { line(c, k, 1.2, x, y, x - 2, y - 4, x + 2, y - 7); dot(c, k, x + 3, y - 7, 1.7); },
  (c, x, y, k) => { fill(c, k, x - 3, y - 6, 6, 6); },
  (c, x, y, k) => { for (let i = 0; i < 3; i++) fill(c, k, x - 3.6, y - 2 - i * 2.3, 7.2, 1.5); },
];

const screen = (c, x, y, w, h, col, seed = 1) => {
  fill(c, INK, x - 1.5, y - 1.5, w + 3, h + 3);
  fill(c, vgrad(c, y, y + h, col, shade(col, -0.5)), x, y, w, h);
  const r = rng(seed);
  for (let i = 0; i < Math.floor(h / 3.2); i++) fill(c, 'rgba(236,250,255,.8)', x + 2.5, y + 2 + i * 3, r.range(0.25, 0.8) * (w - 5), 1);
};
const leds = (c, x, y, n, gap, seed, cols = [ICE, CYAN, '#7fe8bd', RED]) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) fill(c, r() < 0.9 ? cols[Math.floor(r() * (cols.length - 1))] : cols.at(-1), x + i * gap, y, 2, 1.6);
};

// ---------- furniture ----------

export const ARCHIVE_PAINT = {
  /** Archive tower: the repeated shape of the chapter. Glass cells, one kept thing in each. */
  stack(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, NAVY);
    const fy = d - h;
    const r = rng((o.v ?? 1) * 71);
    const cols = Math.floor((w - 6) / 15);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < cols; i++) {
        const x = 4 + i * 15;
        const y = fy + 6 + j * 17;
        const lit = r() < 0.82;
        fill(c, lit ? vgrad(c, y, y + 13, '#2f8fb8', '#1c4f74') : '#152036', x, y, 12.5, 13);
        if (!lit) continue;
        r.pick(KEPT)(c, x + 6.2, y + 11.4, 'rgba(222,247,255,.95)');
        if (r() < 0.24) fill(c, RED, x + 1, y + 11, 6, 1.6);
      }
    }
    fill(c, ICE, 3, fy + 2, w - 6, 1.6);
    fill(c, INK, 0, d - 5, w, 5);
    for (let i = 0; i < 3; i++) fill(c, '#35486b', 8 + i * (w / 3.2), -h + 5, 18, d - 11);
  },
  /** Black pillar with one line of light in it. */
  monolith(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, '#1e2740');
    const fy = d - h;
    const col = o.v === 2 ? RED : ICE;
    fill(c, alpha(col, 0.25), w / 2 - 5, fy + 8, 10, h - 22);
    fill(c, col, w / 2 - 1.5, fy + 8, 3, h - 22);
    line(c, '#4a5d8a', 1.4, 1.4, fy + 2, 1.4, d - 4);
    fill(c, '#3b4c74', 4, -h + 4, w - 8, d - 9);
    fill(c, INK, 0, d - 8, w, 8);
  },
  /** An empty bay with a name on it. Big enough to stand in. */
  pod(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#3a4c70');
    const fy = d - h;
    rr(c, 6, fy + 7, w - 12, h - 14, 7);
    c.fillStyle = vgrad(c, fy + 7, d, '#0d1a30', '#163b58');
    c.fill();
    c.strokeStyle = ICE; c.lineWidth = 1.5; c.stroke();
    line(c, 'rgba(230,250,255,.4)', 2.4, 13, d - 14, 20, fy + 14);
    fill(c, RED, w / 2 - 14, fy + 2, 28, 4.4);
    fill(c, '#ffe1d4', w / 2 - 11, fy + 3.6, 18, 1.2);
    dot(c, 'rgba(143,230,255,.35)', w / 2, d - 8, 14, 3);
  },
  /** Server rack, wide. */
  server(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, '#202c46');
    const fy = d - h;
    const n = Math.round(w / 30);
    for (let i = 0; i < n; i++) {
      const x = 2 + (i * (w - 2)) / n;
      const cw = (w - 2) / n - 2;
      fill(c, INK, x, fy + 4, cw, h - 10);
      for (let j = 0; j < 8; j++) {
        fill(c, '#2c3c5e', x + 1.5, fy + 6 + j * 6.4, cw - 3, 4.6);
        leds(c, x + 3, fy + 7.4 + j * 6.4, 5, 4, i * 31 + j * 7 + (o.v ?? 1));
      }
    }
    for (let i = 0; i < n; i++) dot(c, '#34456a', (w * (i + 0.5)) / n, d / 2 - h, 8, 5);
  },
  /** Loose floor grate over a cable duct. */
  grate(c, { w, d }) {
    rr(c, 0, 0, w, d, 2); c.fillStyle = '#0b1120'; c.fill();
    for (let i = 0; i < 8; i++) fill(c, '#5d6f94', 3 + i * ((w - 7) / 7.4), 2.5, 2.4, d - 5);
    c.strokeStyle = '#7f93bc'; c.lineWidth = 2; c.strokeRect(1.5, 1.5, w - 3, d - 3);
    for (const [x, y] of [[3, 3], [w - 3, 3], [3, d - 3], [w - 3, d - 3]]) dot(c, '#c5d3ee', x, y, 1.3);
  },
  /** Hologram plinth: a model of something, turning in blue light. */
  holo(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, '#2c3d60', { r: 4 });
    dot(c, ICE, w / 2, d / 2 - h, w * 0.32, d * 0.26);
    const y = -h + d / 2;
    c.beginPath(); c.moveTo(w / 2 - 9, y); c.lineTo(w / 2 - 22, y - 48); c.lineTo(w / 2 + 22, y - 48); c.lineTo(w / 2 + 9, y); c.closePath();
    c.fillStyle = vgrad(c, y - 48, y, 'rgba(110,215,255,.05)', 'rgba(110,215,255,.5)'); c.fill();
    c.strokeStyle = 'rgba(205,245,255,.95)'; c.lineWidth = 1.3;
    const m = [w / 2, y - 26];
    if (o.v === 2) { // a rover
      c.strokeRect(m[0] - 13, m[1] - 5, 26, 8);
      for (const s of [-9, 0, 9]) { c.beginPath(); c.arc(m[0] + s, m[1] + 7, 4, 0, 7); c.stroke(); }
      line(c, 'rgba(205,245,255,.95)', 1.3, m[0] + 5, m[1] - 5, m[0] + 5, m[1] - 15, m[0] + 11, m[1] - 15);
    } else if (o.v === 3) { // the whole campus
      for (const [dx, bw, bh] of [[-16, 9, 12], [-5, 11, 20], [8, 9, 9]]) { c.strokeRect(m[0] + dx, m[1] + 9 - bh, bw, bh); line(c, 'rgba(205,245,255,.6)', 1, m[0] + dx, m[1] + 9 - bh, m[0] + dx + 4, m[1] + 5 - bh, m[0] + dx + bw + 4, m[1] + 5 - bh, m[0] + dx + bw, m[1] + 9 - bh); }
    } else { // a buoy
      c.beginPath(); c.arc(m[0], m[1], 10, Math.PI, 0); c.closePath(); c.stroke();
      c.beginPath(); c.ellipse(m[0], m[1] + 3, 14, 4.6, 0, 0, 7); c.stroke();
      line(c, 'rgba(205,245,255,.95)', 1.3, m[0], m[1] - 10, m[0], m[1] - 19);
    }
    for (let i = 0; i < 6; i++) line(c, 'rgba(140,225,255,.22)', 0.8, w / 2 - 19, y - 44 + i * 7, w / 2 + 19, y - 44 + i * 7);
  },
  /** Where the archive hands things back, when it is asked properly. */
  retrieval(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#34476b');
    const y = -h;
    box(c, 22, 2, h, w - 44, 4, 30, '#1b2740');
    screen(c, 26, y - 22, w - 52, 23, '#2f8fb8', 9);
    c.strokeStyle = '#eaf9ff'; c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) c.strokeRect(34 + i * 16, y - 18 + (i % 2) * 3, 12, 14);
    for (let i = 0; i < 10; i++) fill(c, '#93a9cf', 28 + i * 6.6, y + 14, 5, 3);
    fill(c, RED, w - 18, y + 12, 10, 4);
    fill(c, CYAN, 3, d - h + 4, w - 6, 1.6);
    for (let i = 0; i < 5; i++) fill(c, '#223251', 5 + i * (w / 5.2), d - h + 9, w / 6, h - 13);
  },
  /** Dr. Sen's desk: tape machine, lamp, paper. */
  reeldesk(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#7d5a42');
    for (let i = 0; i < 3; i++) { fill(c, '#93694c', 3 + i * (w / 3), d - h + 4, w / 3 - 6, h - 8); fill(c, '#e0bd84', w / 6 - 5 + i * (w / 3), d - h + 8, 9, 1.8); }
    const y = -h;
    box(c, 7, 4, h, 42, 13, 13, '#4b5873');
    for (const x of [18, 38]) { dot(c, '#e7dfcb', x, y - 1, 7, 5.4); dot(c, '#8a4b34', x, y - 1, 5, 3.8); dot(c, '#20253a', x, y - 1, 1.4); }
    fill(c, '#ffd48a', 12, y + 10, 9, 2.4); fill(c, RED, 24, y + 10, 4, 2.4);
    line(c, '#d9a441', 2, w - 14, y + 12, w - 14, y - 8, w - 22, y - 14);
    dot(c, '#d9a441', w - 23, y - 13, 6, 3.6); dot(c, '#fff0c4', w - 24, y - 11, 4, 2);
    for (let i = 0; i < 3; i++) { c.save(); c.translate(w - 24 + i * 5, y + 17); c.rotate(i * 0.3 - 0.3); fill(c, '#f5efe0', -6, -4, 12, 8); c.restore(); }
  },
  stampdesk(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#35584f');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { fill(c, '#4b7568', 3 + i * 14.6, d - h + 3 + j * 9, 12.6, 7.4); fill(c, '#f3ecda', 6 + i * 14.6, d - h + 4.6 + j * 9, 6.6, 2.4); }
    const y = -h;
    fill(c, '#f3ecda', 8, y + 6, 16, 12);
    for (let i = 0; i < 4; i++) fill(c, '#b3321c', 10 + (i % 2) * 5, y + 8 + Math.floor(i / 2) * 4, 3.6, 3);
    box(c, 34, 8, h, 12, 9, 4, '#b3321c');
    line(c, '#2a1d1c', 4, 40, y + 5, 40, y - 5); dot(c, '#2a1d1c', 40, y - 7, 4, 3.4);
  },
  /** Power junction: yellow, hard to miss. */
  junction(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#c9992e');
    const fy = d - h;
    fill(c, '#1f2529', 6, fy + 9, w - 12, 26);
    for (const [i, col] of ['#ffd23f', '#5fd0ff', '#ff8468', '#8df0a8'].entries()) { dot(c, col, 13 + i * 11.4, fy + 15, 2.8); line(c, col, 1.8, 13 + i * 11.4, fy + 18, 13 + ((i * 3) % 4) * 11.4, fy + 32); }
    for (let i = 0; i < 8; i++) fill(c, i % 2 ? '#1f2529' : '#f2c14e', (i * w) / 8, d - 8, w / 8, 5);
    line(c, '#1f2529', 5, w - 8, -h + 4, w - 8, -h - 10);
  },
  /** Restricted storage: a barred cell with something large inside. */
  cage(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, '#33405e');
    const fy = d - h;
    fill(c, vgrad(c, fy + 5, d, '#0e1830', '#25405e'), 4, fy + 6, w - 8, h - 12);
    const r = rng((o.v ?? 1) * 17);
    for (let i = 0; i < 4; i++) { const bh = r.range(14, 32); fill(c, r.pick(['#4c6b8e', '#6d7fa6', '#39577a']), 8 + i * ((w - 16) / 4), d - 7 - bh, (w - 16) / 4 - 3, bh); }
    for (let x = 4; x < w - 2; x += 7) line(c, '#7d8fb8', 1.5, x, fy + 6, x, d - 5);
    fill(c, '#7d8fb8', 3, fy + h / 2, w - 6, 2);
    fill(c, RED, w / 2 - 12, fy + 1.6, 24, 3.6);
  },
  /** Signal analyser, all screen. */
  analyser(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#2a3d5c');
    const y = -h;
    box(c, 10, 2, h, w - 20, 5, 34, '#16223a');
    fill(c, '#081220', 14, y - 25, w - 28, 26);
    const cols = ['#59d6ff', '#ffd166', '#ff8f70', '#a6f0c6'];
    const r = rng(4);
    for (let i = 0; i < 16; i++) { const bh = r.range(5, 22); fill(c, cols[i % 4], 17 + i * ((w - 36) / 16), y - bh, (w - 36) / 16 - 1.6, bh); }
    for (let i = 0; i < 9; i++) dot(c, i % 3 ? '#8fa6cf' : '#ffb65c', 14 + i * 11.6, y + 16, 2.6, 2);
    fill(c, CYAN, 4, d - h + 5, w - 8, 1.6);
  },
  /** One of four abandoned operator desks. */
  opdesk(c, { w, d, h, o }) {
    for (const x of [2, w - 6]) box(c, x, 2, 0, 4, d - 3, h - 3, '#4a5c80');
    box(c, 0, 0, h - 3, w, d, 3, '#6f84ad');
    const y = -h;
    box(c, 7, 2, h, 34, 3, 19, '#16223a');
    screen(c, 9, y - 12, 30, 15, ['#2f8fb8', '#b8662f', '#3f9c78', '#7a5fc0'][(o.v ?? 1) - 1], o.v);
    fill(c, '#a9bbdf', 10, y + 13, 25, 5);
    const cup = ['#c9553f', '#e9dfca', '#d9a441', '#4d8a88'][(o.v ?? 1) - 1];
    dot(c, cup, 50, y + 11, 3.6, 3); dot(c, '#2a1d1c', 50, y + 10, 2.4, 1.7);
    fill(c, '#f2d06a', 45, y + 17, 8, 6);
    if (o.v === 3) { dot(c, '#4b865b', 54, y + 4, 4, 5); dot(c, '#6aa868', 52, y + 1, 3, 3.4); }
  },
  /** Big lever on a post. The number is what the floor arrows refer to. */
  lever(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h - 14, '#e0552f');
    const fy = d - h + 14;
    fill(c, '#f6efdc', 3, fy + 3, w - 6, 10);
    text(c, String(o.n), w / 2, fy + 11.6, 10.5, '#20253a', { align: 'center' });
    line(c, '#16203a', 5, w / 2, d / 2 - h + 14, w / 2 + 6, -h - 2);
    dot(c, '#ffd23f', w / 2 + 6.4, -h - 3, 4);
  },
  /** Blast screen: tall, plain, good cover. */
  screenwall(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#43547a');
    const fy = d - h;
    const n = Math.max(2, Math.round(w / 32));
    for (let i = 0; i < n; i++) { c.strokeStyle = 'rgba(10,16,34,.6)'; c.lineWidth = 1.2; c.strokeRect(2 + (i * w) / n, fy + 5, w / n - 4, h - 12); }
    fill(c, CYAN, 3, fy + 9, w - 6, 1.8);
    for (let i = 0; i < w / 8; i++) fill(c, i % 2 ? '#1d2338' : '#b8892b', i * 8, d - 5, 8, 4);
  },
  /** A core layer's control post. Red while its layer is up, calm once it is down. */
  pylon(c, { w, d, h, o }) {
    const up = o.item !== 'none';
    const col = up ? RED : ICE;
    box(c, 0, 0, 0, w, d, h, '#1c2033', { r: 3 });
    const fy = d - h;
    c.beginPath(); c.moveTo(6, fy + 6); c.lineTo(w - 6, fy + 6); c.lineTo(w - 11, d - 22); c.lineTo(11, d - 22); c.closePath();
    c.fillStyle = vgrad(c, fy, d - 20, alpha(col, 0.95), alpha(col, 0.2)); c.fill();
    text(c, String(o.n), w / 2, fy + 31, 25, up ? '#fff0e8' : '#0f2a3a', { align: 'center' });
    box(c, 4, d - 8, 0, w - 8, 9, 17, '#39415f');
    fill(c, up ? '#ffb09a' : '#bff4ff', 9, d - 14, w - 18, 5);
    for (const x of [2, w - 4]) line(c, col, 2, x, fy + 3, x, d - 4);
  },
  /** The thing it all runs from. The light above it is drawn live by the scene. */
  core(c, { w, d, h }) {
    const cx = w / 2;
    for (const [k, col] of [[1, '#161a2b'], [0.9, '#2d3556'], [0.72, '#1a2036']]) {
      const ry = (d / 2) * k;
      c.beginPath(); c.ellipse(cx, d / 2, (w / 2) * k, ry, 0, 0, 7); c.fillStyle = shade(col, -0.2); c.fill();
      c.beginPath(); c.ellipse(cx, d / 2 - h * (1.5 - k) * 0.9, (w / 2) * k, ry, 0, 0, 7); c.fillStyle = col; c.fill();
    }
    const top = d / 2 - h * 0.7;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      line(c, '#6d7cae', 1.4, cx + Math.cos(a) * w * 0.28, top + Math.sin(a) * d * 0.28, cx + Math.cos(a) * w * 0.42, top + Math.sin(a) * d * 0.42);
    }
    dot(c, '#0b0f1c', cx, top, w * 0.22, d * 0.22);
    for (const s of [-1, 1]) { // the arms that hold it
      line(c, '#11162a', 13, cx + s * w * 0.4, top + 4, cx + s * w * 0.5, top - 54, cx + s * w * 0.3, top - 112);
      line(c, '#46527c', 8, cx + s * w * 0.4, top + 4, cx + s * w * 0.5, top - 54, cx + s * w * 0.3, top - 112);
      line(c, '#8fa3d8', 1.6, cx + s * w * 0.4 - s * 3, top, cx + s * w * 0.5 - s * 3, top - 54, cx + s * w * 0.3 - s * 2, top - 110);
    }
  },
};

/** Self-lit surfaces, as in lighting.js: [x, y, w, h, colour, bloom radius, bloom strength, unless?]. */
export const ARCHIVE_GLOW = {
  stack: (p) => [[4, -p.spec.h + p.d + 6, p.w - 8, 62, '#4aa6d0', 46, 0.2]],
  monolith: (p) => [[p.w / 2 - 2, p.d - p.spec.h + 8, 4, p.spec.h - 22, p.v === 2 ? '#ff6a48' : '#9feaff', 34, 0.42]],
  pod: () => [[8, -24, 36, 36, '#3f94bd', 34, 0.32]],
  server: (p) => [[4, -34, p.w - 8, 46, '#2f6f96', 40, 0.22]],
  holo: () => [[0, -54, 44, 48, '#5cc6f0', 58, 0.5]],
  retrieval: () => [[26, -46, 76, 22, '#8fdcff', 60, 0.5]],
  reeldesk: (p) => [[p.w - 34, -42, 20, 14, '#ffdf9a', 46, 0.7]],
  junction: () => [[7, -26, 46, 22, '#ffe08a', 34, 0.4]],
  analyser: () => [[14, -49, 96, 25, '#8fe0ff', 64, 0.5]],
  opdesk: (p) => [[9, -34, 30, 15, ['#7fd0f0', '#f0b080', '#90e0b8', '#b8a0f0'][(p.v ?? 1) - 1], 36, 0.42]],
  lever: () => [[2, -26, 12, 9, '#ffb08a', 22, 0.4]],
  cage: (p) => [[p.w / 2 - 12, p.d - p.spec.h + 1, 24, 4, '#ff7a55', 24, 0.35]],
  screenwall: (p) => [[3, p.d - p.spec.h + 9, p.w - 6, 2, '#5cc6f0', 22, 0.25]],
  pylon: (p) => [[6, p.d - p.spec.h + 6, p.w - 12, 48, '#ff7050', 62, 0.6, p.taken]],
};

// ---------- floors ----------

const tiles = (a, b, seam, every = 2) => (c, x, y, r) => {
  fill(c, mix(a, b, hash(Math.floor(x / (T * every)), Math.floor(y / (T * every)))()), x, y, T + 0.5, T + 0.5);
  if ((x / T) % every === 0) line(c, seam, 1.2, x, y, x, y + T);
  if ((y / T) % every === 0) line(c, seam, 1.2, x, y, x + T, y);
  if (r() < 0.16) line(c, 'rgba(210,235,255,.09)', 1.4, x + r() * 18, y + 4 + r() * 20, x + 12 + r() * 18, y + r() * 14);
};

export const ARCHIVE_FLOOR = {
  vault: tiles('#3a4968', '#42537a', '#1c2540', 2),
  archive: tiles('#3f5575', '#475f82', '#22314d', 4),
  filing(c, x, y, r) { // Dr. Sen had a carpet put in
    fill(c, mix('#5a6b68', '#627572', r()), x, y, T + 0.5, T + 0.5);
    for (let i = 0; i < 8; i++) line(c, 'rgba(28,44,46,.35)', 0.8, x, y + i * 4 + 1, x + T, y + i * 4 + 1);
    speckle(c, r, x, y, T, T, 8, ['rgba(230,210,160,.3)', 'rgba(20,34,40,.3)'], 1.1);
  },
  restrict(c, x, y, r) {
    fill(c, mix('#4a475c', '#524e66', r()), x, y, T + 0.5, T + 0.5);
    if ((x / T) % 3 === 0) line(c, '#2a2838', 1.6, x, y, x, y + T);
    if ((y / T) % 3 === 0) line(c, '#2a2838', 1.6, x, y, x + T, y);
    speckle(c, r, x, y, T, T, 16, ['#5d5872', '#3c394c'], 1.2);
  },
  process(c, x, y) { // mesh over a lit void
    fill(c, '#1f4a60', x, y, T + 0.5, T + 0.5);
    fill(c, 'rgba(120,225,255,.16)', x + 5, y + 5, 22, 22);
    for (let i = 0; i < 4; i++) { fill(c, '#4b6c84', x, y + i * 8, T + 0.5, 2.8); fill(c, '#3f5d74', x + i * 8, y, 2.2, T + 0.5); }
    c.strokeStyle = '#7794ab'; c.lineWidth = 1.2; c.strokeRect(x, y, T, T);
  },
  passage(c, x, y, r) {
    fill(c, mix('#474f6b', '#4f5876', r()), x, y, T + 0.5, T + 0.5);
    line(c, '#2b3149', 1.3, x, y, x, y + T);
    if ((y / T) % 4 === 0) line(c, '#2b3149', 1.3, x, y, x + T, y);
    speckle(c, r, x, y, T, T, 10, ['#5d6788', '#3a4159'], 1);
  },
  core(c, x, y, r) { // black glass
    fill(c, mix('#232b48', '#283152', r()), x, y, T + 0.5, T + 0.5);
    line(c, 'rgba(150,180,240,.12)', 0.8, x, y, x + T, y);
    line(c, 'rgba(150,180,240,.12)', 0.8, x, y, x, y + T);
    if (r() < 0.3) line(c, 'rgba(190,215,255,.1)', 2, x + r() * 10, y + T, x + 14 + r() * 14, y);
  },
};

// ---------- wall faces ----------

export const ARCHIVE_FACE = {
  vault(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#4e628c', '#26314f'), x, y, w, h);
    fill(c, '#1a2238', x, y, 1.6, h);
    fill(c, ICE, x + 13, y + 5, 3, h - 13);
    fill(c, '#151c30', x, y + h - 6, w, 6);
  },
  archive(c, x, y, w, h) { // even the walls are drawers
    fill(c, '#2c3d60', x, y, w, h);
    const r = hash(x, 5);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      fill(c, r() < 0.5 ? '#3d5580' : '#46608e', x + 1 + i * 16, y + 1 + j * 8.8, 14, 7.4);
      fill(c, r() < 0.13 ? '#ff7a55' : '#a6e6fa', x + 5 + i * 16, y + 4 + j * 8.8, 6, 1.5);
    }
    fill(c, '#161f36', x, y + h - 4, w, 4);
  },
  filing(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#7b8f86', '#566962'), x, y, w, h);
    fill(c, '#6b4c38', x, y + h - 13, w, 13);
    fill(c, '#a37a52', x, y + h - 13.6, w, 1.6);
    line(c, 'rgba(34,24,20,.4)', 0.8, x, y + h - 12, x, y + h);
  },
  restrict(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#625d78', '#3e3a50'), x, y, w, h);
    fill(c, RED, x, y + 8, w, 2.6);
    line(c, '#25232f', 1.4, x, y + 12, x, y + h);
    fill(c, '#25232f', x, y + h - 7, w, 7);
  },
  process(c, x, y, w, h) {
    fill(c, '#25405a', x, y, w, h);
    for (let i = 0; i < 4; i++) { fill(c, i % 2 ? '#34597a' : '#3d688e', x + i * 8 + 0.6, y + 2, 6.8, h - 8); }
    fill(c, '#7fdcff', x, y + 13, w, 1.6);
    fill(c, '#12202f', x, y + h - 5, w, 5);
  },
  passage(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#5c678c', '#363e5a'), x, y, w, h);
    c.beginPath(); c.moveTo(x + 4, y + h - 8); c.lineTo(x + 13, y + 6); c.lineTo(x + 28, y + 6); c.lineTo(x + 19, y + h - 8); c.closePath();
    c.fillStyle = 'rgba(16,22,40,.4)'; c.fill();
    fill(c, RED, x, y + h - 10, w, 2);
    fill(c, '#1b2136', x, y + h - 5, w, 5);
  },
  core(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#141a30', '#2c365a'), x, y, w, h);
    for (let i = 0; i < 4; i++) { const t = hash(x + i * 3, 9)(); fill(c, t < 0.3 ? '#ff6a48' : '#5f78b8', x + 3 + i * 8, y + 6 + t * 12, 1.6, 14 + t * 8); }
    fill(c, '#0d1120', x, y + h - 3, w, 3);
  },
};

// ---------- on the walls ----------

export const ARCHIVE_WALL_ART = {
  /** Lettering made of light. */
  neon(c, x, y, w, h, art) {
    const col = art.c ?? ICE;
    fill(c, 'rgba(9,14,28,.92)', x, y + 3, w, 29); // a dark board, so the wall's own lights don't cut the letters
    text(c, art.text, x + w / 2, y + 27, art.size ?? 23, alpha(col, 0.35), { align: 'center', spacing: art.gap ?? 3 });
    text(c, art.text, x + w / 2, y + 26, art.size ?? 23, col, { align: 'center', spacing: art.gap ?? 3 });
  },
  /** Counter that only goes up. */
  counter(c, x, y, w, h, art) {
    fill(c, '#0c1424', x, y + 4, w, 22);
    c.strokeStyle = '#5d75a8'; c.lineWidth = 1.2; c.strokeRect(x, y + 4, w, 22);
    text(c, art.text, x + w / 2, y + 20, 14, '#ff9c80', { align: 'center', spacing: 1.5 });
  },
  /** Display left running, with a picture on it. */
  display(c, x, y, w, h, art) {
    screen(c, x, y + 4, w, 21, art.c ?? '#2f8fb8', Math.round(x));
    if (art.text) { fill(c, 'rgba(8,16,30,.72)', x, y + 10, w, 10); text(c, art.text, x + w / 2, y + 18, 9, '#eaf9ff', { align: 'center', spacing: 0.6 }); }
  },
};
export const ARCHIVE_WALL_GLOW = {
  neon: (w, a) => [[0, 8, w, 20, a.c ?? '#8fe6ff', 70, 0.42]],
  counter: (w) => [[0, 5, w, 20, '#b8503a', 34, 0.3]],
  display: (w, a) => [[0, 4, w, 21, a.c ?? '#6cc4e8', 38, 0.34]],
};

// ---------- painted on the floor ----------

const stencil = (c, str, x, y, size, color) => text(c, str, x * T, y * T, size, color, { align: 'center', spacing: 2 });
const path = (c, color, width, ...p) => line(c, color, width, ...p.map((v) => v * T));
const ring = (c, x, y, rx, ry, color, width) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.ellipse(x * T, y * T, rx * T, ry * T, 0, 0, Math.PI * 2);
  c.stroke();
};

export function archiveGround(c) {
  // one line of light in the floor leads from the door to the core
  const lit = (...p) => { path(c, 'rgba(70,190,235,.28)', 7, ...p); path(c, '#8fe6ff', 1.8, ...p); };
  lit(42, 59.6, 42, 36.6);
  lit(42, 46.6, 18, 46.6);
  lit(42, 46.6, 61, 46.6);
  ring(c, 42, 55, 3.4, 2, 'rgba(143,230,255,.75)', 2);
  ring(c, 42, 55, 2.5, 1.4, 'rgba(255,106,72,.8)', 1.6);
  stencil(c, 'NOTHING IS LOST', 42, 53.3, 17, 'rgba(190,230,255,.4)');
  for (const [s, x] of [['1 – 900', 22], ['901 – 1,800', 31.4], ['1,801 – 2,700', 50.6], ['2,701 – 3,600', 59.6]]) stencil(c, s, x, 43.9, 17, 'rgba(190,230,255,.36)');
  stencil(c, '3,601 +', 42, 38.6, 20, 'rgba(255,150,120,.5)');
  stencil(c, 'RESTRICTED', 53, 33.9, 24, 'rgba(255,120,86,.42)');
  // scuffs by the wall that isn't one
  for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(12,18,34,${0.6 - i * 0.08})`; c.lineWidth = 1.6; c.beginPath(); c.arc(15 * T, 36 * T, 26 + i * 8, 0.1, 1.35); c.stroke(); }
  for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(12,18,34,${0.6 - i * 0.08})`; c.lineWidth = 1.6; c.beginPath(); c.arc(27 * T, 50 * T, 26 + i * 8, -3.05, -1.75); c.stroke(); }
  for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(10,24,36,${0.7 - i * 0.09})`; c.lineWidth = 1.8; c.beginPath(); c.arc(74 * T, 18 * T, 26 + i * 8, -3.05, -1.75); c.stroke(); }
  // processing: which barrier is which
  for (const [s, x, y] of [['A', 56.6, 8.6], ['B', 56.6, 15.4], ['C', 45.4, 8.6]]) {
    dot(c, 'rgba(8,18,28,.65)', x * T, (y - 0.32) * T, 17, 11);
    stencil(c, s, x, y, 27, '#ffd166');
  }
  // corridor: chevrons towards the core door
  for (let i = 0; i < 9; i++) { const x = 31 - i * 3; path(c, 'rgba(255,106,72,.45)', 4, x + 0.3, 21.9, x, 22.5, x + 0.3, 23.1); }
  stencil(c, 'CONTROL', 25.4, 25.4, 26, 'rgba(190,205,255,.24)');
  // core: rings, and a spoke to each layer
  for (const [rx, w, col] of [[10.6, 2, 'rgba(120,150,220,.4)'], [8.2, 4, 'rgba(255,90,54,.5)'], [5.8, 1.6, 'rgba(143,230,255,.55)'], [3.9, 3, 'rgba(255,90,54,.4)']]) ring(c, 16, 10, rx, rx * 0.56, col, w);
  for (const [x, y] of [[6.6, 9.4], [25.4, 9.4], [16, 4.6], [16, 16.6]]) path(c, 'rgba(255,106,72,.55)', 2.4, 16, 10, x, y);
  const r = rng(12);
  for (let i = 0; i < 26; i++) { // Dr. Sen's paper, all over her own floor
    c.save();
    c.translate(r.range(21, 37) * T, r.range(29.2, 34.4) * T);
    c.rotate(r() * 6);
    fill(c, '#f4eedd', -5, -3.5, 10, 7);
    for (let k = 0; k < 3; k++) fill(c, 'rgba(60,70,100,.4)', -3.6, -2 + k * 1.7, 5 + r() * 2, 0.7);
    c.restore();
  }
}
