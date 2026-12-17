import { alpha, dot, line, shade } from './paint.js';

// Characters are posed as a simple 3D figure and projected through the same
// angled view as the world, then pre-rendered to sprites. One rig gives every
// direction and gait with consistent proportions.
//
// Local axes: f forward, r right, z up. Facing 0 looks towards the camera.

export const DIRS = 5; // S, SE, E, NE, N; the west side is mirrored
export const STEPS = 8;
const FRAME = { w: 58, h: 66, ox: 29, oy: 55 };
const INK = '#0a0f22';

const LOOKS = {
  builder: {
    top: '#c9553f', sleeve: '#c9553f', legs: '#3f5c8c', shoes: '#e8e2d2', skin: '#b97a56',
    hair: '#2a1d1c', pack: '#d8a43c', hood: true,
  },
  guard: {
    top: '#34436e', sleeve: '#34436e', legs: '#27304e', shoes: '#171c30', skin: '#c08a68',
    hair: '#2b3558', cap: true, torch: true,
  },
  // Silver hair, a lab coat, and nobody has seen her since the spring.
  sen: {
    top: '#e2dfd6', sleeve: '#e2dfd6', legs: '#4a4f66', shoes: '#2a2d3c', skin: '#9a6a4c',
    hair: '#c9c8cc', coat: '#e2dfd6', plain: true,
  },
  student: {
    top: '#4d8a88', sleeve: '#4d8a88', legs: '#39426a', shoes: '#e8e2d2', skin: '#c08a68',
    hair: '#3a2620', hood: true,
  },
  studentB: {
    top: '#d8a43c', sleeve: '#efe6d2', legs: '#2f4468', shoes: '#c9553f', skin: '#8a5a40',
    hair: '#1c1518', plain: true,
  },
  studentC: {
    top: '#7a6bb0', sleeve: '#7a6bb0', legs: '#3a3f55', shoes: '#e8e2d2', skin: '#e0b090',
    hair: '#a5562f', hood: true,
  },
  studentD: {
    top: '#e9dfca', sleeve: '#4f7f9a', legs: '#5b4a3e', shoes: '#22253a', skin: '#a9704e',
    hair: '#2a1d1c', plain: true,
  },
  // A voice in your ear for three chapters. Headphones round the neck, up all night.
  dev: {
    top: '#3f7f5f', sleeve: '#3f7f5f', legs: '#2c3350', shoes: '#e8e2d2', skin: '#a06a48',
    hair: '#17141c', pack: '#39426a', hood: true,
  },
  // Taller, buttoned to the neck, and nobody has ever seen his eyes.
  commander: {
    top: '#2a2f47', sleeve: '#2a2f47', legs: '#1b2036', shoes: '#0f1326', skin: '#a98873',
    hair: '#1b2036', cap: true, coat: '#2a2f47', visor: true,
  },
};

function limb(c, pts, r, color) {
  const path = (dx, dy) => {
    c.beginPath();
    c.moveTo(pts[0].X + dx, pts[0].Y + dy);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].X + dx, pts[i].Y + dy);
    c.stroke();
  };
  c.strokeStyle = shade(color, -0.42);
  c.lineWidth = r * 2;
  path(0, 0);
  c.strokeStyle = color;
  c.lineWidth = r * 1.55;
  path(-r * 0.2, -r * 0.16);
  c.strokeStyle = shade(color, 0.2);
  c.lineWidth = r * 0.6;
  path(-r * 0.42, -r * 0.34);
}

