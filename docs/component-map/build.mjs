// Draws the Component Map. node docs/component-map/build.mjs writes component-map.html; print it to PDF from a browser.
import { readFileSync, writeFileSync } from 'node:fs';
const font = (w) => readFileSync(new URL(`../../node_modules/@fontsource/ibm-plex-sans-condensed/files/ibm-plex-sans-condensed-latin-${w}-normal.woff2`, import.meta.url)).toString('base64');

const X0 = 28, ACTOR = 178, COL = 148, TOP = 84, HEAD = 30, STRIP = 19;
const STAGES = ['Trigger', 'Input', 'Context', 'Processing', 'AI', 'Output'];
// A row: [name, role, kind]. A string starts a new part of the flow.
const ROWS = [
  'Making the game',
  ['Abhishek Hosmani', 'Team: decides what to change', 'person'],
  ['Project files', 'Context: what the AI is given', 'tool', 70],
  ['Claude Code', 'AI model (LLM): writer and coder', 'ai'],
  ['Kokoro', 'AI model (voice): speaks as Dev', 'ai'],
  ['Automated tests', 'Tool: checks every change', 'tool'],
  ['Devansh Vora', 'Team: human reviewer', 'person', 74],
  ['Vercel', 'Tool: hosts the game', 'tool'],
  'Playing the game',
  ['Player', 'User: plays on laptop or phone', 'person'],
  ['Game rules', 'Tool: the simulation code', 'tool'],
  ['Guards and Dev', 'Game AI: rule-based, not an LLM', 'ai'],
];
const H = 55;
// id: [row name, stage, number, text, style]
const BOXES = {
  spot: ['Abhishek Hosmani', 0, 1, 'Spots something to fix or add'],
  ask: ['Abhishek Hosmani', 1, 2, 'Writes the request'],
  files: ['Project files', 2, 3, ['Story concept', 'Level data, rules', 'Team decisions']],
  write: ['Claude Code', 4, 4, 'Creates story lines, puzzles and code'],
  voice: ['Kokoro', 4, 5, 'Records Dev’s new lines as audio'],
  test: ['Automated tests', 3, 6, 'Tests the rules, puzzles and audio'],
  gate: ['Devansh Vora', 3, 7, 'Plays the build and approves it', 'gate'],
  live: ['Vercel', 5, 8, 'Publishes the live game', 'out'],
  move: ['Player', 0, 9, 'Moves, makes noise or gets lost', 'play'],
  keys: ['Player', 1, 10, 'Keyboard or touch controls', 'play'],
  map: ['Game rules', 2, 11, ['Walls, doors, lights', 'Current objective'], 'play'],
  check: ['Game rules', 3, 12, 'Checks who can see, hear or reach what', 'play'],
  decide: ['Guards and Dev', 4, 13, 'Guards give chase,<br>Dev gives hints', 'play'],
  react: ['Player', 5, 14, 'Sees guards react and hears Dev', 'out'],
};

let y = TOP + HEAD, html = '', svg = '';
const row = {};
const W = ACTOR + COL * 6;
const colX = (c) => X0 + ACTOR + COL * c;
const lines = [];
for (const r of ROWS) {
  if (typeof r === 'string') {
    html += `<div class="strip" style="left:${X0}px;top:${y}px;width:${W}px;height:${STRIP}px">${r}</div>`;
    y += STRIP;
    continue;
  }
  const h = r[3] ?? H;
  row[r[0]] = { y, h, mid: y + h / 2 };
  html += `<div class="actor ${r[2]}" style="left:${X0}px;top:${y}px;width:${ACTOR}px;height:${h}px"><b>${r[0]}</b><span>${r[1]}</span></div>`;
  for (let c = 0; c < 6; c++) html += `<div class="cell" style="left:${colX(c)}px;top:${y}px;width:${COL}px;height:${h}px"></div>`;
  y += h;
}
const bottom = y;
html += `<div class="th first" style="left:${X0}px;top:${TOP}px;width:${ACTOR}px;height:${HEAD}px">Actor and role</div>`;
STAGES.forEach((s, c) => { html += `<div class="th" style="left:${colX(c)}px;top:${TOP}px;width:${COL}px;height:${HEAD}px">${s}${c < 5 ? '<i>→</i>' : ''}</div>`; });

