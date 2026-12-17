import { rng } from '../core/rng.js';
import { ARCHIVE_ITEMS, ARCHIVE_PAINT } from './archive.js';
import { alpha, box, dot, fill, leaves, line, mix, rr, shade, text, vgrad } from './paint.js';

const GREEN = ['#1f4238', '#2a5642', '#377050', '#4a895b', '#6aa868', '#8dc07a'];
const INK = '#171c30';
const CREAM = '#e9dfca';

const BOOTHS = {
  tide: { name: 'TIDEWELL', bg: '#3d7f93', ink: '#eaf2e6', sub: 'Water you can trust' },
  braille: { name: 'DOT DOT', bg: '#d9a441', ink: '#2c2a3a', sub: 'A keyboard for fingertips' },
  rover: { name: 'ROVER 04', bg: '#c2583f', ink: '#f6ead2', sub: 'Goes where we can’t' },
  loom: { name: 'LOOM', bg: '#7a5b8c', ink: '#f2e4d8', sub: 'Waste yarn, new cloth' },
  empty: { name: 'LUMEN', bg: '#e4dac4', ink: '#39426a', sub: 'A lamp that notices' },
  hive: { name: 'HIVE', bg: '#4f7f56', ink: '#f4eccb', sub: 'Listening to bees' },
};

const boothMotif = {
  tide: (c, x, y, k) => { for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x, y + 11, 4 + i * 5, Math.PI, 0); c.strokeStyle = alpha(k, 0.9 - i * 0.18); c.lineWidth = 2; c.stroke(); } },
  braille: (c, x, y, k) => { for (let i = 0; i < 12; i++) dot(c, alpha(k, i % 5 === 2 ? 0.2 : 1), x - 15 + (i % 4) * 10, y - 8 + Math.floor(i / 4) * 8, 2.5); },
  rover: (c, x, y, k) => { for (let i = 0; i < 3; i++) dot(c, k, x - 12 + i * 12, y + 7, 4.5); line(c, k, 3, x - 14, y, x + 12, y); line(c, k, 2, x, y, x + 6, y - 10); },
  loom: (c, x, y, k) => { for (let i = 0; i < 5; i++) { line(c, k, 1.6, x - 14, y - 9 + i * 5, x + 14, y - 9 + i * 5); line(c, alpha(k, 0.55), 1.6, x - 12 + i * 6, y - 12, x - 12 + i * 6, y + 13); } },
  empty: (c, x, y, k) => { c.beginPath(); c.arc(x, y - 1, 8, 0, 7); c.strokeStyle = k; c.lineWidth = 2; c.stroke(); line(c, k, 2, x, y + 7, x, y + 13); },
  hive: (c, x, y, k) => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0.5, 0.9], [-0.5, 0.9], [0.5, -0.9]]) { c.beginPath(); for (let a = 0; a < 6; a++) c.lineTo(x + i * 10 + Math.cos(a * 1.047 + 0.52) * 5, y + j * 9 + Math.sin(a * 1.047 + 0.52) * 5); c.closePath(); c.fillStyle = k; c.fill(); } },
};

/** The orange tag FORGE X leaves where something used to be. */
const tag = (c, x, y) => {
  fill(c, '#ff5a36', x - 9, y - 3, 18, 6);
  fill(c, '#ffd9c8', x - 7, y - 1.6, 10, 1);
  fill(c, '#ffd9c8', x - 7, y + 0.4, 14, 1);
};

const ITEMS = {
  none() {},
  soles(c, x, y) { // a pair of felt-soled overshoes
    for (const s of [-6, 6]) {
      dot(c, '#4f4a5c', x + s, y + 2, 4.6, 6.4);
      dot(c, '#8b7fa8', x + s, y - 0.4, 4.2, 5.6);
      dot(c, '#d9ccff', x + s - 1, y - 2, 1.8, 2.4);
    }
  },
  moth(c, x, y) { // a toy drone made of card and wire
    for (const s of [-1, 1]) {
      dot(c, '#d9a441', x + s * 8, y - 8, 7.5, 4.6);
      dot(c, '#f2d08a', x + s * 8, y - 9, 4.4, 2.4);
      dot(c, '#c27a3a', x + s * 6, y - 3, 4.6, 3);
    }
    line(c, '#39426a', 3.4, x, y - 12, x, y - 1);
    dot(c, '#7fe8bd', x, y - 13, 2);
  },
  echo(c, x, y) { // an earring on a stand
    line(c, '#e9dfca', 1.8, x, y + 3, x, y - 14, x + 6, y - 14);
    c.strokeStyle = '#d9ccff';
    c.lineWidth = 2;
    c.beginPath(); c.arc(x + 6, y - 8, 4.6, 0, 7); c.stroke();
    dot(c, '#ff8f70', x + 6, y - 3.4, 2.2);
  },
  gone(c, x, y) {
    dot(c, 'rgba(40,36,48,.28)', x, y, 11, 6); // the clean patch where it stood
    dot(c, 'rgba(255,246,225,.4)', x, y, 9.5, 5);
    tag(c, x, y + 0.5);
  },
  buoy(c, x, y) {
    dot(c, '#274f63', x, y, 9, 4.5);
    dot(c, '#e0a63a', x, y - 5, 8, 7);
    dot(c, '#f2c768', x - 2, y - 7, 4.5, 3.6);
    fill(c, '#f0e7d4', x - 8, y - 5.4, 16, 2.4);
    line(c, '#39426a', 1.8, x, y - 11, x, y - 21);
    dot(c, '#7fe8bd', x, y - 22, 2);
  },
  braille(c, x, y) {
    box(c, x - 13, y - 5, 0, 26, 10, 4, '#e6ddca');
    for (let i = 0; i < 6; i++) dot(c, '#3b4468', x - 9.5 + i * 3.8, y - 4.4, 1.4, 1);
    for (let i = 0; i < 6; i++) dot(c, '#c9553f', x - 9.5 + i * 3.8, y - 1.2, 1.4, 1);
  },
  rover(c, x, y) {
    for (const s of [-9, 0, 9]) { dot(c, INK, x + s, y + 2.4, 4, 4.2); dot(c, '#7d86a6', x + s, y + 2, 1.7); }
    box(c, x - 12, y - 6, 3, 24, 8, 5, '#dcd3c0');
    line(c, '#59628c', 2, x + 5, y - 11, x + 5, y - 20);
    box(c, x + 1, y - 9, 12, 8, 4, 4, '#39426a');
    dot(c, '#8fd8ff', x + 4, y - 18.6, 1.3);
    fill(c, '#3e6aa0', x - 11, y - 13, 12, 5);
  },
  loom(c, x, y) {
    for (const s of [-11, 11]) line(c, '#a87848', 2.6, x + s, y + 2, x + s, y - 17);
    line(c, '#a87848', 2.6, x - 11, y - 17, x + 11, y - 17);
    for (let i = 0; i < 8; i++) line(c, '#e9dfca', 0.8, x - 8.5 + i * 2.4, y - 16, x - 8.5 + i * 2.4, y + 1);
    for (let i = 0; i < 5; i++) fill(c, ['#c9553f', '#d9a441', '#4d8a88', '#7a5b8c', '#c9553f'][i], x - 9.5, y - 8 + i * 2, 19, 1.8);
  },
  hive(c, x, y) {
    box(c, x - 9, y - 6, 0, 18, 11, 8, '#d7b06a');
    box(c, x - 9, y - 6, 8, 18, 11, 7, '#e3c27e');
    box(c, x - 10.5, y - 7, 15, 21, 13, 2.6, '#8a5b3a');
    fill(c, INK, x - 4, y + 2.5, 8, 1.6);
    dot(c, '#7fe8bd', x + 6, y - 6, 1.2);
  },
};

const pot = (c, x, y, w, h, color) => {
  c.beginPath();
  c.moveTo(x - w / 2, y - h);
  c.lineTo(x + w / 2, y - h);
  c.lineTo(x + w / 2 - 2, y);
  c.lineTo(x - w / 2 + 2, y);
  c.closePath();
  c.fillStyle = vgrad(c, y - h, y, color, shade(color, -0.5));
  c.fill();
  dot(c, shade(color, 0.15), x, y - h, w / 2, w * 0.2);
  dot(c, '#3a2a2a', x, y - h, w / 2 - 1.5, w * 0.15);
};

