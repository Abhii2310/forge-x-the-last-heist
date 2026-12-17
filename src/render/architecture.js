import { TILE, WALL_H } from '../config.js';
import { rng } from '../core/rng.js';
import { ARCHIVE_FACE, ARCHIVE_FLOOR, ARCHIVE_WALL_ART, archiveGround } from './archive.js';
import { alpha, contact, dot, fill, leaves, line, mix, rr, shade, speckle, text, vgrad } from './paint.js';

const T = TILE;
const hash = (x, y) => rng(x * 7919 + y * 104729 + 13);
const GREEN = ['#24483c', '#2d5a45', '#3a6f50', '#4b865b', '#68a069'];

// ---------- ground ----------

const FLOOR = {
  court(c, x, y, r) {
    fill(c, mix('#3c6b4c', '#467a52', r()), x, y, T + 0.5, T + 0.5);
    for (let i = 0; i < 46; i++) {
      const gx = x + r() * T;
      const gy = y + r() * T;
      line(c, r.pick(['#2f5b43', '#4f8659', '#5f9a62', '#386849']), 0.8, gx, gy, gx + r.range(-1.2, 1.2), gy - r.range(2, 4.5));
    }
    if (r() < 0.22) for (let i = 0; i < 4; i++) dot(c, '#e8e2c8', x + r() * T, y + r() * T, 0.9);
  },
  hall(c, x, y, r) {
    fill(c, mix('#a9a69f', '#b4b0a6', r()), x, y, T + 0.5, T + 0.5);
    speckle(c, r, x, y, T, T, 30, ['#8c8a88', '#c9c4b6', '#7d8794', '#b08a72'], 1.1);
    if (x % (T * 2) === 0) line(c, 'rgba(60,64,84,.42)', 0.8, x, y, x, y + T);
    if (y % (T * 2) === 0) line(c, 'rgba(60,64,84,.42)', 0.8, x, y, x + T, y);
  },
  service(c, x, y, r) {
    fill(c, mix('#83878c', '#8e9194', r()), x, y, T + 0.5, T + 0.5);
    speckle(c, r, x, y, T, T, 22, ['#70757d', '#9da0a0', '#666b74'], 1.3);
    if (r() < 0.2) dot(c, 'rgba(48,50,66,.22)', x + r() * T, y + r() * T, r.range(5, 11), r.range(3, 6));
  },
  corridor(c, x, y, r) {
    const even = ((x + y) / T) % 2 === 0;
    fill(c, even ? '#9aa39c' : '#7b8b8a', x, y, T + 0.5, T + 0.5);
    speckle(c, r, x, y, T, T, 14, ['rgba(255,255,255,.2)', 'rgba(30,40,60,.2)'], 1);
    line(c, 'rgba(40,48,66,.35)', 0.6, x, y + T, x, y, x + T, y);
  },
  stage(c, x, y, r) {
    fill(c, mix('#4d5475', '#525a7c', r()), x, y, T + 0.5, T + 0.5);
    for (let i = 0; i < 8; i++) line(c, 'rgba(34,39,66,.4)', 0.7, x, y + i * 4 + 1, x + T, y + i * 4 + 1);
    speckle(c, r, x, y, T, T, 16, ['#666f95', '#3d4467'], 1);
  },
};

// staff wing floors
FLOOR.office = (c, x, y, r) => {
  for (let i = 0; i < 4; i++) {
    const tone = hash(Math.floor(x / 96) + i * 7, y + i);
    fill(c, mix('#a87b52', '#8f6645', tone()), x, y + i * 8, T + 0.5, 8.5);
    line(c, 'rgba(58,36,34,.45)', 0.7, x, y + i * 8, x + T, y + i * 8);
    line(c, 'rgba(70,44,38,.25)', 0.6, x + r() * 10, y + i * 8 + 4, x + 12 + r() * 18, y + i * 8 + 4.6);
  }
  if ((x / T + y / T) % 3 === 0) line(c, 'rgba(58,36,34,.5)', 0.8, x + 9, y + 8, x + 9, y + 16);
};
FLOOR.control = (c, x, y, r) => {
  fill(c, mix('#4b5577', '#525d82', r()), x, y, T + 0.5, T + 0.5);
  c.strokeStyle = 'rgba(22,28,54,.7)';
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
  for (const [i, j] of [[4, 4], [28, 4], [4, 28], [28, 28]]) dot(c, '#2b3458', x + i, y + j, 1.1);
  if (r() < 0.16) for (let i = 0; i < 5; i++) fill(c, '#2b3458', x + 7, y + 8 + i * 3.6, 18, 1.5);
};
FLOOR.store = (c, x, y, r) => FLOOR.service(c, x, y, r);
FLOOR.lift = (c, x, y) => {
  fill(c, '#7d8494', x, y, T + 0.5, T + 0.5);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) line(c, (i + j) % 2 ? '#a3aabb' : '#676f82', 1.2, x + i * 8 + 2, y + j * 8 + 2, x + i * 8 + 5, y + j * 8 + 5);
};

