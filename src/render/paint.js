// Canvas painting helpers. Every asset in the game is drawn with these, which
// is what keeps characters, props and architecture in one visual language.

const parse = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
const toHex = (r, g, b) => `#${((1 << 24) | (clamp(r) << 16) | (clamp(g) << 8) | clamp(b)).toString(16).slice(1)}`;

export const mix = (a, b, t) => {
  const p = parse(a);
  const q = parse(b);
  return toHex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
};
/** Shadows lean blue and highlights lean warm, as they would at night under lamps. */
export const shade = (hex, t) => (t < 0 ? mix(hex, '#101735', -t) : mix(hex, '#fff3da', t));
export const alpha = (hex, a) => {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export const fill = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};

export const line = (c, color, width, ...pts) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
};

export const dot = (c, color, x, y, rx, ry = rx) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};

export const vgrad = (c, y0, y1, ...stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};

/**
 * The building block of the angled view: a box standing on the ground.
 * (x, y) is its north-west ground corner, z its base height.
 */
export function box(c, x, y, z, w, d, h, color, { r = 1.5, top, front } = {}) {
  const ty = y - z - h;
  const fy = ty + d;
  // front face
  rr(c, x, fy - r, w, h + r, r);
  c.fillStyle = front ?? vgrad(c, fy, fy + h, shade(color, -0.2), shade(color, -0.5));
  c.fill();
  // top face
  rr(c, x, ty, w, d, r);
  c.fillStyle = top ?? vgrad(c, ty, fy, shade(color, 0.06), shade(color, 0.2));
  c.fill();
  // the lit edge where they meet, and a dark foot
  line(c, alpha('#fff3da', 0.34), 0.7, x + r, fy, x + w - r, fy);
  line(c, 'rgba(8,11,28,.5)', 0.9, x + r, fy + h - 0.4, x + w - r, fy + h - 0.4);
  return { ty, fy };
}

export function speckle(c, rand, x, y, w, h, count, colors, size = 1) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[Math.floor(rand() * colors.length)];
    const s = size * (0.5 + rand());
    c.fillRect(x + rand() * w, y + rand() * h, s, s);
  }
}

/** Soft dark contact shadow on the ground. */
export function contact(c, x, y, w, h, strength = 0.5, spread = 8) {
  const layers = 6;
  for (let i = layers; i > 0; i--) {
    const g = (spread * i) / layers;
    rr(c, x - g, y - g * 0.5 + 1, w + g * 2, h + g * 1.5, g + 3);
    c.fillStyle = `rgba(6,9,24,${strength / layers})`;
    c.fill();
  }
}

export function leaves(c, rand, x, y, w, h, count, palette, size = 3) {
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const px = x + rand() * w;
    const py = y + rand() * h;
    c.save();
    c.translate(px, py);
    c.rotate(rand() * Math.PI);
    c.fillStyle = palette[Math.min(palette.length - 1, Math.floor(t * palette.length + rand() * 0.8))];
    c.beginPath();
    c.ellipse(0, 0, size * (0.6 + rand() * 0.6), size * 0.45, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}

export const DISPLAY = '"Big Shoulders Display"';
export const MONO = '"IBM Plex Mono"';

export function text(c, str, x, y, size, color, { font = DISPLAY, weight = 800, align = 'left', spacing = 0 } = {}) {
  c.font = `${weight} ${size}px ${font}, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if ('letterSpacing' in c) c.letterSpacing = `${spacing}px`;
  c.fillStyle = color;
  c.fillText(str, x, y);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
}