const frond = (c, x, y, a, len, color) => {
  const ex = x + Math.cos(a) * len;
  const ey = y + Math.sin(a) * len * 0.85;
  c.strokeStyle = color;
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.6 - 6, ex, ey);
  c.stroke();
  c.strokeStyle = shade(color, 0.25);
  c.lineWidth = 0.8;
  c.stroke();
};

const bike = (c, x, y, color) => {
  for (const s of [0, 22]) {
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(x + s, y - 7, 7, 0, 7);
    c.stroke();
    c.strokeStyle = 'rgba(200,205,220,.35)';
    c.lineWidth = 0.5;
    for (let i = 0; i < 4; i++) line(c, 'rgba(200,205,220,.35)', 0.5, x + s - Math.cos(i * 0.8) * 6, y - 7 - Math.sin(i * 0.8) * 6, x + s + Math.cos(i * 0.8) * 6, y - 7 + Math.sin(i * 0.8) * 6);
  }
  line(c, color, 1.9, x, y - 7, x + 7, y - 16, x + 19, y - 16, x + 10, y - 7, x, y - 7);
  line(c, color, 1.9, x + 7, y - 17, x + 10, y - 7);
  line(c, color, 1.9, x + 22, y - 7, x + 18.5, y - 19);
  line(c, INK, 2, x + 16, y - 20, x + 21, y - 20);
  line(c, INK, 2.4, x + 4, y - 18.5, x + 10, y - 18.5);
};