// Chapter 2 floors: one material per area, so you can tell rooms apart by the ground alone
FLOOR.lab = (c, x, y, r) => {
  fill(c, mix('#b9c6c6', '#c3cecc', r()), x, y, T + 0.5, T + 0.5);
  speckle(c, r, x, y, T, T, 8, ['rgba(255,255,255,.5)', 'rgba(70,110,120,.25)'], 1);
  if ((x / T) % 2 === 0) line(c, 'rgba(60,104,112,.34)', 0.8, x, y, x, y + T);
  if ((y / T) % 2 === 0) line(c, 'rgba(60,104,112,.34)', 0.8, x, y, x + T, y);
};
FLOOR.workshop = (c, x, y, r) => {
  fill(c, mix('#b58b58', '#c2986a', hash(Math.floor(x / 128), Math.floor(y / 64))()), x, y, T + 0.5, T + 0.5);
  for (let i = 0; i < 5; i++) {
    const gy = y + r() * T;
    line(c, 'rgba(110,70,36,.22)', 0.7, x, gy, x + T * 0.5, gy + r.range(-1.5, 1.5), x + T, gy);
  }
  if ((x / T) % 4 === 0) line(c, 'rgba(74,44,26,.5)', 1, x, y, x, y + T);
  if ((y / T) % 2 === 0) line(c, 'rgba(74,44,26,.5)', 1, x, y, x + T, y);
  if (r() < 0.16) dot(c, r.pick(['rgba(60,110,120,.4)', 'rgba(190,70,50,.35)', 'rgba(245,235,215,.4)']), x + r() * T, y + r() * T, r.range(1.5, 4.5), r.range(1, 3));
};
FLOOR.secure = (c, x, y, r) => {
  fill(c, mix('#454a5c', '#4b5164', r()), x, y, T + 0.5, T + 0.5);
  speckle(c, r, x, y, T, T, 34, ['#565d72', '#3a3f50', '#4f4450'], 1.1);
};
FLOOR.power = (c, x, y) => {
  fill(c, '#33383c', x, y, T + 0.5, T + 0.5);
  for (let i = 0; i < 4; i++) {
    fill(c, '#70777a', x, y + i * 8, T + 0.5, 2.4);
    fill(c, '#5a6164', x + i * 8, y, 1.6, T + 0.5);
  }
  c.strokeStyle = '#8d9496';
  c.lineWidth = 1.4;
  if ((x / T) % 3 === 0) line(c, '#8d9496', 1.4, x, y, x, y + T);
  if ((y / T) % 3 === 0) line(c, '#8d9496', 1.4, x, y, x + T, y);
};
FLOOR.depot = (c, x, y, r) => {
  fill(c, mix('#7d7a78', '#878380', r()), x, y, T + 0.5, T + 0.5);
  speckle(c, r, x, y, T, T, 20, ['#6c6968', '#96928c', '#5f5d60'], 1.4);
  if ((x / T) % 4 === 0) line(c, 'rgba(40,38,48,.4)', 1, x, y, x, y + T);
  if (r() < 0.12) line(c, 'rgba(40,38,48,.35)', 0.8, x + r() * T, y, x + r() * T, y + r() * T);
};
FLOOR.comms = (c, x, y, r) => {
  fill(c, mix('#4d4668', '#554d72', r()), x, y, T + 0.5, T + 0.5);
  for (let i = 0; i < 5; i++) line(c, 'rgba(30,24,52,.4)', 1, x + i * 7, y, x + i * 7, y + T);
};
FLOOR.gate = (c, x, y, r) => {
  fill(c, mix('#3a3f52', '#42485d', hash(Math.floor(x / 64), Math.floor(y / 64))()), x, y, T + 0.5, T + 0.5);
  if ((x / T) % 2 === 0) line(c, '#262a3a', 1.4, x, y, x, y + T);
  if ((y / T) % 2 === 0) line(c, '#262a3a', 1.4, x, y, x + T, y);
  if (r() < 0.3) line(c, 'rgba(190,200,230,.12)', 1, x + r() * 20, y + r() * 20, x + 10 + r() * 20, y + 8 + r() * 20);
};
FLOOR.quarters = (c, x, y, r) => {
  FLOOR.office(c, x, y, r);
  fill(c, 'rgba(60,30,44,.22)', x, y, T + 0.5, T + 0.5);
};

Object.assign(FLOOR, ARCHIVE_FLOOR);

function pave(c, [tx, ty, tw, th], s) {
  const x = tx * T;
  const y = ty * T;
  const w = tw * T;
  const h = th * T;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  fill(c, '#5b6068', x, y, w, h);
  const pw = 26;
  const ph = 13;
  for (let j = Math.floor(y / ph); j * ph < y + h; j++) {
    for (let i = Math.floor(x / pw) - 1; i * pw < x + w; i++) {
      const r = hash(i + s, j);
      const px = i * pw + (j % 2 ? pw / 2 : 0);
      rr(c, px + 0.6, j * ph + 0.6, pw - 1.2, ph - 1.2, 1.4);
      c.fillStyle = mix('#8d8c88', r() < 0.2 ? '#a0968a' : '#7c8086', r());
      c.fill();
      line(c, 'rgba(255,245,220,.16)', 0.6, px + 2, j * ph + 1.4, px + pw - 3, j * ph + 1.4);
      if (r() < 0.1) line(c, 'rgba(40,46,60,.5)', 0.6, px + r() * 20, j * ph + 2, px + r() * 20, j * ph + ph - 2);
    }
  }
  c.restore();
}

function puddle(c, x, y, rx, ry, glow) {
  c.save();
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0.05, 0, Math.PI * 2);
  c.ellipse(x + rx * 0.7, y + ry * 0.5, rx * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
  c.fillStyle = '#4c5a7c';
  c.fill();
  c.clip();
  const g = c.createRadialGradient(x - rx * 0.2, y - ry * 0.2, 0, x, y, rx);
  g.addColorStop(0, alpha(glow, 0.95));
  g.addColorStop(0.45, alpha(glow, 0.25));
  g.addColorStop(1, alpha(glow, 0));
  c.fillStyle = g;
  c.fillRect(x - rx * 2, y - ry * 2, rx * 4, ry * 4);
  line(c, 'rgba(255,255,255,.5)', 0.8, x - rx * 0.6, y - ry * 0.35, x - rx * 0.1, y - ry * 0.45);
  c.restore();
}