const b = {};
for (const [id, [r, c, n, text, style = 'make']] of Object.entries(BOXES)) {
  const w = 128, h = Array.isArray(text) ? (text.length === 3 ? 58 : 42) : 42;
  const cx = colX(c) + COL / 2, cy = row[r].mid;
  b[id] = { cx, cy, l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
  const inner = Array.isArray(text) ? `<ul>${text.map((t) => `<li>${t}</li>`).join('')}</ul>` : `<p>${text}</p>`;
  html += `<div class="box ${style}" style="left:${b[id].l}px;top:${b[id].t}px;width:${w}px;height:${h}px">${inner}</div><em class="n ${style}" style="left:${b[id].l - 8}px;top:${b[id].t - 8}px">${n}</em>`;
}
html += `<div class="flag" style="left:${b.gate.cx - 46}px;top:${b.gate.b - 4}px">Human review gate</div>`;

/** A line through points, with rounded corners. */
function line(pts, cls) {
  let d = `M${pts[0]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, s] = [pts[i - 1], pts[i], pts[i + 1]];
    const to = (a) => { const L = Math.hypot(a[0] - q[0], a[1] - q[1]), k = Math.min(8, L / 2) / L; return [q[0] + (a[0] - q[0]) * k, q[1] + (a[1] - q[1]) * k]; };
    d += `L${to(p)}Q${q} ${to(s)}`;
  }
  svg += `<path class="${cls}" d="${d}L${pts.at(-1)}" marker-end="url(#${cls})"/>`;
}
const g = 2; // arrowheads stop just short of the box
line([[b.spot.r, b.spot.cy], [b.ask.l - g, b.ask.cy]], 'make');
line([[b.ask.cx + 20, b.ask.b], [b.ask.cx + 20, b.files.cy], [b.files.l - g, b.files.cy]], 'make');
line([[b.files.r, b.files.cy], [b.write.cx, b.files.cy], [b.write.cx, b.write.t - g]], 'make');
line([[b.write.cx, b.write.b], [b.voice.cx, b.voice.t - g]], 'make');
line([[b.voice.cx, b.voice.b], [b.voice.cx, b.test.cy], [b.test.r + g, b.test.cy]], 'make');
line([[b.test.cx + 48, b.test.b], [b.test.cx + 48, b.gate.t - g]], 'make');
line([[b.gate.r, b.gate.cy], [b.live.cx, b.gate.cy], [b.live.cx, b.live.t - g]], 'make');
line([[b.gate.l, b.gate.cy], [b.ask.cx - 20, b.gate.cy], [b.ask.cx - 20, b.ask.b + g]], 'back');
svg += `<path class="back" d="M${b.test.l},${b.test.cy}H${b.ask.cx - 20}"/>`;
line([[b.live.l, b.live.cy], [b.move.cx, b.live.cy], [b.move.cx, b.move.t - g]], 'play');
line([[b.move.r, b.move.cy], [b.keys.l - g, b.keys.cy]], 'play');
line([[b.keys.cx, b.keys.b], [b.keys.cx, b.map.cy], [b.map.l - g, b.map.cy]], 'play');
line([[b.map.r, b.map.cy], [b.check.l - g, b.check.cy]], 'play');
line([[b.check.r, b.check.cy], [b.decide.cx, b.check.cy], [b.decide.cx, b.decide.t - g]], 'play');
line([[b.decide.r, b.decide.cy], [b.react.cx, b.decide.cy], [b.react.cx, b.react.b + g]], 'play');
const note = (x, yy, t, cls) => { html += `<div class="note ${cls}" style="left:${x}px;top:${yy}px">${t}</div>`; };
note(colX(2) + 12, b.test.cy - 8, 'Fails: fix and retry', 'back');
note(colX(2) + 12, b.gate.cy - 8, 'Sent back with notes', 'back');
note(b.gate.r + 22, b.gate.cy - 8, 'Approved', 'make');
note(colX(2) + 12, b.live.cy - 8, 'Player opens the link', 'play');

const marker = (id, c) => `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" fill="${c}"/></marker>`;
writeFileSync(new URL('component-map.html', import.meta.url), `<!doctype html><html lang="en"><meta charset="utf-8"><title>FORGE X Component Map</title><style>
${[500, 600, 700].map((w) => `@font-face{font-family:Plex;font-weight:${w};src:url(data:font/woff2;base64,${font(w)})}`).join('')}
@page{size:A4 landscape;margin:0}
:root{--ink:#16202b;--make:#1f4e79;--play:#0b6e69;--gate:#8a5200;--back:#a33a2c;--rule:#cfd7df}
*{box-sizing:border-box;margin:0}body{position:relative;width:1122px;height:792px;overflow:hidden;background:#fff;color:var(--ink);font:500 12px/1.2 Plex,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body>*{position:absolute}svg{left:0;top:0}
h1{left:28px;top:20px;font-size:25px;line-height:1.1;font-weight:700}.sub{left:28px;top:52px;font-size:13.5px;color:#435160}
.team{right:28px;top:22px;text-align:right;font-size:13.5px;line-height:1.45;color:#435160}.team b{color:var(--ink);font-weight:700}
.th{background:var(--ink);color:#fff;font-weight:600;font-size:14px;display:flex;align-items:center;justify-content:center}.th.first{justify-content:flex-start;padding-left:12px}.th i{position:absolute;right:-7px;font-style:normal;opacity:.75;z-index:2}
.strip{background:#e6ebf0;font-weight:700;font-size:12px;padding:0 12px;display:flex;align-items:center;border:1px solid var(--rule);border-top:0}
.cell,.actor{border:solid var(--rule);border-width:0 1px 1px 0}.actor{border-left-width:1px;background:#f5f7f9;padding-left:12px;display:flex;flex-direction:column;justify-content:center;gap:2px}
.actor b{font-size:14px;font-weight:700}.actor span{font-size:11.5px;color:#435160}
.box{border:1.4px solid;border-radius:6px;display:flex;align-items:center;justify-content:center;text-align:center;padding:2px 7px;font-weight:600;font-size:12px;line-height:1.18}
.box p{text-wrap:balance}.box ul{padding-left:12px;text-align:left;line-height:1.3}
.box.make{background:#e3eef8;border-color:var(--make)}.box.play{background:#dff3f1;border-color:var(--play)}.box.gate{background:#ffe9bf;border:2.4px solid var(--gate)}.box.out{background:#dcf3d9;border-color:#2c6e2a}
.n{width:17px;height:17px;border-radius:9px;color:#fff;font:700 10.5px/17px Plex;text-align:center;background:var(--make)}.n.play{background:var(--play)}.n.gate{background:var(--gate)}.n.out{background:#2c6e2a}
.flag{background:var(--gate);color:#fff;font-weight:700;font-size:10.5px;line-height:15px;padding:0 6px;border-radius:3px}
.note{background:#fff;font-size:11.5px;font-weight:600;line-height:16px;padding:0 4px}.note.back{color:var(--back)}.note.make{color:var(--make)}.note.play{color:var(--play)}
path.make,path.play,path.back{fill:none;stroke-width:1.9}path.make{stroke:var(--make)}path.play{stroke:var(--play)}path.back{stroke:var(--back);stroke-dasharray:5 3.5}
.key{left:28px;top:${bottom + 12}px;width:${W}px;display:flex;gap:22px;align-items:center;font-size:12px;color:#435160}.key span{display:flex;align-items:center;gap:6px}.key s{width:22px;height:12px;border-radius:3px;border:1.4px solid}
</style><body>
<h1>Component Map: FORGE X, The Last Heist</h1><div class="sub">A stealth-puzzle game. Follow the numbers: 1 to 8 make the game, 9 to 14 run each time someone plays.</div>
<div class="team"><b>Team</b><br><b>Abhishek Hosmani</b> and <b>Devansh Vora</b></div>
${html.replace(/<div class="(box|flag|note)|<em/g, (m) => m)}
<svg width="1122" height="792"><defs>${marker('make', '#1f4e79')}${marker('play', '#0b6e69')}${marker('back', '#a33a2c')}</defs>${svg}</svg>
<div class="key"><span><s style="background:#e3eef8;border-color:var(--make)"></s>Making the game</span><span><s style="background:#dff3f1;border-color:var(--play)"></s>Playing the game</span><span><s style="background:#ffe9bf;border-color:var(--gate)"></s>Human review gate</span><span><s style="background:#dcf3d9;border-color:#2c6e2a"></s>Output</span><span><s style="height:0;border:0;border-top:2px dashed var(--back)"></s>Sent back for changes</span></div>
</body></html>`.replace('</style><body>', '.box,.n,.flag,.note{z-index:2}svg{z-index:1}</style><body>'));