/** Each painter draws from the footprint's north-west ground corner. */
export const PAINT = {
  tree(c, { w, d, o }) {
    const r = rng(o.v * 31 + 5);
    const x = w / 2;
    const base = d / 2 + 6;
    c.beginPath();
    c.moveTo(x - 6, base);
    c.quadraticCurveTo(x - 2.6, base - 20, x - 4, base - 46);
    c.lineTo(x + 4, base - 46);
    c.quadraticCurveTo(x + 2.6, base - 20, x + 7, base);
    c.closePath();
    c.fillStyle = '#5a4340';
    c.fill();
    line(c, '#836454', 1.6, x - 2.4, base - 6, x - 1.6, base - 40);
    line(c, '#5a4340', 3, x, base - 34, x + 16, base - 56);
    line(c, '#5a4340', 3, x, base - 30, x - 15, base - 54);
    const blobs = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + r() * 0.5;
      const q = i < 8 ? 1 : 0.35;
      blobs.push([x + Math.cos(a) * 25 * q, base - 68 + Math.sin(a) * 18 * q, r.range(14, 19)]);
    }
    blobs.sort((a, b) => b[1] - a[1]);
    for (const [bx, by, br] of blobs) dot(c, '#173430', bx, by + 5, br + 1, br);
    for (const [bx, by, br] of blobs) {
      dot(c, '#275240', bx, by, br, br * 0.92);
      leaves(c, r, bx - br, by - br, br * 2, br * 1.8, 46, GREEN.slice(1, 4), 3.4);
    }
    for (const [bx, by, br] of blobs) leaves(c, r, bx - br * 0.8, by - br * 1.05, br * 1.3, br * 0.9, 20, GREEN.slice(3), 3);
  },
  hedge(c, { w, d, h, o }) {
    const r = rng(o.key + 3);
    rr(c, 0, d - h, w, h, 5);
    c.fillStyle = vgrad(c, d - h, d, '#2d5a45', '#14302d');
    c.fill();
    rr(c, 0, -h, w, d, 6);
    c.fillStyle = '#356b4c';
    c.fill();
    leaves(c, r, 1, d - h - 2, w - 2, h - 2, w * 1.3, GREEN.slice(0, 3), 3);
    leaves(c, r, 0, -h - 1, w, d, w * 1.9, GREEN.slice(2), 3);
    for (let i = 0; i < 7; i++) dot(c, '#f0dfc8', r() * w, -h + r() * d, 1.1);
  },
  lamp(c, { w, d, h }) {
    const x = w / 2;
    box(c, x - 4, d / 2 - 3, 0, 8, 6, 5, '#4a5272');
    line(c, '#2c3352', 3.6, x, d / 2, x, d / 2 - h + 12);
    line(c, '#6f789c', 1.1, x - 0.9, d / 2 - 4, x - 0.9, d / 2 - h + 12);
    c.beginPath();
    c.moveTo(x - 4, d / 2 - h + 14);
    c.lineTo(x - 7, d / 2 - h + 1);
    c.lineTo(x + 7, d / 2 - h + 1);
    c.lineTo(x + 4, d / 2 - h + 14);
    c.closePath();
    c.fillStyle = '#ffdf9e';
    c.fill();
    line(c, '#2c3352', 1, x, d / 2 - h + 1, x, d / 2 - h + 14);
    box(c, x - 8, d / 2 - 3, h - 3, 16, 5, 3, '#39426a');
  },
  bench(c, { w, d }) {
    for (const x of [5, w - 9]) box(c, x, 4, 0, 4, d - 6, 9, '#39426a');
    for (let i = 0; i < 3; i++) box(c, 0, 5 + i * 4.2, 9, w, 3.6, 1.8, '#b07a4c');
    for (let i = 0; i < 2; i++) box(c, 0, 1, 14 + i * 4.5, w, 1.6, 3.4, '#b98554');
  },
  bikes(c, { w, d }) {
    bike(c, 8, d - 8, '#c9553f');
    bike(c, 46, d - 7, '#4d8a88');
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = '#8e98b6';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(8 + i * 22, d);
      c.lineTo(8 + i * 22, d - 14);
      c.arc(13 + i * 22, d - 14, 5, Math.PI, 0);
      c.lineTo(18 + i * 22, d);
      c.stroke();
    }
    bike(c, 28, d + 1, '#d9a441');
  },
  bin(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#3f6f66', { r: 3 });
    dot(c, INK, w / 2, d / 2 - h, 6, 4);
    fill(c, '#e9dfca', w / 2 - 4, d - h + 9, 8, 8);
  },
  noticeboard(c, { w, d, h }) {
    for (const x of [3, w - 7]) box(c, x, 3, 0, 4, 4, h - 6, '#6d4a38');
    box(c, 0, 2, 13, w, 5, h - 15, '#6d4a38');
    fill(c, '#c79a68', 3, d - h + 3, w - 6, 24);
    const r = rng(6);
    for (let i = 0; i < 11; i++) {
      const px = 5 + r() * (w - 20);
      const py = d - h + 4 + r() * 13;
      fill(c, r.pick([CREAM, '#f4eee0', '#d9a441', '#8fb7c4', '#e9b7a0']), px, py, r.range(7, 12), r.range(7, 10));
      dot(c, '#c9553f', px + 4, py + 1, 0.8);
    }
    box(c, -3, 0, h - 3, w + 6, 10, 3, '#834f3c');
  },
  bollard(c, { w, d, h }) {
    box(c, 1, 1, 0, w - 2, d - 2, h, '#4a5272', { r: 2.5 });
    fill(c, '#ffdf9e', 1.5, d - h + 2, w - 3, 2.6);
  },

  panelH(c, { w, d, h, o }) {
    const b = BOOTHS[o.art];
    box(c, 0, 0, 0, w, d, h, '#dcd3c0');
    const fy = d - h;
    fill(c, vgrad(c, fy, fy + h, b.bg, shade(b.bg, -0.25)), 3, fy + 2, w - 6, h - 6);
    text(c, b.name, 10, fy + 21, 20, b.ink, { spacing: 0.4 });
    text(c, b.sub, 10.5, fy + 29, 5.6, alpha(b.ink, 0.85), { font: '"IBM Plex Sans Condensed"', weight: 500 });
    c.save();
    c.beginPath();
    c.rect(3, fy + 2, w - 6, h - 6);
    c.clip();
    boothMotif[o.art](c, w - 30, fy + 18, b.ink);
    c.restore();
    // clip-on lights along the top rail
    for (const x of [34, w / 2 + 6, w - 22]) {
      line(c, INK, 1.4, x, fy - 1, x, fy - 6);
      rr(c, x - 4, fy - 8, 8, 4, 1.5);
      c.fillStyle = INK;
      c.fill();
    }
  },
  panelV(c, { w, d, h, o }) {
    const b = BOOTHS[o.art];
    box(c, 0, 0, 0, w, d, h, mix(b.bg, '#dcd3c0', 0.35));
  },
  plinth(c, { w, d, h, o }) {
    const { ty } = box(c, 0, 0, 0, w, d, h, '#ddd5c4');
    const taken = o.item === 'gone';
    fill(c, '#f5eedf', w / 2 - 8, d - h + 6, 16, 7);
    fill(c, '#4a5272', w / 2 - 6, d - h + 7.6, 10, 1);
    fill(c, '#4a5272', w / 2 - 6, d - h + 9.8, 7, 1);
    if (taken) fill(c, '#ff5a36', 0, d - 3, w, 1.6);
    ITEMS[o.item](c, w / 2, ty + d / 2 + 3);
  },
  desk(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#b5804f');
    fill(c, '#2f6b70', 5, d - h + 4, w - 10, h - 8);
    text(c, 'REGISTRATION', w / 2, d - h + 16, 10.5, '#f3ead6', { align: 'center', spacing: 1 });
    const y = -h;
    fill(c, '#f4eee0', 10, y + 6, 13, 10);
    fill(c, '#f4eee0', 26, y + 5, 13, 10);
    for (let i = 0; i < 9; i++) fill(c, ['#c9553f', '#d9a441', '#4d8a88'][i % 3], 48 + (i % 5) * 6, y + 6 + Math.floor(i / 5) * 7, 4.4, 5);
    pot(c, w - 14, y + 13, 9, 8, '#c9553f');
    for (let i = 0; i < 4; i++) line(c, '#39426a', 1, w - 14, y + 6, w - 19 + i * 3.4, y - 3);
  },
  avdesk(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#4a5272');
    const y = -h;
    rr(c, 5, y + 12, 33, 12, 1.5);
    c.fillStyle = INK;
    c.fill();
    for (let i = 0; i < 8; i++) {
      line(c, '#59628c', 1, 8.5 + i * 3.8, y + 14, 8.5 + i * 3.8, y + 22);
      fill(c, i % 3 ? CREAM : '#ff7a55', 7.4 + i * 3.8, y + 15 + ((i * 5) % 6), 2.4, 2);
    }
    box(c, 40, 4, h, 19, 3, 14, INK);
    fill(c, '#8fd8ff', 41.5, y - 6, 16, 10.5);
    for (let i = 0; i < 6; i++) fill(c, '#2a5d7c', 43 + i * 2.4, y + 3 - ((i * 7) % 6), 1.5, 1 + ((i * 7) % 6));
    for (let i = 0; i < 3; i++) dot(c, ['#7fe8bd', '#ffb65c', '#ff5a36'][i], 8 + i * 5, d - h + 6, 1.2);
  },
  planter(c, { w, d, h, o }) {
    const r = rng(o.key + 9);
    box(c, 0, 0, 0, w, d, h, '#c9bfae');
    fill(c, '#3a2a2a', 3, -h + 3, w - 6, d - 6);
    for (let i = 0; i < w / 4.5; i++) frond(c, 6 + r() * (w - 12), -h + d / 2 + r.range(-3, 3), -Math.PI / 2 + r.range(-1.3, 1.3), r.range(9, 17), r.pick(GREEN.slice(1, 5)));
  },
  pot(c, { w, d, o }) {
    const r = rng(o.key + 2);
    pot(c, w / 2, d, 20, 17, '#c9bfae');
    for (let i = 0; i < 13; i++) frond(c, w / 2, d - 17, -Math.PI / 2 + (i - 6) * 0.27 + r.range(-0.1, 0.1), r.range(17, 27), GREEN[1 + (i % 4)]);
  },
  banner(c, { w, d, h, o }) {
    box(c, 2, 1, 0, w - 4, d - 2, 4, '#59628c');
    const bg = o.v === 1 ? '#c9553f' : '#d9a441';
    fill(c, vgrad(c, d - h, d - 4, bg, shade(bg, -0.3)), 1, d - h, w - 2, h - 4);
    fill(c, '#8e98b6', 0, d - h - 1.5, w, 2);
    text(c, '26', w / 2, d - h + 22, 21, '#f6ecd6', { align: 'center' });
    for (let i = 0; i < 3; i++) fill(c, alpha('#f6ecd6', 0.8), 6, d - h + 29 + i * 4, 18 - i * 4, 1.6);
  },
  cabinet(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#7d879c');
    const fy = d - h;
    c.strokeStyle = 'rgba(20,26,48,.6)';
    c.lineWidth = 0.9;
    c.strokeRect(3, fy + 3, w - 6, h - 8);
    for (let i = 0; i < 4; i++) fill(c, 'rgba(20,26,48,.6)', 7, fy + h - 17 + i * 2.6, w - 14, 1.2);
    rr(c, 6, fy + 7, w - 12, 11, 1.5);
    c.fillStyle = INK;
    c.fill();
    for (let i = 0; i < 5; i++) dot(c, i === 3 ? '#ff5a36' : '#8fd8ff', 9 + i * 3.1, fy + 10.4, 1);
    fill(c, '#7fe8bd', 8.5, fy + 13.6, 9, 1.6);
    line(c, INK, 3, w / 2, -h + 4, w / 2, -h - 7);
  },
  lockers(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#5a8688');
    const fy = d - h;
    const n = 3;
    const lw = (w - 4) / n;
    for (let i = 0; i < n; i++) {
      const x = 2 + i * lw;
      rr(c, x + 0.8, fy + 3, lw - 1.6, h - 7, 1.2);
      c.fillStyle = vgrad(c, fy, fy + h, i === 1 ? '#78a6a2' : '#6b9894', '#41676c');
      c.fill();
      for (let j = 0; j < 3; j++) fill(c, '#233f4a', x + 4.5, fy + 7 + j * 2.8, lw - 9, 1.3);
      fill(c, '#d7c9a6', x + lw - 5, fy + 22, 1.8, 5);
    }
    fill(c, '#d9a441', 2 + 5, fy + 30, 6, 6); // sticker
    dot(c, '#c9553f', 2 + lw * 2 + 8, fy + 33, 3.2);
  },
  crates(c, { w, d }) {
    box(c, 0, 6, 0, 30, 26, 22, '#b5804f');
    box(c, 28, 10, 0, 18, 22, 17, '#8f6a4c');
    box(c, 3, 8, 22, 23, 20, 18, '#c79260');
    for (const [x, y, ww, hh] of [[0, 10, 30, 22], [3, -12, 23, 18]]) {
      line(c, 'rgba(70,42,36,.6)', 1.2, x + 2, y + 2, x + ww - 2, y + hh - 2);
      line(c, 'rgba(70,42,36,.6)', 1.2, x + 2, y + hh - 2, x + ww - 2, y + 2);
    }
    fill(c, '#ff5a36', 31, d - 12, 12, 4);
  },
  boxes(c) {
    box(c, 0, 2, 0, 24, 22, 18, '#c79a68');
    box(c, 23, 6, 0, 20, 20, 13, '#b88a5a');
    fill(c, '#e8d3a8', 10, -16, 4, 22);
  },
  mop(c, { w, d }) {
    c.beginPath();
    c.moveTo(3, d - 12);
    c.lineTo(w - 3, d - 12);
    c.lineTo(w - 5, d);
    c.lineTo(5, d);
    c.closePath();
    c.fillStyle = '#d9a441';
    c.fill();
    dot(c, '#4c5a7c', w / 2, d - 12, 8, 3);
    line(c, '#b98554', 2, w / 2 + 2, d - 12, w / 2 + 8, d - 42);
  },
  stool(c, { w, d, h }) {
    for (const x of [3, w - 3]) line(c, '#39426a', 1.6, x, d - 1, w / 2 + (x - w / 2) * 0.6, d - h);
    dot(c, '#8a4034', w / 2, d - h + 1.4, 7.6, 4.6);
    dot(c, '#c9553f', w / 2, d - h, 7.6, 4.4);
  },

  trophy(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#7a5238');
    const fy = d - h;
    fill(c, '#2c3658', 4, fy + 4, w - 8, h - 14);
    fill(c, '#a9c2d8', 4, fy + 18, w - 8, 1.2);
    const r = rng(4);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 6; i++) {
        const x = 11 + i * 13;
        const y = fy + 17 + j * 14;
        if ((i + j * 3) % 4 === 2) { fill(c, '#ff5a36', x - 3, y - 2, 6, 1.8); continue; }
        fill(c, '#6d4a38', x - 2.6, y - 2, 5.2, 2);
        const col = r.pick(['#e3b54a', '#d8d6d0', '#c98a54']);
        fill(c, col, x - 0.8, y - 5, 1.6, 3);
        dot(c, col, x, y - 7, 3, 2.8);
      }
    }
    c.globalAlpha = 0.18;
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(14, fy + 4); c.lineTo(26, fy + 4); c.lineTo(12, fy + 32); c.lineTo(4, fy + 32); c.lineTo(4, fy + 24);
    c.fill();
    c.globalAlpha = 1;
  },
  vending(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#3e6aa0');
    const fy = d - h;
    fill(c, '#dff2ff', 4, fy + 5, 23, h - 19);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) fill(c, ['#c9553f', '#d9a441', '#4f7f56', '#7a5b8c', '#3d7f93'][(i * 3 + j * 2) % 5], 6 + i * 5.2, fy + 7 + j * 8.4, 4, 6);
      fill(c, '#8fa4b8', 4, fy + 13.4 + j * 8.4, 23, 1);
    }
    fill(c, INK, 30, fy + 8, 6.5, 9);
    fill(c, '#7fe8bd', 31, fy + 9, 4.5, 2);
    fill(c, INK, 6, fy + h - 10, 19, 5);
  },
  chairs(c, { w, d }) {
    const n = 5;
    const cw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * cw + 1.5;
      const ww = cw - 3;
      box(c, x, 2, 6, ww, 9, 3.4, '#b05a4c', { r: 2 });
      rr(c, x, d - 22, ww, 16, 3);
      c.fillStyle = vgrad(c, d - 22, d - 6, '#a24c43', '#5f2f3c');
      c.fill();
      line(c, '#cf8168', 1.1, x + 2.5, d - 21.4, x + ww - 2.5, d - 21.4);
      fill(c, INK, x + 3, d - 6, 2, 5);
      fill(c, INK, x + ww - 5, d - 6, 2, 5);
    }
  },
  rack(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#333b60');
    const fy = d - h;
    for (let j = 0; j < 7; j++) {
      rr(c, 3, fy + 3 + j * 7, w - 6, 5.6, 1);
      c.fillStyle = '#171c34';
      c.fill();
      for (let i = 0; i < 6; i++) dot(c, (i * 5 + j * 3) % 7 < 3 ? '#ff7a55' : '#8a4538', 7 + i * 3, fy + 5.8 + j * 7, 0.9);
      fill(c, '#59628c', w - 14, fy + 5 + j * 7, 8, 1.3);
    }
  },
  screen(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#1c2138');
    const fy = d - h;
    fill(c, vgrad(c, fy + 4, fy + h - 8, '#5c1d17', '#2c1020'), 5, fy + 5, w - 10, h - 14);
    for (let i = 0; i < 26; i++) fill(c, 'rgba(255,120,80,.1)', 5, fy + 6 + i * 3, w - 10, 1);
    // FORGE X's mark: an anvil-flat X inside a ring
    const x = w / 2;
    const y = fy + h / 2 - 8;
    c.strokeStyle = '#ff7a55';
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(x, y, 22, 0, 7);
    c.stroke();
    c.lineCap = 'butt';
    line(c, '#ffd9c2', 5, x - 11, y - 11, x + 11, y + 11);
    line(c, '#ffd9c2', 5, x + 11, y - 11, x - 11, y + 11);
    text(c, 'FORGE X', 18, fy + 24, 17, '#ffb79c', { spacing: 1 });
    text(c, 'NOTHING IS LOST', 18, fy + 33, 7, '#d9765a', { font: '"IBM Plex Mono"', weight: 500 });
    for (let i = 0; i < 9; i++) {
      fill(c, '#d9765a', w - 84, fy + 16 + i * 5, 12 + ((i * 37) % 48), 1.8);
      fill(c, '#ffb79c', w - 20, fy + 16 + i * 5, 5, 1.8);
    }
    fill(c, '#7a2f24', 18, fy + h - 18, w - 36, 2.4);
    fill(c, '#ffb79c', 18, fy + h - 18, (w - 36) * 0.82, 2.4);
  },
  terminal(c, { w, d, h }) {
    box(c, 4, 3, 0, w - 8, d - 4, h - 6, '#333b60');
    box(c, 0, 0, h - 6, w, d, 5, '#59628c');
    c.beginPath();
    c.moveTo(4, -h + 14); c.lineTo(w - 4, -h + 14); c.lineTo(w - 6, -h - 3); c.lineTo(6, -h - 3);
    c.closePath();
    c.fillStyle = '#ff8a64';
    c.fill();
    for (let i = 0; i < 4; i++) fill(c, '#6b2218', 9, -h + 1 + i * 3, 8 + ((i * 5) % 9), 1.2);
    fill(c, '#aeb6d2', 7, -h + 16, w - 14, 4);
  },
  shelf(c, { w, d, h, o }) {
    const r = rng(o.v * 17);
    box(c, 0, 0, 0, w, d, h, '#59648f');
    const fy = d - h;
    fill(c, '#1f2644', 3, fy + 3, w - 6, h - 6);
    for (let j = 0; j < 3; j++) {
      const y = fy + 18 + j * 16;
      for (let i = 0; i < 5; i++) {
        const x = 12 + i * 18;
        const k = r();
        const col = r.pick(['#c9553f', '#d9a441', '#4d8a88', '#e9dfca', '#7a5b8c', '#4f7f56', '#c79a68']);
        if (k < 0.35) fill(c, col, x - 6, y - 10, 12, 10);
        else if (k < 0.6) { dot(c, col, x, y - 5, 5); dot(c, shade(col, 0.3), x - 1.5, y - 6.5, 1.8); }
        else if (k < 0.8) { fill(c, col, x - 5, y - 5, 10, 5); line(c, INK, 1.2, x, y - 5, x + 3, y - 11); }
        else { fill(c, col, x - 3, y - 12, 6, 12); fill(c, shade(col, 0.35), x - 1.5, y - 10, 3, 3); }
        fill(c, '#ff5a36', x - 4, y + 0.8, 8, 2.2);
      }
      fill(c, '#8e98b6', 2, y, w - 4, 1);
    }
    for (const x of [0, w - 3]) fill(c, '#7683ad', x, fy, 3, h);
  },
  trolley(c, { w, d, h, o }) {
    for (const x of [7, w - 7]) { dot(c, INK, x, d - 2, 3.4); dot(c, '#8e98b6', x, d - 2, 1.2); }
    box(c, 0, 0, 4, w, d, 3, '#8e98b6');
    box(c, 3, 3, 7, 20, 18, 14, '#c79a68');
    if (o.v === 1) box(c, 25, 5, 7, 20, 17, 10, '#b88a5a');
    else { dot(c, '#d9a441', 35, -2, 8, 9); dot(c, '#f2c768', 32, -5, 4); }
    fill(c, '#ff5a36', 7, 4, 11, 4);
    fill(c, '#ffd9c8', 8.5, 5.4, 7, 1);
    line(c, '#59628c', 2.4, w - 1, d - 4, w + 3, d - 26, w + 3, d - 32);
  },
  copier(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#cfd2d2');
    const fy = d - h;
    for (let i = 0; i < 2; i++) { fill(c, '#8e98a6', 3, fy + 11 + i * 8, w - 6, 6); fill(c, '#59628c', w / 2 - 5, fy + 13 + i * 8, 10, 1.6); }
    fill(c, '#39426a', 3, -h + 3, 23, 15);
    fill(c, '#7fe8bd', 29, -h + 5, 6, 4);
    for (let i = 0; i < 3; i++) fill(c, '#f6f2e6', 5 + i * 1.5, fy + 2 + i * 1.2, 19, 4);
    fill(c, '#ff5a36', 11, fy + 5, 10, 2);
  },
  sofa(c, { w, d, h }) {
    box(c, 0, 0, 0, w, 9, h, '#4d8a88', { r: 4 });
    box(c, 3, 8, 0, w - 6, d - 8, 11, '#5f9d98', { r: 3 });
    for (const x of [0, w - 9]) box(c, x, 4, 0, 9, d - 4, 16, '#458080', { r: 3 });
    line(c, '#2d5f64', 1, w / 2, -2, w / 2, d - 4);
    box(c, 12, 6, 12, 13, 5, 8, '#d9a441', { r: 2 });
  },
  cooler(c, { w, d, h }) {
    box(c, 1, 1, 0, w - 2, d - 2, 25, '#dfe3e2');
    rr(c, 3, d - h - 2, w - 6, 16, 4);
    c.fillStyle = '#8fc4e0';
    c.fill();
    fill(c, 'rgba(255,255,255,.5)', 5, d - h + 1, 2, 10);
    fill(c, '#c9553f', 4, d - 19, 3, 3);
    fill(c, '#3e6aa0', 9, d - 19, 3, 3);
  },
  breaker(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#8a8f86');
    const fy = d - h;
    c.strokeStyle = 'rgba(20,26,48,.65)';
    c.lineWidth = 0.9;
    c.strokeRect(3, fy + 3, w - 6, h - 8);
    line(c, 'rgba(20,26,48,.65)', 0.9, w / 2, fy + 3, w / 2, fy + h - 5);
    for (let i = 0; i < 7; i++) {
      c.save();
      c.beginPath();
      c.rect(4, fy + h - 12, w - 8, 5.5);
      c.clip();
      line(c, '#e6b23a', 3, i * 8, fy + h - 5, i * 8 + 6, fy + h - 14);
      c.restore();
    }
    c.beginPath();
    c.moveTo(w / 4 + 1, fy + 8);
    c.lineTo(w / 4 + 8, fy + 20);
    c.lineTo(w / 4 - 6, fy + 20);
    c.closePath();
    c.fillStyle = '#ffd23f';
    c.fill();
    line(c, INK, 1.6, w / 4 + 1.6, fy + 11, w / 4, fy + 15);
    line(c, INK, 1.6, w / 4, fy + 15, w / 4 + 2, fy + 15);
    line(c, INK, 1.6, w / 4 + 2, fy + 15, w / 4 + 0.6, fy + 18.6);
    for (let i = 0; i < 3; i++) dot(c, i ? '#4d3a36' : '#ff5a36', w * 0.62 + i * 5, fy + 10, 1.5);
    fill(c, INK, w / 2 + 3, fy + 16, 2, 8);
    line(c, INK, 3, w - 8, -h + 4, w - 8, -h - 8);
  },
  keysafe(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#6f7a98');
    const fy = d - h;
    fill(c, '#1f2644', 3, fy + 4, w - 6, 15);
    for (let i = 0; i < 8; i++) {
      const x = 6 + (i % 4) * 6;
      const y = fy + 6.5 + Math.floor(i / 4) * 6.5;
      line(c, i === 5 ? '#ffd9c8' : '#d9a441', 1.1, x, y, x, y + 3.6);
      dot(c, i === 5 ? '#ff7a55' : '#d9a441', x, y, 1.3);
    }
    fill(c, '#8fd8ff', 5, fy + 22, 13, 4.5);
    dot(c, '#171c30', w - 7, fy + 24, 3);
    line(c, '#cfd6ea', 1, w - 7, fy + 21.5, w - 7, fy + 26.5);
  },
  console(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#3f4a72');
    const y = -h;
    for (let k = 0; k < 4; k++) {
      const x = 10 + k * 34;
      rr(c, x, y + 4, 28, 10, 1.5);
      c.fillStyle = k === 1 ? '#a9d4ff' : '#4a72a8';
      c.fill();
      for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) fill(c, '#aeb9dc', x + 1 + i * 3, y + 17 + j * 3.6, 2.2, 2.2);
    }
    for (let i = 0; i < 12; i++) dot(c, ['#7fe8bd', '#ffb65c', '#ff5a36'][(i * 5) % 3], 12 + i * 11, d - h + 7, 1.1);
    for (let i = 0; i < 5; i++) fill(c, '#2a3156', 8 + i * 28, d - h + 11, 22, 10);
    pot(c, w - 8, y + 22, 7, 7, '#e9dfca');
  },
  monitors(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#1f2644');
    const fy = d - h;
    for (let i = 0; i < 10; i++) {
      const x = 8 + (i % 5) * 48;
      const y = fy + 5 + Math.floor(i / 5) * 25;
      const r = rng(i + 40);
      fill(c, '#0b1022', x - 1.5, y - 1.5, 45, 23.5);
      const red = i === 2;
      fill(c, vgrad(c, y, y + 20, red ? '#7a2a20' : '#6d8fb8', red ? '#3c1420' : '#3a5480'), x, y, 42, 20);
      if (red) {
        c.strokeStyle = '#ffb79c'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(x + 21, y + 10, 6.5, 0, 7); c.stroke();
        line(c, '#ffd9c2', 1.8, x + 18, y + 7, x + 24, y + 13); line(c, '#ffd9c2', 1.8, x + 24, y + 7, x + 18, y + 13);
      } else {
        // tiny empty corridors, one per camera
        c.fillStyle = 'rgba(16,26,54,.55)';
        c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x + 15, y + 8); c.lineTo(x + 27, y + 8); c.lineTo(x + 42, y + 20); c.fill();
        for (let k = 0; k < 2; k++) fill(c, 'rgba(225,238,255,.6)', x + 4 + r() * 32, y + 5 + r() * 9, r.range(2, 6), r.range(2, 5));
        fill(c, '#e4efff', x + 2, y + 2, 9, 1.2);
        if (i === 7) fill(c, '#0b1022', x, y, 42, 20);
      }
      for (let k = 0; k < 7; k++) fill(c, 'rgba(10,16,34,.14)', x, y + k * 3, 42, 1);
    }
    fill(c, '#ffb65c', 8, fy + h - 11, 4, 2);
  },
  labbench(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, h, '#d5dedb');
    fill(c, '#3f97a0', 2, d - h + 4, w - 4, 2);
    for (let i = 0; i < 4; i++) { fill(c, '#a9bab9', 4 + i * 30, d - h + 9, 26, h - 13); fill(c, '#5d7478', 12 + i * 30, d - h + 12, 10, 1.6); }
    const y = -h;
    const screen = (x, col) => {
      box(c, x, y + h - 22, h, 24, 3, 15, '#1b2238');
      fill(c, vgrad(c, y - 13, y - 2, col, shade(col, -0.4)), x + 1.5, y - 10, 21, 11);
      for (let k = 0; k < 3; k++) fill(c, '#f2fbf7', x + 4, y - 8 + k * 2.8, 7 + ((k * 5 + x) % 9), 0.9);
      fill(c, '#8f9db0', x + 2, y + 12, 20, 5);
    };
    screen(8, '#5fb6c4');
    screen(o.v === 2 ? 92 : 76, '#6f9fd8');
    if (o.v !== 2) {
      for (const [i, col] of [[0, '#d9a441'], [1, '#c9553f'], [2, '#7fe8bd']]) { // flasks
        dot(c, alpha(col, 0.9), 46 + i * 9, y + 12, 3.8, 3.4);
        line(c, '#eef6f4', 1.6, 46 + i * 9, y + 8, 46 + i * 9, y + 2);
      }
      pot(c, 112, y + 20, 7, 7, '#e9dfca');
    } else {
      box(c, 42, 6, h, 36, 14, 5, '#c79a68');
      for (let i = 0; i < 4; i++) dot(c, ['#c9553f', '#39426a', '#d9a441', '#4d8a88'][i], 48 + i * 8, y + 8, 2.6, 2);
    }
  },
  labdesk(c, { w, d, h, o }) {
    for (const x of [2, w - 6]) box(c, x, 2, 0, 4, d - 3, h - 3, '#8fa3a6');
    box(c, 0, 0, h - 3, w, d, 3, '#e3e9e5');
    const y = -h;
    box(c, 9, 3, h, 30, 3, 18, '#1b2238');
    const col = ['#5fb6c4', '#8fd0a8', '#e0a35a'][(o.v ?? 1) - 1];
    fill(c, vgrad(c, y - 12, y + 2, col, shade(col, -0.45)), 10.5, y - 10, 27, 14);
    for (let k = 0; k < 4; k++) fill(c, '#f2fbf7', 13, y - 8 + k * 2.7, 8 + ((k * 7) % 12), 0.9);
    fill(c, '#9aa7b8', 10, y + 13, 24, 6);
    pot(c, 48, y + 14, 6.5, 7, ['#c9553f', '#e9dfca', '#4d8a88'][(o.v ?? 1) - 1]);
    fill(c, '#f2d06a', 41, y + 18, 8, 6);
  },
  divider(c, { w, d, h }) {
    const fy = d - h;
    rr(c, 0, fy, w, h - 3, 2);
    c.fillStyle = vgrad(c, fy, fy + h, 'rgba(196,232,232,.94)', 'rgba(110,158,166,.94)');
    c.fill();
    for (let i = 0; i < 5; i++) line(c, 'rgba(255,255,255,.35)', 3, 8 + i * 25, fy + h - 6, 20 + i * 25, fy + 4);
    fill(c, 'rgba(255,255,255,.6)', 0, fy + 14, w, 5);
    for (const x of [0, w / 2 - 1.5, w - 3]) fill(c, '#5d7c82', x, fy - 2, 3, h + 2);
    fill(c, '#5d7c82', 0, fy - 2, w, 3);
    fill(c, '#5d7c82', 0, d - 4, w, 4);
  },
  fume(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#dfe6e2');
    const fy = d - h;
    fill(c, '#22343c', 5, fy + 7, w - 10, 30);
    fill(c, 'rgba(150,220,220,.35)', 5, fy + 7, w - 10, 15);
    fill(c, '#f7fbf8', 5, fy + 21, w - 10, 2);
    dot(c, '#d9a441', 16, fy + 32, 3.6); line(c, '#eef6f4', 1.4, 16, fy + 29, 16, fy + 25);
    fill(c, '#a9bab9', 5, fy + 42, w / 2 - 6, 14);
    fill(c, '#a9bab9', w / 2 + 1, fy + 42, w / 2 - 6, 14);
    fill(c, '#3f97a0', 5, fy + 2.5, w - 10, 2.4);
    for (const x of [w / 2 - 4, w / 2 + 2]) fill(c, '#5d7478', x, fy + 46, 2, 6);
  },
  dock(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#4a536e', { r: 4 });
    c.strokeStyle = '#ffb65c';
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(w / 2, d / 2 - h, 14, 8, 0, 0, 7); c.stroke();
    line(c, '#ffb65c', 2, w / 2 - 5, d / 2 - h, w / 2 + 5, d / 2 - h);
    fill(c, '#ff5a36', 4, d - h + 2.4, 8, 2);
  },
  chair(c, { w, d, h }) {
    line(c, '#20253a', 2, w / 2, d - 2, w / 2, d - 10);
    line(c, '#20253a', 1.6, 2, d - 1, w - 2, d - 1);
    dot(c, '#3f97a0', w / 2, d - 11, 7.4, 4.4);
    rr(c, 2, d - h - 3, w - 4, 10, 3);
    c.fillStyle = '#2f7a83';
    c.fill();
  },
  robotarm(c, { w, d, h }) {
    box(c, 4, 6, 0, w - 8, d - 8, 12, '#5d6580');
    dot(c, '#39426a', w / 2, 6, 10, 5);
    line(c, '#20253a', 9, w / 2, 4, w / 2 - 9, -18, w / 2 + 12, -30);
    line(c, '#e07a3f', 6.4, w / 2, 4, w / 2 - 9, -18, w / 2 + 12, -30);
    for (const [x, y] of [[w / 2, 4], [w / 2 - 9, -18], [w / 2 + 12, -30]]) dot(c, '#20253a', x, y, 3.2);
    line(c, '#b9c2d0', 2, w / 2 + 12, -30, w / 2 + 18, -24);
    line(c, '#b9c2d0', 2, w / 2 + 12, -30, w / 2 + 20, -31);
  },
  workbench(c, { w, d, h, o }) {
    for (const x of [4, w - 10]) box(c, x, 3, 0, 6, d - 5, h - 4, '#8a5c38');
    fill(c, '#6b4529', 10, d - 12, w - 20, 3);
    box(c, 0, 0, h - 4, w, d, 4, '#c99660');
    const y = -h;
    fill(c, '#4f8a6c', 6, y + 6, 34, 16); // cutting mat
    for (let i = 1; i < 4; i++) line(c, 'rgba(230,245,225,.5)', 0.6, 6 + i * 8.5, y + 6, 6 + i * 8.5, y + 22);
    if (o.v === 1) ITEMS.rover(c, 24, y + 14);
    else if (o.v === 2) ITEMS.buoy(c, 24, y + 14);
    else ITEMS.braille(c, 24, y + 14);
    for (let i = 0; i < 5; i++) line(c, ['#c9553f', '#39426a', '#d9a441', '#4d8a88', '#7a5b8c'][i], 1.4, 52 + i * 3, y + 8 + (i % 2) * 2, 60 + i * 5, y + 19 - (i % 3) * 3);
    box(c, 86, 4, h, 18, 14, 9, o.v === 2 ? '#7a5b8c' : '#c9553f');
    fill(c, '#ff5a36', 70, y + 14, 12, 4);
    fill(c, '#ffd9c8', 72, y + 15.4, 7, 1);
  },
  printer(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, 6, '#39426a');
    for (const x of [1, w - 4]) box(c, x, 8, 6, 3, 4, h - 8, '#59628c');
    fill(c, '#59628c', 1, -h + 11, w - 2, 3);
    box(c, w / 2 - 3, 8, h - 9, 7, 5, 6, '#e07a3f');
    dot(c, '#7fe8bd', w / 2, 8, 6, 3.4);
    dot(c, '#b5ffe0', w / 2, 5, 4, 2.6);
  },
  worklamp(c, { w, d, h, o }) {
    for (const x of [1, w - 1]) line(c, '#39426a', 2, w / 2, d - 16, x, d - 1);
    line(c, '#39426a', 2.6, w / 2, d - 4, w / 2, d - h + 8);
    box(c, w / 2 - 12, d / 2 - 3, h - 14, 24, 5, 13, '#d9a441');
    fill(c, '#f6efdc', w / 2 - 10, d / 2 + 3 - h + 2, 20, 9);
    text(c, o.name, w / 2, d / 2 + 2 - h + 10, 9, '#20253a', { align: 'center' });
  },
  switchbox(c, { w, d, h, o }) {
    line(c, '#39426a', 3, w / 2, d - 1, w / 2, d - h + 14);
    box(c, 0, 1, h - 17, w, d - 4, 17, '#e0552f');
    fill(c, '#f6efdc', 2.5, d - h + 1, w - 5, 7);
    text(c, String(o.n), w / 2, d - h + 7.4, 8.5, '#20253a', { align: 'center' });
    line(c, '#20253a', 2.4, w / 2, d - h + 13, w / 2 + 3, d - h + 9.6);
  },
  barrier(c, { w, d, h }) {
    for (const x of [8, w - 14]) box(c, x, 2, 0, 6, d - 3, h - 8, '#39426a');
    box(c, 0, 1, h - 15, w, d - 3, 14, '#dfe2ea');
    c.save();
    c.beginPath(); c.rect(1, d - h + 1, w - 2, 12); c.clip();
    for (let i = -1; i < 9; i++) {
      c.beginPath();
      c.moveTo(i * 14, d - h + 14); c.lineTo(i * 14 + 7, d - h + 14); c.lineTo(i * 14 + 17, d - h); c.lineTo(i * 14 + 10, d - h);
      c.fillStyle = '#c2482e'; c.fill();
    }
    c.restore();
  },
  pillar(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#707892');
    const fy = d - h;
    fill(c, '#c2482e', 0, fy + 22, w, 3);
    fill(c, '#4c5268', 0, fy + h - 11, w, 11);
    fill(c, '#1b2238', 7, fy + 30, w - 14, 12);
    fill(c, '#ff8f70', 9, fy + 33, w - 20, 1.6);
    fill(c, '#ff8f70', 9, fy + 37, w - 23, 1.6);
  },
  generator(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#4f7a66', { r: 4 });
    const fy = d - h;
    for (let i = 0; i < 8; i++) fill(c, '#223a32', 8 + i * 6, fy + 10, 3, 28);
    dot(c, '#d8ded0', w - 20, fy + 18, 9); dot(c, '#20253a', w - 20, fy + 18, 7);
    line(c, '#ffd23f', 1.6, w - 20, fy + 18, w - 16, fy + 13);
    fill(c, '#e6b23a', w - 30, fy + 33, 20, 5);
    box(c, 16, 8, h, 18, 14, 10, '#3c5f50');
    c.strokeStyle = 'rgba(240,250,230,.35)'; c.lineWidth = 1; c.strokeRect(44, -h + 8, 34, 24);
  },
  transformer(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h - 12, '#8c8f88');
    const fy = d - h + 12;
    for (let i = 0; i < 6; i++) fill(c, '#5a5f5c', 4 + i * 7, fy + 4, 4, h - 22);
    for (const x of [10, 23, 36]) {
      for (let k = 0; k < 3; k++) dot(c, k % 2 ? '#e8e2d2' : '#b5543c', x, 12 - h + 4 - k * 4, 4.4 - k * 0.7, 2.6);
      line(c, '#20253a', 1.4, x, 12 - h - 6, x, 12 - h - 12);
    }
    c.beginPath(); c.moveTo(w / 2, fy + 12); c.lineTo(w / 2 + 8, fy + 26); c.lineTo(w / 2 - 8, fy + 26); c.closePath();
    c.fillStyle = '#ffd23f'; c.fill();
  },
  switchgear(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#8a352a');
    const fy = d - h;
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = 'rgba(40,10,8,.7)'; c.lineWidth = 1; c.strokeRect(3 + i * 31, fy + 3, 28, h - 8);
      dot(c, '#f0e6d0', 17 + i * 31, fy + 14, 7); line(c, '#8a352a', 1.4, 17 + i * 31, fy + 14, 13 + i * 31, fy + 10);
      fill(c, '#20253a', 13 + i * 31, fy + 26, 8, 14); fill(c, '#e6b23a', 15 + i * 31, fy + 28, 4, 5);
      dot(c, '#ff8f70', 26 + i * 31, fy + 45, 1.6);
    }
  },
  bigcrate(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#a8794e');
    const fy = d - h;
    for (let i = 1; i < 4; i++) line(c, 'rgba(60,36,24,.6)', 1.1, (w * i) / 4, fy + 4, (w * i) / 4, fy + h - 4);
    c.strokeStyle = '#7a5234'; c.lineWidth = 4; c.strokeRect(3, fy + 3, w - 6, h - 6);
    fill(c, '#17192c', w / 2 - 9, fy + 10, 18, h - 16); // a board is missing
    fill(c, '#ff5a36', 6, fy + h - 14, 12, 4);
  },
  pallet(c, { w, d, h, o }) {
    box(c, 0, 0, 0, w, d, 5, '#8f6a4c');
    const r = rng(o.v * 31);
    for (let i = 0; i < 3; i++) box(c, 3 + i * 19, 6, 5, 18, d - 10, r.range(12, 20), r.pick(['#c79a68', '#4d8a88', '#7a5b8c', '#c2583f', '#e9dfca']));
    rr(c, 1, -19, w - 2, d + 12, 4); // shrink wrap
    c.fillStyle = 'rgba(214,232,240,.3)'; c.fill();
    for (let i = 0; i < 4; i++) line(c, 'rgba(255,255,255,.5)', 1, 6 + i * 14, -14, 12 + i * 14, d - 10);
    fill(c, '#ff5a36', w / 2 - 9, d - 16, 18, 6); fill(c, '#ffd9c8', w / 2 - 7, d - 14, 12, 1);
  },
  mast(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, 10, '#4a4468');
    for (const s of [-1, 1]) line(c, '#8b86ac', 2.4, w / 2 + s * 9, d - 12, w / 2 + s * 2, d - h + 6);
    for (let i = 0; i < 5; i++) line(c, '#8b86ac', 1.4, w / 2 - 8 + i * 1.3, d - 20 - i * 12, w / 2 + 7 - i * 1.3, d - 28 - i * 12);
    dot(c, '#d8d3ea', w / 2 - 2, d - h + 10, 12, 9); dot(c, '#9089b4', w / 2, d - h + 10, 8, 6);
    dot(c, '#ff5a36', w / 2, d - h - 2, 2.4);
  },
  transmitter(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#5d5087');
    const fy = d - h;
    const y = -h;
    rr(c, 10, y + 3, 46, 14, 2); c.fillStyle = '#120d22'; c.fill();
    c.strokeStyle = '#d9ccff'; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i <= 40; i++) c.lineTo(13 + i, y + 10 + Math.sin(i * 0.6) * 4.4);
    c.stroke();
    for (let i = 0; i < 8; i++) { fill(c, '#241e3c', 66 + i * 6.6, y + 4, 2.4, 15); fill(c, '#ff8f70', 64.8 + i * 6.6, y + 6 + ((i * 5) % 9), 5, 3); }
    for (let i = 0; i < 6; i++) { dot(c, '#241e3c', 14 + i * 19, fy + 14, 5); line(c, '#d9ccff', 1.2, 14 + i * 19, fy + 14, 16 + i * 19, fy + 10.6); }
  },
  tapes(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#463d68');
    const fy = d - h;
    for (const x of [14, w - 14]) {
      dot(c, '#d8d3ea', x, fy + 17, 9); dot(c, '#6b4a34', x, fy + 17, 7); dot(c, '#d8d3ea', x, fy + 17, 2.4);
    }
    fill(c, '#241e3c', 6, fy + 31, w - 12, 8);
    for (let i = 0; i < 5; i++) fill(c, i === 1 ? '#ff8f70' : '#8b86ac', 8 + i * 7, fy + 44, 5, 4);
  },
  cot(c, { w, d, h }) {
    for (const [x, y] of [[3, d - 2], [w - 5, d - 2]]) line(c, '#39426a', 2.6, x, y, x, y - 7);
    box(c, 0, 0, 6, w, d, h - 8, '#dfe2ea', { r: 4 });
    rr(c, 22, -h + 2, w - 23, d - 1, 4); c.fillStyle = '#4d7a88'; c.fill();
    for (let i = 0; i < 3; i++) line(c, 'rgba(20,40,60,.3)', 1.2, 34 + i * 14, -h + 4, 30 + i * 14, d - h + 2);
    rr(c, 3, -h + 4, 17, d - 9, 5); c.fillStyle = '#fbf8ef'; c.fill();
  },
  recdesk(c, { w, d, h }) {
    box(c, 0, 0, 0, w, d, h, '#8a6a44');
    const fy = d - h;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      fill(c, '#a98658', 3 + i * 14.4, fy + 3 + j * 10, 12.4, 8.4);
      fill(c, '#efe6cf', 5.6 + i * 14.4, fy + 4.6 + j * 10, 7, 2.6);
    }
    const y = -h;
    box(c, 6, 2, h, 24, 4, 15, '#3b3221');
    fill(c, '#e6b96a', 8, y - 8, 20, 11);
    for (let k = 0; k < 3; k++) fill(c, '#4a3716', 10, y - 6 + k * 3, 8 + ((k * 5) % 8), 1);
    for (let i = 0; i < 4; i++) { c.save(); c.translate(44, y + 12); c.rotate(-0.4 + i * 0.25); fill(c, '#f8f2e2', -6, -4, 12, 8); fill(c, '#c2583f', -6, -4, 12, 1.4); c.restore(); }
  },
  mine(c, { w, d, h }) {
    // a half-finished desk lamp robot: the thing all this is for
    box(c, 0, 0, 0, w, d, h, '#c79a68');
    const y = -h + d / 2 + 4;
    dot(c, 'rgba(244,238,224,.75)', w / 2, y, 16, 7);
    box(c, w / 2 - 8, y - 5, 0, 16, 9, 5, '#e9dfca');
    line(c, '#4d8a88', 2.6, w / 2, y - 7, w / 2 - 6, y - 17, w / 2 + 4, y - 24);
    dot(c, '#c9553f', w / 2 + 7, y - 24, 6, 4.6);
    dot(c, '#ffe6a6', w / 2 + 9, y - 22.4, 3, 2.3);
    dot(c, '#39426a', w / 2 - 6, y - 17, 1.8);
    line(c, '#59628c', 1, w / 2 + 4, y - 4, w / 2 + 15, y - 1);
    fill(c, '#ff5a36', 6, d - h + 6, 20, 6);
    fill(c, '#ffd9c8', 8, d - h + 8, 14, 1);
    fill(c, '#f4eee0', 28, d - h + 6, 9, 7);
  },
  studydesk(c, { w, d, h }) {
    for (const x of [2, w - 6]) box(c, x, 2, 0, 4, d - 3, h - 3, '#6d4a38');
    box(c, 0, 0, h - 3, w, d, 3, '#b98554');
    const y = -h;
    box(c, 8, 3, h, 20, 3, 13, INK);
    fill(c, '#46588f', 9.5, y - 5, 17, 9.5);
    box(c, 8, 9, h, 20, 9, 1.2, '#8e98b6');
    pot(c, 36, y + 14, 6, 7, '#efe6d2');
    fill(c, '#f2d06a', 44, y + 9, 8, 8);
    fill(c, '#6b5a2a', 45.4, y + 11.4, 5, 0.9);
    fill(c, '#6b5a2a', 45.4, y + 13.6, 4, 0.9);
    line(c, '#f4eee0', 1, 33, y + 18, 40, y + 20, 50, y + 19);
  },
};