function carpet(c, [tx, ty, tw, th]) {
  const x = tx * T;
  const y = ty * T;
  const w = tw * T;
  const h = th * T;
  fill(c, 'rgba(20,24,44,.3)', x - 1, y - 0.5, w + 2, h + 2.5);
  fill(c, '#2f6b70', x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < w + h; i += 3) line(c, 'rgba(20,52,62,.28)', 0.8, x + i, y, x + i - h, y + h);
  c.restore();
  c.strokeStyle = '#d7a850';
  c.lineWidth = 1.3;
  c.strokeRect(x + 4, y + 4, w - 8, h - 8);
}

export function paintGround(c, level) {
  const { def } = level;
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const f = level.at(x, y);
      if (f) FLOOR[f](c, x * T, y * T, hash(x, y));
    }
  }
  def.paving?.forEach((p, i) => pave(c, p, i * 50));
  def.carpets?.forEach((p) => carpet(c, p));
  GROUND_DETAIL[def.ground ?? def.id]?.(c);
  for (const s of def.floorSigns ?? []) floorSign(c, s);

  // ambient occlusion where floor meets wall
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      if (!level.at(x, y)) continue;
      const px = x * T;
      const py = y * T;
      const ao = (x0, y0, x1, y1, a) => {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, `rgba(8,11,30,${a})`);
        g.addColorStop(1, 'rgba(8,11,30,0)');
        c.fillStyle = g;
        c.fillRect(px, py, T, T);
      };
      if (!level.at(x, y - 1)) ao(px, py, px, py + 20, 0.6);
      if (!level.at(x - 1, y)) ao(px, py, px + 14, py, 0.42);
      if (!level.at(x + 1, y)) ao(px + T, py, px + T - 14, py, 0.42);
    }
  }
  for (const p of level.props) {
    const s = p.spec.solidRect;
    if (p.spec === undefined) continue;
    if (s) contact(c, p.x + s[0] - 4, p.y + s[1] - 1, s[2] + 8, s[3] + 3, 0.6, 12);
    else contact(c, p.x, p.y, p.w, p.d + 2, p.spec.h > 30 ? 0.7 : 0.5, p.spec.h > 30 ? 12 : 7);
  }
}