function drawFigure(c, look, { dir, phase = 0, moving = false, crouch = false, breathe = 0 }) {
  const a = (dir * Math.PI) / 4;
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  const P = (f, r, z) => {
    const x = r * cos + f * sin;
    const y = f * cos - r * sin;
    return { X: x, Y: y * 0.5 - z * 0.92, k: y * 0.9 + z * 0.25 };
  };

  const swing = moving ? Math.sin(phase) : 0;
  const bob = moving ? Math.abs(Math.cos(phase)) * (crouch ? 0.6 : 1.3) : breathe;
  const stride = crouch ? 4.6 : 7.4;
  const hip = (crouch ? 10.5 : 17) + bob * 0.6;
  const lean = crouch ? 5.5 : moving ? 1.6 : 0.4;
  const chest = (crouch ? 20 : 28.5) + bob;
  const neck = { f: lean + (crouch ? 3 : 0.6), z: chest + (crouch ? 7 : 9.6) };
  const sway = moving ? Math.sin(phase) * 0.7 : 0;

  const parts = [];
  const add = (pts, r, color, bias = 0) => parts.push({ pts, r, color, k: Math.max(...pts.map((p) => p.k)) + bias });

  for (const side of [-1, 1]) {
    const s = swing * side;
    const lift = moving ? Math.max(0, Math.cos(phase) * side) * (crouch ? 1.8 : 3.4) : 0;
    const footF = s * stride + (crouch ? side * 1.5 : 0);
    const footR = side * (crouch ? 3.8 : 3);
    const foot = P(footF, footR, 1.6 + lift);
    const knee = P(footF * 0.45 + (crouch ? 6.5 : 1.2 + lift * 0.9), side * (crouch ? 4.2 : 3), hip * 0.52 + lift * 0.4);
    add([P(0, side * 2.6, hip), knee, foot], 3.1, look.legs, -6);
    add([foot, P(footF + 3.2, footR, 1.5 + lift * 0.7)], 2.4, look.shoes, -5);

    const armSwing = -s * (crouch ? 2.6 : 5);
    const holding = look.torch && side === 1;
    const shoulder = P(lean, side * 6.6 + sway, chest - 0.8);
    const elbow = holding ? P(lean + 2.5, side * 8, chest - 8) : P(lean + armSwing * 0.4 + (crouch ? 1 : -0.8), side * 8, chest - 7.4);
    const hand = holding
      ? P(lean + 8.4, side * 6.6, chest - 8.6)
      : P(lean + armSwing + (crouch ? 5 : 1.4), side * 7.4, chest - (crouch ? 11 : 14));
    add([shoulder, elbow, hand], 2.5, look.sleeve, 0);
    add([hand, hand], 2.1, look.skin, 0.5);
    if (holding) parts.push({ torch: [hand, P(lean + 13, side * 6.2, chest - 8.8)], k: hand.k + 1 });
  }

  if (look.coat) {
    const tail = P(moving ? -1.5 : 0, -swing * 0.8, 7.5);
    parts.push({ pts: [P(0, 0, hip + 1), tail], r: 6.4, color: look.coat, k: P(0, 0, hip).k + 1 });
  }
  const torsoR = 5.5 + 1.5 * Math.abs(cos);
  const torso = [P(0, 0, hip + 2.4), P(lean, sway, chest - 3.6)];
  parts.push({ torso, r: torsoR, k: Math.max(torso[0].k, torso[1].k) + 1.5 });

  if (look.pack) {
    const b = -5.4;
    parts.push({
      pack: [P(lean * 0.3 + b, 0, hip + 4.2), P(lean + b, 0, chest - 2.4)],
      r: 3.6 + 1.9 * Math.abs(cos),
      k: P(b - 3, 0, chest - 2).k + 1.5,
    });
  }
  if (look.hood) add([P(neck.f - 3.6, -2, chest + 2.6), P(neck.f - 3.6, 2, chest + 2.6)], 3.2, look.top, 2);
  const head = P(neck.f, sway * 0.5, neck.z);
  parts.push({ head, k: head.k + 5 });

  // One clean silhouette line around the whole figure.
  c.strokeStyle = INK;
  const outline = (pts, r) => {
    c.lineWidth = r * 2 + 2;
    c.beginPath();
    c.moveTo(pts[0].X, pts[0].Y);
    pts.forEach((p) => c.lineTo(p.X + 0.01, p.Y));
    c.stroke();
  };
  for (const p of parts) {
    if (p.pts) outline(p.pts, p.r);
    if (p.torso) outline(p.torso, p.r);
    if (p.pack) outline(p.pack, p.r);
    if (p.head) dot(c, INK, p.head.X, p.head.Y, 7.2);
  }

  parts.sort((x, y) => x.k - y.k);
  for (const p of parts) {
    if (p.pts) limb(c, p.pts, p.r, p.color);
    else if (p.torso) drawTorso(c, p, look, cos, sin);
    else if (p.pack) drawPack(c, p, look, cos);
    else if (p.torch) {
      line(c, '#11162a', 3.4, p.torch[0].X, p.torch[0].Y, p.torch[1].X, p.torch[1].Y);
      dot(c, '#fff6d8', p.torch[1].X, p.torch[1].Y, 1.8);
    } else drawHead(c, p.head, look, cos, sin);
  }
}