Object.assign(PAINT, ARCHIVE_PAINT);
Object.assign(ITEMS, ARCHIVE_ITEMS);

const PAD = 10;

/** Bakes every prop the level uses; identical props share one frame. */
export function bakeProps(atlas, level, scale) {
  for (const p of level.props) {
    const varied = ['hedge', 'planter', 'pot'].includes(p.t) ? p.key % 2 : '';
    p.frame = ['prop', p.t, p.v, p.art, p.item, p.name, p.n, p.w, p.d, varied].join('|');
    const pad = p.spec.pad ?? PAD;
    const top = Math.max(p.spec.h, 24) + pad + 8;
    if (p.taken) { // what it looks like once the item is in your pocket
      p.emptyFrame = `${p.frame}|taken`;
      atlas.add(p.emptyFrame, p.w + pad * 2, p.d + top + 4, pad, top, scale, (c) => PAINT[p.t](c, { w: p.w, d: p.d, h: p.spec.h, o: { ...p, item: p.then ?? 'none' } }));
    }
    if (atlas.frames.has(p.frame)) continue;
    atlas.add(p.frame, p.w + pad * 2, p.d + top + 4, pad, top, scale, (c) =>
      PAINT[p.t](c, { w: p.w, d: p.d, h: p.spec.h, o: p })
    );
  }
}

