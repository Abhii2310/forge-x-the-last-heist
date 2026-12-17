// Which recordings say a line of Dev's. A written line is one recording. Directions
// are put together from where the player stands, so they are recorded in pieces, cut
// where a speaker would pause. No sound and no DOM here: the recorder and tests use it too.

const ON = '(?:on your|down to the|up to the|straight) (?:right|left|down|up)';
const GO = '(?:(?:up|down) and (?:right|left)|straight (?:up|down)|right|left)';
const FORMS = [
  `(Take the (?:door|opening) ${ON}\\.)`,
  `(Take the (?:door|opening) ${ON},) (into .+\\.)`,
  '(That’s .+\\.)',
  '(.+ is past that\\.)',
  '(.+ is right through there\\.)',
  '(It takes you through .+\\.)',
  `(Go ${GO}\\.)`,
  '(There’s a yellow arrow on the (?:door|opening) you want\\.)',
  '(Follow the yellow dots on the floor\\.)',
  '(They (?:stop|end) at .+\\.)',
  '(Still the wrong way\\.)',
  `(Go back ${GO}\\.)`,
  '(The dots on the floor lead to .+\\.)',
  '(You’re going the wrong way\\.)',
  `(Head back ${GO},) (to the (?:door|opening) for .+\\.)`,
  `(Turn round and go ${GO}\\.)`,
  '(I’ve marked the floor for you\\.)',
  '(You’re walking away from it\\.)',
  '(You’re in the right room\\.)',
  `(Go ${GO}) (and look for .+\\.)`,
  `(.+ is just ahead,) (${ON}\\.)`,
  '(Look for .+\\.)',
  `(.+ is in this room,) (about \\d+ metres off,) (${ON}\\.)`,
  `(.+ is ${ON}\\.)`,
  '(.+ is in .+\\.)',
].map((f) => new RegExp(`^${f}$`));

/** The recordings that make up a line, in order. Anything that isn't a direction is one whole recording. */
export function partsOf(text) {
  const parts = [];
  // Sentences; the stop in “Dr.” doesn't end one. (No lookbehind: iPhones before iOS 16.4 can't read it.)
  for (const found of text.match(/(?:Dr\.|[^.])+\.?/g) ?? []) {
    const sentence = found.trim();
    const m = FORMS.map((f) => f.exec(sentence)).find(Boolean);
    if (!m) return [text];
    parts.push(...m.slice(1));
  }
  return parts;
}

/** A recording's file name, worked out from its words, so a changed line can never play an old recording. */
export function clipId(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(36).padStart(7, '0') + (a >>> 0).toString(36).padStart(7, '0').slice(-3);
}