function drawTorso(c, { torso, r }, look, cos, sin) {
  limb(c, torso, r, look.top);
  const [low, high] = torso;
  const w = r * 0.86;
  if (look.hood) {
    // hem, and on the front: pocket, zip and drawstrings
    line(c, shade(look.top, -0.5), 1.1, low.X - w, low.Y + r * 0.62, low.X + w, low.Y + r * 0.62);
    if (cos > 0.3) {
      const off = sin * 3.4;
      line(c, shade(look.top, -0.36), 0.8, low.X + off - 3.4, low.Y + 1.6, low.X + off - 2.2, low.Y - 1.6, low.X + off + 2.2, low.Y - 1.6, low.X + off + 3.4, low.Y + 1.6);
      line(c, '#efe6d2', 0.8, high.X + off - 1.5, high.Y - 2.6, high.X + off - 1.7, high.Y + 1.8);
      line(c, '#efe6d2', 0.8, high.X + off + 1.5, high.Y - 2.6, high.X + off + 1.7, high.Y + 1.2);
      // backpack straps
      if (!look.pack) return;
      line(c, shade(look.pack, -0.1), 1.7, high.X + off - 5, high.Y - 4, high.X + off - 4.6, high.Y + 3.4);
      line(c, shade(look.pack, -0.1), 1.7, high.X + off + 5, high.Y - 4, high.X + off + 4.6, high.Y + 3.4);
    }
  } else {
    const y = (low.Y + high.Y) / 2;
    if (look.plain) {
      line(c, '#a9a79f', 0.9, low.X + sin * 4, low.Y + 3, high.X + sin * 4, high.Y - 2);
      if (cos > 0) dot(c, '#ff5a36', high.X + sin * 3 - 3, high.Y - 1, 1.2);
      return;
    }
    if (look.coat) {
      line(c, '#ff5a36', 1, low.X + sin * 4, low.Y + 2, high.X + sin * 4, high.Y - 3); // piping
      line(c, '#0f1326', 2, low.X - w, low.Y, low.X + w, low.Y);
      return;
    }
    line(c, '#dfe6c8', 2, high.X - w, y - 1.4, high.X + w, y - 1.4); // reflective band
    line(c, alpha('#8d9a72', 0.9), 0.6, high.X - w, y + 0.1, high.X + w, y + 0.1);
    line(c, '#12172b', 1.8, low.X - w, low.Y + r * 0.45, low.X + w, low.Y + r * 0.45); // belt
    if (cos > -0.3) dot(c, '#e8c25a', high.X + sin * 3 + 2.6 * cos, high.Y - 2.2, 1.1); // badge
  }
}

function drawPack(c, { pack, r }, look, cos) {
  limb(c, pack, r, look.pack);
  if (cos < 0.2) {
    const [low, high] = pack;
    const w = r * 0.8;
    line(c, shade(look.pack, -0.42), 0.9, low.X - w, (low.Y + high.Y) / 2, low.X + w, (low.Y + high.Y) / 2);
    line(c, shade(look.pack, -0.5), 1, high.X - 1.4, high.Y - r * 0.9, high.X + 1.4, high.Y - r * 0.9);
    dot(c, '#7fe8bd', low.X + w * 0.4, low.Y, 1.1); // enamel pin
  }
}