/** A drone, hovering: one body, three rotor phases. Drawn centred on itself. */
export function bakeDrone(atlas, scale) {
  for (let f = 0; f < 3; f++) {
    atlas.add(`drone-${f}`, 56, 40, 28, 20, scale, (c) => {
      for (const [x, y] of [[-17, -7], [17, -7], [-17, 6], [17, 6]]) line(c, '#171c30', 4, 0, 0, x, y);
      for (const [x, y] of [[-17, -7], [17, -7], [-17, 6], [17, 6]]) {
        dot(c, 'rgba(205,218,240,.3)', x, y - 3, 9.5, 4.4);
        const a = f * 1.05 + x;
        line(c, 'rgba(240,246,255,.85)', 1.4, x - Math.cos(a) * 9, y - 3 - Math.sin(a) * 4, x + Math.cos(a) * 9, y - 3 + Math.sin(a) * 4);
        dot(c, '#39426a', x, y - 2, 2.4);
      }
      dot(c, '#171c30', 0, 1, 12, 9.4);
      dot(c, '#d8d3c8', 0, 0, 10.6, 8);
      dot(c, '#f6f1e4', -2.4, -2.4, 6, 3.6);
      fill(c, '#ff5a36', -8, 1.4, 16, 2);
      dot(c, '#171c30', 0, 5.4, 4.6, 4);
    });
  }
}

