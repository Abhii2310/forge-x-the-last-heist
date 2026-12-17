// Everything Dev can say. `node tools/dev-voice/lines.mjs` prints it as JSON for record.py; the tests check every line has a recording.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CHAPTERS, EPILOGUE } from '../../src/levels/index.js';
import { clipId, partsOf } from '../../src/audio/speech.js';
import { buildLevel } from '../../src/sim/level.js';
import { goTo, inWords, placeOf } from '../../src/sim/guide.js';

export const ALL = [...CHAPTERS, EPILOGUE];

/** Story lines, hints, advice and the warnings in game.js: each is one recording. */
export function writtenLines() {
  const lines = new Set();
  const seen = new Set();
  const help = (group) => {
    for (const list of Object.values(group ?? {})) for (const l of [list].flat()) lines.add(Array.isArray(l) ? l[1] : l);
  };
  const walk = (v) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    if (Array.isArray(v) && v[0] === 'dev' && typeof v[1] === 'string') return lines.add(v[1]);
    for (const k in v) if (k !== 'help' && k !== 'advice') walk(v[k]);
  };
  for (const def of ALL) {
    walk(def);
    for (const list of Object.values(def.help ?? {})) for (const l of list) lines.add(Array.isArray(l) ? l[1] : l);
    help(def.advice);
  }
  const game = readFileSync(new URL('../../src/game.js', import.meta.url), 'utf8');
  for (const m of game.matchAll(/\['dev', '([^']+)'\]/g)) lines.add(m[1]);
  return [...lines];
}

/** Every piece of a spoken direction, from each chapter's own rooms and places. */
export function directionParts() {
  const parts = new Set();
  const add = (...all) => all.forEach((p) => parts.add(p));
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const turns = [...Array(8).keys()].map((i) => (i * Math.PI) / 4);
  for (const a of turns) {
    const go = goTo(a);
    const on = placeOf(a);
    for (const gap of ['door', 'opening']) add(`Take the ${gap} ${on}.`, `Take the ${gap} ${on},`);
    add(`Go ${go}.`, `Go back ${go}.`, `Head back ${go},`, `Turn round and go ${go}.`, `Go ${go}`, `${on}.`);
  }
  add('There’s a yellow arrow on the door you want.', 'There’s a yellow arrow on the opening you want.', 'Follow the yellow dots on the floor.', 'Still the wrong way.', 'You’re going the wrong way.', 'I’ve marked the floor for you.', 'You’re walking away from it.', 'You’re in the right room.');
  for (let n = 0; n <= 75; n++) add(`about ${n} metres off,`);
  for (const def of ALL) {
    const { level } = { level: buildLevel(def) };
    const rooms = [...new Set(Object.values(def.rooms ?? {}))].map(inWords);
    for (const r of [...rooms, inWords()]) add(`into ${r}.`, `That’s ${r}.`, `It takes you through ${r}.`, `They stop at the door for ${r}.`, `They stop at the opening for ${r}.`, `The dots on the floor lead to ${r}.`, `to the door for ${r}.`, `to the opening for ${r}.`);
    for (const [id, [name, look]] of Object.entries(def.places ?? {})) {
      const N = cap(name);
      add(`${N} is past that.`, `${N} is right through there.`, `They end at ${name}.`, `${N} is just ahead,`, `${N} is in this room,`, `Look for ${look}.`, `and look for ${look}.`);
      for (const a of turns) add(`${N} is ${placeOf(a)}.`);
      const at = def.spots?.[id] ?? (({ x, y } = {}) => [x / 32, y / 32])(level.interactables.find((i) => i.id === id));
      const room = def.rooms[level.rooms[Math.floor(at[1]) * level.cols + Math.floor(at[0])]];
      add(`${N} is in ${inWords(room)}.`);
    }
  }
  return [...parts];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const list = [...new Set([...writtenLines().flatMap(partsOf), ...directionParts()])];
  console.log(JSON.stringify(list.map((text) => ({ id: clipId(text), text }))));
}