function drawHead(c, { X, Y }, look, cos, sin) {
  const R = 6.3;
  dot(c, shade(look.skin, -0.3), X, Y, R);
  dot(c, look.skin, X - 0.5, Y - 0.5, R * 0.9);
  if (cos > -0.5) {
    for (const s of [-1, 1]) {
      const ex = X + sin * 4.6 + s * 2.3 * cos;
      const depth = cos * 5 - s * 2.3 * sin;
      if (depth > -0.8) line(c, '#1a1420', 1.15, ex, Y + 0.6, ex, Y + 1.7);
    }
    dot(c, alpha('#f0a98a', 0.35), X + sin * 3.4 - 2.6 * cos, Y + 2.9, 1.3, 0.8);
  }
  c.save();
  c.beginPath();
  c.arc(X, Y, R + 0.5, 0, Math.PI * 2);
  c.clip();
  const back = cos < -0.5;
  const hx = X - sin * 3.6;
  const hy = Y - 3.6 - cos * 1.5 + (back ? 1.4 : 0);
  dot(c, shade(look.hair, -0.25), hx, hy, 7.2, back ? 8 : 5.9);
  dot(c, look.hair, hx - 0.6, hy - 0.6, 6.5, back ? 7 : 5.2);
  dot(c, shade(look.hair, 0.22), hx - 2.2, hy - 2.2, 2.6, 1.5);
  c.restore();
  if (look.visor && cos > -0.5) {
    const half = 4.8 * Math.max(0.4, Math.abs(cos));
    line(c, '#ff5a36', 3, X + sin * 4 - half, Y + 1.2, X + sin * 4 + half, Y + 1.2);
    line(c, '#ffd0ba', 1, X + sin * 4 - half, Y + 1, X + sin * 4 + half, Y + 1);
  }
  if (look.cap) {
    // peaked cap with FORGE X's band across it
    const bx = X + sin * 3.4;
    const by = Y - 1.5 + cos * 1.2;
    if (cos > -0.5) {
      dot(c, '#151b31', bx, by - 0.3, 5.6 - Math.abs(sin) * 1.6, 1.7);
      line(c, '#ff5a36', 1.1, X + sin * 1.6 - 5 * Math.max(0.35, cos), by - 2.3, X + sin * 2.6 + 5 * Math.max(0.35, cos), by - 2.3);
    } else {
      line(c, '#ff5a36', 1.1, X - 5.4, Y - 0.6, X + 5.4, Y - 0.6);
    }
  } else {
    // a messy crown keeps the silhouette from being a perfect ball
    for (const [dx, dy, r] of [[-3.6, -4.7, 2.5], [0.2, -5.9, 2.7], [3.7, -4.6, 2.3]]) {
      dot(c, look.hair, X - sin * 1.6 + dx, Y + dy, r, r * 0.85);
    }
    dot(c, shade(look.hair, 0.2), X - sin * 1.6 - 1.2, Y - 6.2, 1.7, 0.9);
  }
}

export function bakeCharacter(atlas, name, scale) {
  const look = LOOKS[name];
  const frame = (id, pose) => atlas.add(id, FRAME.w, FRAME.h, FRAME.ox, FRAME.oy, scale, (c) => drawFigure(c, look, pose));
  for (let dir = 0; dir < DIRS; dir++) {
    for (const crouch of name === 'builder' ? [false, true] : [false]) {
      const g = crouch ? 'c' : 's';
      frame(`${name}-${g}-${dir}-i0`, { dir, crouch });
      frame(`${name}-${g}-${dir}-i1`, { dir, crouch, breathe: 0.5 });
      for (let i = 0; i < STEPS; i++) {
        frame(`${name}-${g}-${dir}-w${i}`, { dir, crouch, moving: true, phase: (i / STEPS) * Math.PI * 2 });
      }
    }
  }
}

/** World angle (0 = east, clockwise) to a sprite direction and mirror flag. */
export function facing(angle) {
  // Rig angle: 0 = south, growing towards east.
  let a = Math.PI / 2 - angle;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  return { dir: Math.round(Math.abs(a) / (Math.PI / 4)), flip: a < 0 };
}