export function bakeDoors(atlas, level, scale, wallH) {
  for (const d of level.doors) {
    atlas.add(`door-${d.id}`, d.w, wallH + 32, 0, wallH, scale, (c) => {
      const fy = 32 - wallH;
      if (d.look === 'lift') {
        fill(c, '#2b3150', 0, -wallH, d.w, 32);
        fill(c, vgrad(c, fy, fy + wallH, '#c3c9d4', '#78819a'), 0, fy, d.w, wallH);
        for (let i = 0; i < 24; i++) fill(c, 'rgba(255,255,255,.12)', i * 4, fy + 11, 1, wallH - 14);
        fill(c, '#2b3458', 0, fy, d.w, 10.5);
        line(c, '#39426a', 1.6, d.w / 2, fy + 11, d.w / 2, fy + wallH);
        fill(c, '#ff5a36', d.w / 2 - 22, fy + 22, 44, 6);
        fill(c, '#ffd9c8', d.w / 2 - 18, fy + 24.4, 30, 1.2);
        fill(c, '#5d6580', 0, fy + wallH - 2.5, d.w, 2.5);
        line(c, '#59628c', 2, 0, -wallH + 1, d.w, -wallH + 1);
        return;
      }
      if (d.look === 'panel') {
        // Passes for wall. Only the seam and the scuffs on the floor give it away.
        fill(c, '#2b3150', 0, -wallH, d.w, 32);
        line(c, '#59628c', 2, 0, -wallH + 31, d.w, -wallH + 31);
        fill(c, vgrad(c, fy, fy + wallH, d.tone ?? '#dbe3df', shade(d.tone ?? '#bfcccb', -0.12)), 0, fy, d.w, wallH);
        fill(c, '#3f97a0', 0, fy + 13, d.w, 3);
        line(c, 'rgba(20,30,50,.6)', 1.2, 1, fy, 1, fy + wallH);
        line(c, 'rgba(20,30,50,.6)', 1.2, d.w - 1, fy, d.w - 1, fy + wallH);
        line(c, '#59628c', 1.2, 0, -wallH + 1, d.w, -wallH + 1);
        return;
      }
      if (d.look === 'vault') {
        fill(c, '#191c2a', 0, -wallH, d.w, 32);
        fill(c, vgrad(c, fy, fy + wallH, '#8d95b0', '#3c4259'), 0, fy, d.w, wallH);
        for (let i = 0; i < 9; i++) dot(c, '#c9cfe2', 8 + i * ((d.w - 16) / 8), fy + 5, 1.8);
        for (let i = 0; i < 9; i++) dot(c, '#20253a', 8 + i * ((d.w - 16) / 8), fy + wallH - 5, 1.8);
        line(c, '#171a28', 2.4, d.w / 2, fy, d.w / 2, fy + wallH);
        for (const [r, col] of [[17, '#20253a'], [14.5, '#b4bbd2'], [10, '#20253a']]) dot(c, col, d.w / 2, fy + wallH / 2, r);
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3 + 0.3;
          line(c, '#ff5a36', 3, d.w / 2 - Math.cos(a) * 12, fy + wallH / 2 - Math.sin(a) * 12, d.w / 2 + Math.cos(a) * 12, fy + wallH / 2 + Math.sin(a) * 12);
        }
        return;
      }
      const secure = d.look === 'secure';
      const base = secure ? '#3a4266' : '#7f8fa0';
      fill(c, '#2b3150', 0, -wallH, d.w, 32);
      fill(c, vgrad(c, fy, fy + wallH, base, shade(base, -0.35)), 0, fy, d.w, wallH);
      for (const x of [0, d.w / 2]) {
        c.strokeStyle = 'rgba(12,16,36,.65)';
        c.lineWidth = 1.2;
        c.strokeRect(x + 1.5, fy + 2, d.w / 2 - 3, wallH - 3);
        fill(c, 'rgba(255,243,218,.2)', x + 2.4, fy + 2.8, d.w / 2 - 5, 0.9);
        if (secure) {
          fill(c, '#ff5a36', x + 6, fy + 9, d.w / 2 - 12, 2.4);
          for (let i = 0; i < 4; i++) fill(c, i % 2 ? '#d9b23f' : INK, x + 4 + i * 6, fy + wallH - 9, 6, 4);
        } else {
          fill(c, '#b8c6d0', x + 5, fy + wallH - 11, d.w / 2 - 10, 6);
          rr(c, x + 10, fy + 7, 12, 11, 1.5);
          c.fillStyle = '#d9ecf2';
          c.fill();
        }
      }
      fill(c, secure ? '#9aa4c8' : '#e2e8ea', d.w / 2 - 5, fy + 19, 3, 7);
      fill(c, secure ? '#9aa4c8' : '#e2e8ea', d.w / 2 + 2, fy + 19, 3, 7);
      line(c, '#59628c', 2, 0, -wallH + 1, d.w, -wallH + 1);
      line(c, '#59628c', 2, 0, fy - 1, d.w, fy - 1);
      if (d.back && d.look !== 'panel') {
        // Reached from behind, where only its top shows: mark it like a loading bay.
        for (let i = 0; i < d.w / 8; i++) fill(c, i % 2 ? '#20253a' : '#d9b23f', i * 8, -wallH + 2, 8, 6);
        fill(c, '#4a5478', 4, -wallH + 11, d.w - 8, 16);
        line(c, '#171c30', 1.6, d.w / 2, -wallH + 11, d.w / 2, -wallH + 27);
        for (const x of [d.w * 0.28, d.w * 0.72]) line(c, '#ffd9c8', 2.4, x - 5, -wallH + 16, x, -wallH + 22, x + 5, -wallH + 16);
      }
    });
  }
}