const tapeLine = (c, color, ...p) => {
  c.setLineDash([11, 6]);
  c.lineCap = 'butt';
  line(c, color, 3.4, ...p.map((v) => v * T));
  c.setLineDash([]);
  c.lineCap = 'round';
};
const stencil = (c, str, x, y, size, color) => text(c, str, x * T, y * T, size, color, { align: 'center', spacing: 2 });
/** Curved scuffs where something heavy swings open again and again. */
const scuffs = (c, x, y, dir) => {
  for (let i = 0; i < 5; i++) {
    c.strokeStyle = `rgba(30,32,48,${0.5 - i * 0.07})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc((x - 1) * T, y * T, 26 + i * 8, dir > 0 ? 0.08 : -1.35, dir > 0 ? 1.35 : -0.08);
    c.stroke();
  }
};
const hazard = (c, x, y, w) => {
  for (let i = 0; i < w * 4; i++) fill(c, i % 2 ? '#2a2d3c' : '#d9b23f', x * T + i * 8, y * T, 8, 5);
};

const TURN = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
/** A direction arrow, pointing along a wall sign or painted on the floor. */
const pointer = (c, x, y, r, dir, color) => {
  c.save();
  c.translate(x, y);
  c.rotate(TURN[dir]);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(r, 0);
  c.lineTo(-r * 0.1, -r * 0.85);
  c.lineTo(-r * 0.1, -r * 0.3);
  c.lineTo(-r, -r * 0.3);
  c.lineTo(-r, r * 0.3);
  c.lineTo(-r * 0.1, r * 0.3);
  c.lineTo(-r * 0.1, r * 0.85);
  c.fill();
  c.restore();
};
/** Worn paint on the floor: the name of a place and an arrow to it. */
const floorSign = (c, { x, y, text: str, dir, c: color = 'rgba(255,240,210,.5)' }) => {
  stencil(c, str, x, y, 19, color);
  const half = c.measureText(str).width / 2 + str.length + 13;
  const side = dir === 'left' ? -1 : 1;
  pointer(c, x * T + side * half, y * T - 7, 9, dir, color);
};

const GROUND_DETAIL = {
  ch3: archiveGround,
  ch2(c) {
    // the orange route from Chapter 1 carries on: out of the lift, through everything
    tapeLine(c, '#e2683f', 4.5, 33, 4.5, 37.2, 6, 37.2);
    tapeLine(c, '#e2683f', 19.2, 37.2, 27, 37.2, 27, 35.2);
    tapeLine(c, '#e2683f', 28, 20.6, 28, 17.4, 45, 17.4, 45, 20.4);
    tapeLine(c, '#e2683f', 46, 17.4, 67, 17.4, 67, 3.4);
    stencil(c, 'RESEARCH', 7.6, 41, 34, 'rgba(38,92,102,.34)');
    stencil(c, 'LEVEL B3', 7.6, 42, 20, 'rgba(38,92,102,.34)');
    stencil(c, 'MAKE A MESS', 22.5, 32.6, 22, 'rgba(255,240,210,.34)');
    stencil(c, 'NO ENTRY WITHOUT ESCORT', 39, 19.7, 18, 'rgba(255,122,85,.4)');
    stencil(c, 'SECURE', 18.8, 15.2, 30, 'rgba(190,205,240,.16)');
    stencil(c, '11 000 V', 34.2, 9.4, 20, 'rgba(255,210,63,.6)');
    stencil(c, 'HELD', 46, 31.6, 44, 'rgba(255,120,70,.28)');
    hazard(c, 33, 10.8, 2);
    hazard(c, 44, 22.02, 2);
    hazard(c, 65, 3.02, 4);
    scuffs(c, 10, 35.2, 1);
    scuffs(c, 40, 33.8, -1);
    fill(c, 'rgba(122,60,70,.6)', 63 * T, 24 * T, 150, 84);
    c.strokeStyle = '#d7a850';
    c.lineWidth = 1.2;
    c.strokeRect(63 * T + 5, 24 * T + 5, 140, 74);
    // rings in front of the vault, worn by whatever has been rolled across them
    for (const r of [132, 104, 76]) {
      c.strokeStyle = r === 104 ? '#b8452c' : 'rgba(150,160,196,.4)';
      c.lineWidth = r === 104 ? 3 : 1.4;
      c.beginPath();
      c.ellipse(67 * T, 5.4 * T, r, r * 0.5, 0, 0, Math.PI * 2);
      c.stroke();
    }
    const r = rng(5);
    for (let i = 0; i < 26; i++) { // papers nobody stayed to pick up
      c.save();
      c.translate(r.range(3, 30) * T, r.range(39.6, 45.4) * T);
      c.rotate(r() * 6);
      fill(c, '#f4f1e6', -5, -3.5, 10, 7);
      for (let k = 0; k < 3; k++) fill(c, 'rgba(60,70,100,.4)', -3.6, -2 + k * 1.7, 5 + r() * 2, 0.7);
      c.restore();
    }
  },
  ch1(c) {
    puddle(c, 10.6 * T, 30.1 * T, 34, 10, '#ffc27a');
    puddle(c, 23.6 * T, 30.6 * T, 26, 8, '#ffc27a');
    puddle(c, 18.2 * T, 26.4 * T, 20, 7, '#ff7a55');
    puddle(c, 35.8 * T, 29.9 * T, 30, 9, '#ffc27a');
    const r = rng(77);
    for (let i = 0; i < 130; i++) {
      const x = r.range(2.2, 43.6) * T;
      const y = r.range(24.4, 34.6) * T;
      c.save();
      c.translate(x, y);
      c.rotate(r() * 6);
      dot(c, r.pick(['#b8733f', '#c99445', '#8c5a3c']), 0, 0, 2, 1);
      c.restore();
    }
    // vinyl lettering just inside the main entrance
    text(c, 'SHOWCASE ’26', 18.5 * T, 21.5 * T, 24, 'rgba(241,233,214,.8)', { align: 'center', spacing: 1 });
    // taped cable runs from the AV desk
    line(c, '#2b2f45', 2.2, 29.6 * T, 17.8 * T, 28.2 * T, 18.4 * T, 28 * T, 14.2 * T, 21.4 * T, 14.1 * T, 21.2 * T, 11.2 * T);
    for (let i = 0; i < 5; i++) fill(c, '#d9b23f', (22.6 + i * 1.3) * T, 14.02 * T, 9, 5);
    // hazard line at the service door
    for (let i = 0; i < 8; i++) fill(c, i % 2 ? '#2a2d3c' : '#d9b23f', 33 * T + i * 8, 22.7 * T, 8, 5);
    // demo dais
    for (const [rx, ry, col] of [[150, 60, '#3b4162'], [144, 56, '#5d6488'], [118, 44, '#535a7d']]) dot(c, col, 51 * T, 11.2 * T, rx, ry);
    c.strokeStyle = '#ff7a55';
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(51 * T, 11.2 * T, 131, 50, 0, 0, Math.PI * 2);
    c.stroke();
    // FORGE X's removal route: orange tape from the theatre, through the store, to the lift
    const tape = (...p) => {
      c.setLineDash([11, 6]);
      c.lineCap = 'butt';
      line(c, '#e2683f', 3.4, ...p.map((v) => v * T));
      c.setLineDash([]);
      c.lineCap = 'round';
    };
    tape(56, 13.6, 58.2, 13.6, 58.2, 17, 65, 17, 65, 24.3, 78, 24.3, 78, 17, 80.5, 17, 80.5, 14.2);
    for (const [x, y, a] of [[62.6, 17, 0], [65, 20.8, 1], [72.6, 24.3, 0], [78, 20.8, 3], [80.5, 15.6, 3]]) {
      c.save();
      c.translate(x * T, y * T);
      c.rotate((a * Math.PI) / 2);
      line(c, '#f08a5c', 3.4, -6, -7, 3, 0, -6, 7);
      c.restore();
    }
    for (let i = 0; i < 12; i++) fill(c, i % 2 ? '#2a2d3c' : '#d9b23f', 79 * T + i * 8, 14.05 * T, 8, 5);
    fill(c, 'rgba(47,107,112,.85)', 60.9 * T, 8.6 * T, 92, 62);
    c.strokeStyle = '#d7a850';
    c.lineWidth = 1.2;
    c.strokeRect(60.9 * T + 4, 8.6 * T + 4, 84, 54);
    for (let i = 0; i < 6; i++) {
      fill(c, '#e8d7a8', 49.4 * T, (14.6 + i) * T, 2, 5);
      fill(c, '#e8d7a8', 52.6 * T, (14.6 + i) * T, 2, 5);
    }
  },
};

// ---------- walls ----------

const FACE = {
  court(c, x, y, w, h) {
    fill(c, '#7c4a43', x, y, w, h);
    const bh = 5;
    for (let j = 0; j < h / bh; j++) {
      for (let i = Math.floor(x / 13) - 1; i * 13 < x + w; i++) {
        const r = hash(i, j + 900);
        const bx = i * 13 + (j % 2 ? 6.5 : 0);
        fill(c, mix('#a5624f', r() < 0.15 ? '#c08060' : '#8a5048', r()), bx + 0.5, y + j * bh + 0.5, 12, bh - 1);
      }
    }
    fill(c, '#b9ad9a', x, y, w, 3.5); // coping
    fill(c, '#6d675f', x, y + h - 6, w, 6);
    fill(c, 'rgba(255,245,220,.2)', x, y + h - 6, w, 0.8);
  },
  hall(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#d6cdbb', '#b9b2a6'), x, y, w, h);
    fill(c, '#3b6c70', x, y + h - 15, w, 15);
    fill(c, '#d7a850', x, y + h - 16, w, 1.4);
    for (let i = Math.ceil(x / 24); i * 24 < x + w; i++) line(c, 'rgba(18,44,56,.45)', 0.8, i * 24, y + h - 14, i * 24, y + h - 3);
    fill(c, '#264a52', x, y + h - 3, w, 3);
  },
  service(c, x, y, w, h) {
    fill(c, '#9aa09d', x, y, w, h);
    for (let j = 0; j < 4; j++) {
      line(c, 'rgba(50,58,76,.4)', 0.8, x, y + j * 10, x + w, y + j * 10);
      for (let i = Math.floor(x / 20); i * 20 < x + w; i++) {
        line(c, 'rgba(50,58,76,.3)', 0.8, i * 20 + (j % 2) * 10, y + j * 10, i * 20 + (j % 2) * 10, y + j * 10 + 10);
      }
    }
    fill(c, '#5f7a80', x, y + h - 12, w, 12);
  },
  corridor(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#cfd0c4', '#b2b8b2'), x, y, w, h);
    fill(c, '#c27a4e', x, y + 15, w, 3);
    fill(c, '#6e8588', x, y + h - 14, w, 14);
    fill(c, '#465c66', x, y + h - 3, w, 3);
  },
  stage(c, x, y, w, h) {
    fill(c, '#3d4468', x, y, w, h);
    for (let i = Math.floor(x / 8); i * 8 < x + w; i++) {
      fill(c, '#4d5580', i * 8 + 1, y, 5, h);
      fill(c, 'rgba(255,240,215,.12)', i * 8 + 1, y, 1, h);
    }
    fill(c, '#232844', x, y + h - 4, w, 4);
  },
  office(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#cbb894', '#ab9a7e'), x, y, w, h);
    fill(c, '#6d4a38', x, y + h - 12, w, 12);
    fill(c, '#8a6248', x, y + h - 12.5, w, 1.5);
  },
  control(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#46507a', '#333c62'), x, y, w, h);
    line(c, 'rgba(16,22,46,.6)', 1, x, y, x, y + h);
    fill(c, '#59648f', x, y + 8, w, 1);
    fill(c, '#1f2644', x, y + h - 5, w, 5);
  },
  store(c, x, y, w, h) {
    FACE.service(c, x, y, w, h);
    fill(c, '#c8643f', x, y + h - 13, w, 2);
  },
  lift(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#c3c9d4', '#858da0'), x, y, w, h);
    line(c, '#5d6580', 1, x, y, x, y + h);
    fill(c, '#e4e8ee', x, y + 22, w, 2.6);
    fill(c, '#5d6580', x, y + 24.6, w, 1);
  },
  hedge(c, x, y, w, h, r) {
    fill(c, vgrad(c, y, y + h, '#2d5a45', '#173430'), x, y, w, h);
    leaves(c, r, x, y - 2, w, h, w * 1.3, GREEN.slice(0, 4), 3.2);
    fill(c, vgrad(c, y, y + h, 'rgba(12,22,38,0)', 'rgba(12,22,38,.6)'), x, y, w, h);
  },
};

Object.assign(FACE, {
  lab(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#e1e8e4', '#bfcccb'), x, y, w, h);
    line(c, 'rgba(60,104,112,.35)', 0.9, x, y, x, y + h);
    fill(c, '#3f97a0', x, y + 13, w, 3);
    fill(c, '#86a3a6', x, y + h - 5, w, 5);
  },
  workshop(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#e0bd84', '#b98f5c'), x, y, w, h);
    line(c, 'rgba(90,54,28,.55)', 1, x, y, x, y + h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) dot(c, 'rgba(80,48,26,.35)', x + 5 + i * 8, y + 7 + j * 8, 1);
    fill(c, '#7a5234', x, y + h - 8, w, 8);
  },
  secure(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#6a7188', '#4c5268'), x, y, w, h);
    fill(c, '#c2482e', x, y + 11, w, 2);
    line(c, 'rgba(26,30,46,.6)', 1, x, y + 14, x, y + h);
    fill(c, '#333a50', x, y + h - 9, w, 9);
  },
  power(c, x, y, w, h) {
    fill(c, '#7c7c70', x, y, w, h);
    for (let j = 0; j < 5; j++) line(c, 'rgba(40,42,44,.4)', 0.8, x, y + j * 8, x + w, y + j * 8);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(x + i * 8, y + h); c.lineTo(x + i * 8 + 4, y + h); c.lineTo(x + i * 8 + 8, y + h - 8); c.lineTo(x + i * 8 + 4, y + h - 8);
      c.fillStyle = '#e6b23a';
      c.fill();
    }
  },
  depot(c, x, y, w, h) {
    for (let i = 0; i < 4; i++) {
      fill(c, i % 2 ? '#8f8a86' : '#a09a94', x + i * 8, y, 8, h);
      fill(c, 'rgba(255,245,225,.2)', x + i * 8, y, 1.2, h);
    }
    fill(c, '#c8643f', x, y + h - 14, w, 2.4);
    fill(c, '#55525a', x, y + h - 4, w, 4);
  },
  comms(c, x, y, w, h) {
    fill(c, '#3b3358', x, y, w, h);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) { // acoustic foam
        const px = x + i * 8;
        const py = y + j * 9;
        fill(c, (i + j) % 2 ? '#6a5c98' : '#574b80', px, py, 8, 9);
        line(c, 'rgba(20,14,40,.5)', 0.9, px, py + 9, px + 4, py + 2, px + 8, py + 9);
      }
    }
    fill(c, '#241e3c', x, y + h - 4, w, 4);
  },
  gate(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#565e7a', '#2d3247'), x, y, w, h);
    fill(c, '#222637', x, y, 1.4, h);
    fill(c, '#8a93b4', x + 2, y + 3, w - 4, 1);
    for (const j of [8, h - 8]) dot(c, '#8a93b4', x + 5, y + j, 1.4);
    fill(c, '#b8452c', x, y + h - 12, w, 1.6);
  },
  quarters(c, x, y, w, h) {
    fill(c, vgrad(c, y, y + h, '#8d5b5c', '#6c4450'), x, y, w, h);
    for (let i = 0; i < 4; i++) fill(c, 'rgba(255,225,190,.12)', x + i * 8, y, 3, h);
    fill(c, '#4a2f34', x, y + h - 10, w, 10);
  },
});

Object.assign(FACE, ARCHIVE_FACE);

export const isHedge = (level, x, y) => {
  const h = level.def.hedges;
  return Boolean(h) && x >= h.x && x < h.x + h.w && y >= h.y;
};

function cap(c, level, x, y) {
  const px = x * T;
  const py = y * T - WALL_H;
  const r = hash(x + 400, y);
  if (isHedge(level, x, y)) {
    fill(c, '#2a5341', px - 0.3, py - 0.3, T + 0.6, T + 0.6);
    leaves(c, r, px, py, T, T, 60, GREEN, 3.2);
    return;
  }
  fill(c, '#2b3150', px - 0.3, py - 0.3, T + 0.6, T + 0.6);
  speckle(c, r, px, py, T, T, 12, ['#333a5c', '#242a46'], 1.4);
  const edge = (x0, y0, x1, y1) => {
    line(c, '#59628c', 2, x0, y0, x1, y1);
  };
  if (level.at(x, y - 1)) edge(px, py + 1, px + T, py + 1);
  if (level.at(x, y + 1)) edge(px, py + T - 1, px + T, py + T - 1);
  if (level.at(x - 1, y)) edge(px + 1, py, px + 1, py + T);
  if (level.at(x + 1, y)) edge(px + T - 1, py, px + T - 1, py + T);
}

/** Wall tops far from any floor never overlap a character, so they live with the ground. */
export function paintDeepWalls(c, level) {
  for (let y = 0; y <= level.rows + 1; y++) {
    for (let x = 0; x < level.cols; x++) if (!level.at(x, y)) cap(c, level, x, y);
  }
}

const near = (level, x, y) => {
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (level.at(x + i, y + j)) return true;
  return false;
};

/** Depth-sorted wall strips: one per run of wall cells in a row. */
export function bakeWalls(atlas, level, scale) {
  const strips = [];
  for (let y = 0; y < level.rows; y++) {
    let x = 0;
    while (x < level.cols) {
      if (level.at(x, y) || !near(level, x, y)) {
        x++;
        continue;
      }
      let n = 1;
      while (n < 20 && x + n < level.cols && !level.at(x + n, y) && near(level, x + n, y)) n++;
      const id = `wall-${x}-${y}`;
      const x0 = x;
      const count = n;
      atlas.add(id, n * T, T + WALL_H, -x * T, WALL_H - y * T, scale, (c) => {
        for (let i = x0; i < x0 + count; i++) {
          const floor = level.at(i, y + 1);
          if (!floor) continue;
          FACE[isHedge(level, i, y) ? 'hedge' : floor](c, i * T, (y + 1) * T - WALL_H, T, WALL_H, hash(i, y));
        }
        for (const art of level.def.wallArt) {
          if (art.y !== y || art.x + art.w < x0 || art.x > x0 + count) continue;
          c.save();
          WALL_ART[art.t](c, art.x * T, (y + 1) * T - WALL_H, art.w * T, WALL_H, art);
          c.restore();
        }
        for (let i = x0; i < x0 + count; i++) cap(c, level, i, y);
      });
      strips.push({ id, x: 0, y: 0, left: x0 * T, top: y * T - WALL_H, depth: (y + 1) * T });
      x += n;
    }
  }
  return strips;
}

const WALL_ART = {
  stencil(c, x, y, w, h, art) {
    text(c, art.text, x + w / 2, y + 27, 22, art.c ?? 'rgba(30,60,72,.75)', { align: 'center', spacing: 1.5 });
  },
  pegboard(c, x, y, w) {
    fill(c, '#5f7f78', x, y + 3, w, 25);
    const r = rng(Math.round(x));
    for (let px = x + 7; px < x + w - 8; px += 12) {
      const col = r.pick(['#e9dfca', '#d9a441', '#c9553f', '#c8ced8']);
      const k = r.int(0, 3);
      if (k === 0) { line(c, col, 2, px, y + 8, px, y + 22); fill(c, col, px - 4, y + 7, 8, 4); }
      else if (k === 1) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(px, y + 11, 3.6, 0, 7); c.stroke(); line(c, col, 2, px, y + 15, px, y + 24); }
      else if (k === 2) { dot(c, col, px, y + 14, 5); dot(c, '#5f7f78', px, y + 14, 2); }
      else { line(c, col, 1.8, px - 3, y + 7, px + 3, y + 22); line(c, col, 1.8, px + 3, y + 7, px - 3, y + 22); }
    }
  },
  eye(c, x, y) { // light sensor: a glass dome
    rr(c, x, y + 8, 18, 20, 3);
    c.fillStyle = '#f0e6d0';
    c.fill();
    dot(c, '#20253a', x + 9, y + 17, 6.4);
    dot(c, '#ffb65c', x + 9, y + 17, 3.6);
    dot(c, '#fff3da', x + 7.6, y + 15.4, 1.3);
  },
  screens(c, x, y, w) { // wall of displays left running
    for (let i = 0, n = Math.round(w / 34); i < n; i++) {
      const px = x + i * 34;
      const r = rng(i + Math.round(x));
      fill(c, '#16203a', px, y + 3, 31, 21);
      fill(c, vgrad(c, y + 5, y + 22, '#4d93ad', '#2b5f80'), px + 1.5, y + 4.5, 28, 18);
      c.strokeStyle = '#d6f2ee';
      c.lineWidth = 1.1;
      c.beginPath();
      for (let k = 0; k < 8; k++) c.lineTo(px + 4 + k * 3.3, y + 14 + r.range(-5, 5));
      c.stroke();
    }
  },
  portrait(c, x, y) {
    fill(c, '#d7a850', x, y + 2, 26, 27);
    fill(c, '#48606a', x + 2, y + 4, 22, 23);
    dot(c, '#e6e2da', x + 13, y + 27, 9, 8);
    dot(c, '#a87757', x + 13, y + 14, 5, 5.6);
    dot(c, '#d9d6d2', x + 13, y + 10, 5.6, 3.4);
    line(c, '#20253a', 0.9, x + 9.4, y + 14, x + 16.6, y + 14);
    c.strokeStyle = '#ff5a36';
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x + 4, y + 25); c.lineTo(x + 22, y + 6); c.stroke();
  },
  tally(c, x, y, w) {
    for (let i = 0; i * 13 < w - 10; i++) {
      for (let k = 0; k < 4; k++) line(c, 'rgba(250,236,214,.7)', 1.1, x + i * 13 + k * 2.3, y + 8, x + i * 13 + k * 2.3, y + 18);
      line(c, 'rgba(250,236,214,.7)', 1.1, x + i * 13 - 1, y + 16, x + i * 13 + 8, y + 10);
    }
  },
  windows(c, x, y, w, h) {
    const n = Math.round(w / 64);
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const px = x + i * pw + 5;
      const iw = pw - 10;
      fill(c, '#d3c8b2', px - 2, y + 5, iw + 4, h - 13);
      fill(c, vgrad(c, y + 7, y + h - 10, '#ffe2a6', '#e9a65c'), px, y + 7, iw, h - 17);
      // blinds, and the silhouettes of what's inside
      for (let j = 0; j < 4; j++) fill(c, 'rgba(150,90,50,.28)', px, y + 8 + j * 3, iw, 1);
      const r = hash(i, x);
      c.fillStyle = 'rgba(70,42,48,.6)';
      if (i % 2) {
        c.fillRect(px + iw * 0.2, y + h - 19, iw * 0.5, 9);
        dot(c, 'rgba(70,42,48,.6)', px + iw * 0.75, y + h - 15, 5, 6);
      } else {
        c.fillRect(px + iw * r.range(0.3, 0.6), y + h - 21, 8, 11);
        c.fillRect(px + 4, y + h - 14, iw * 0.3, 4);
      }
      fill(c, '#cabfa9', px + iw / 2 - 0.8, y + 7, 1.6, h - 17);
      fill(c, '#efe4cc', px - 3, y + h - 10, iw + 6, 2.4);
    }
  },
  shutter(c, x, y, w, h) {
    fill(c, '#b9ad9a', x - 5, y, w + 10, h);
    fill(c, '#5a6072', x, y + 6, w, h - 6);
    for (let j = 0; j < 9; j++) {
      fill(c, '#757c90', x, y + 7 + j * 3.6, w, 2);
      fill(c, 'rgba(255,240,215,.25)', x, y + 7 + j * 3.6, w, 0.6);
    }
    fill(c, '#1b1f33', x + w / 2 - 27, y + 14, 54, 14);
    text(c, 'FORGE X', x + w / 2, y + 25, 12, '#ff7a55', { align: 'center', spacing: 1 });
    fill(c, '#ff5a36', x, y + 4, w, 2);
  },
  keypad(c, x, y) {
    rr(c, x + 1, y + 11, 13, 18, 2);
    c.fillStyle = '#1d2238';
    c.fill();
    fill(c, '#7fe8bd', x + 3, y + 13.5, 9, 4.5);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) fill(c, '#8f97b4', x + 3.2 + i * 3.1, y + 20 + j * 2.7, 2, 1.6);
  },
  exitsign(c, x, y, w) {
    rr(c, x, y + 0.5, w, 9, 1.5);
    c.fillStyle = '#5a1f1a';
    c.fill();
    text(c, 'SEALED', x + w / 2, y + 8, 8, '#ffb09a', { align: 'center', spacing: 1 });
  },
  sign(c, x, y, w, h, art) {
    const sy = y + (art.above ? 0.5 : 6);
    rr(c, x, sy, w, 10, 1.5);
    c.fillStyle = '#23345c';
    c.fill();
    text(c, art.text, x + w / 2, sy + 8.2, 8.5, '#f3ead6', { align: 'center', spacing: 0.8 });
  },
  // Like a door sign, but it points somewhere: text and an arrow.
  waysign(c, x, y, w, h, art) {
    const sy = y + (art.above ? 0.5 : 6);
    rr(c, x, sy, w, 11, 1.5);
    c.fillStyle = '#e9dcc0';
    c.fill();
    const left = art.dir === 'left';
    pointer(c, left ? x + 7 : x + w - 7, sy + 5.5, 4.4, art.dir, '#c2452a');
    text(c, art.text, x + w / 2 + (left ? 5.5 : -5.5), sy + 8.8, 9, '#23345c', { align: 'center', spacing: 0.6 });
  },
  cardreader(c, x, y) {
    rr(c, x + 2, y + 12, 12, 17, 2);
    c.fillStyle = '#1d2238';
    c.fill();
    fill(c, '#ff7a55', x + 4, y + 14.5, 8, 2.4);
    line(c, '#8f97b4', 1.2, x + 4, y + 22, x + 12, y + 22);
    line(c, '#8f97b4', 1.2, x + 4, y + 25, x + 12, y + 25);
  },
  plaque(c, x, y, w) {
    rr(c, x, y + 3, w, 18, 1.5);
    c.fillStyle = vgrad(c, y + 3, y + 21, '#e0b65c', '#a67a35');
    c.fill();
    c.strokeStyle = '#7a5526';
    c.lineWidth = 0.8;
    c.strokeRect(x + 2, y + 5, w - 4, 14);
    text(c, 'THE SHOWCASE BUILDING', x + w / 2, y + 12, 7, '#4a3014', { align: 'center', spacing: 0.4 });
    text(c, 'SINCE 1987', x + w / 2, y + 18, 5.5, '#4a3014', { align: 'center', spacing: 0.6 });
  },
  whiteboard(c, x, y, w) {
    fill(c, '#8e98a6', x - 1.5, y + 1.5, w + 3, 25);
    fill(c, '#f1f0ea', x, y + 3, w, 22);
    text(c, 'TONIGHT', x + 5, y + 11, 8, '#39426a');
    for (let i = 0; i < 3; i++) line(c, '#59648f', 1, x + 5, y + 14.5 + i * 3.4, x + 34 + i * 7, y + 14.5 + i * 3.4);
    c.strokeStyle = '#c9553f';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(x + w - 26, y + 14, 13, 6, -0.1, 0, 7);
    c.stroke();
    text(c, 'DOWN', x + w - 26, y + 17, 8, '#39426a', { align: 'center' });
    line(c, '#c9553f', 1.4, x + w - 12, y + 17, x + w - 5, y + 22);
  },
  posters(c, x, y, w, h, art) {
    const r = rng(art.seed);
    let px = x;
    while (px < x + w - 14) {
      const pw = r.range(13, 22);
      const ph = r.range(14, 19);
      const py = y + r.range(3, 7);
      const tilt = r.range(-0.05, 0.05);
      c.save();
      c.translate(px + pw / 2, py + ph / 2);
      c.rotate(tilt);
      fill(c, 'rgba(20,24,44,.3)', -pw / 2 + 0.8, -ph / 2 + 1, pw, ph);
      const bg = r.pick(['#efe6d2', '#d9a441', '#c9553f', '#4d8a88', '#e9dcc0', '#46588f']);
      fill(c, bg, -pw / 2, -ph / 2, pw, ph);
      const ink = bg === '#efe6d2' || bg === '#e9dcc0' ? '#39426a' : '#f3ead6';
      if (r() < 0.5) dot(c, ink, 0, -ph * 0.12, pw * 0.22);
      else for (let i = 0; i < 3; i++) line(c, ink, 1.6, -pw * 0.3, -ph * 0.3 + i * 3, pw * 0.3, -ph * 0.1 + i * 3);
      fill(c, ink, -pw * 0.34, ph * 0.22, pw * 0.68, 1.4);
      fill(c, ink, -pw * 0.34, ph * 0.34, pw * 0.4, 1);
      c.restore();
      px += pw + r.range(3, 9);
    }
  },
  mural(c, x, y, w, h) {
    fill(c, '#2c5f66', x, y + 1, w, h - 18);
    const r = rng(8);
    for (let i = 0; i < 9; i++) dot(c, r.pick(['#d9a441', '#c9553f', '#e9dcc0', '#4d8a88']), x + 8 + r() * (w - 16), y + 3 + r() * (h - 24), r.range(2, 6));
    fill(c, '#2c5f66', x + w / 2 - 66, y + 4, 132, 15);
    text(c, 'MAKE SOMETHING REAL', x + w / 2, y + 17, 15, '#f3ead6', { align: 'center', spacing: 0.6 });
  },
  pipes(c, x, y, w) {
    for (const [o, col] of [[8, '#8e98a6'], [14, '#b06a4c']]) {
      line(c, shade(col, -0.5), 4.4, x, y + o, x + w, y + o);
      line(c, col, 2.8, x, y + o - 0.5, x + w, y + o - 0.5);
      for (let i = 1; i < 4; i++) fill(c, shade(col, -0.3), x + (w * i) / 4, y + o - 3, 3, 6);
    }
  },
};
Object.assign(WALL_ART, ARCHIVE_WALL_ART);
