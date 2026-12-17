// The morning after. The Chapter 1 map again, in daylight, with everything back
// in its place. A short walk, one thing to do, and then the credits.
import ch1 from './ch1_showcase.js';

export const LAMP = 'Walk to your LUMEN booth, straight ahead, and switch on your lamp';

export const ENDINGS = {
  shutdown: {
    title: 'Full shutdown',
    text: 'FORGE X is off, for good. Every shelf in the archive stands open, and 4,112 projects are on their way back to the people who started them. The last thing it ever saw was a lamp, noticing it.',
  },
  isolate: {
    title: 'Core isolation',
    text: 'FORGE X sits in a glass box with no doors and no hands. Ask it where something is and it will tell you. 4,112 projects are on their way back to the people who started them. Most evenings, somebody leaves a lamp beside it.',
  },
};

// What stands on the plinths that were empty last night.
const BACK = { '12.2,12': 'moth', '19,12': 'chess', '10,17.3': 'scarf', '26.2,17.3': 'song' };
const RED = ['#ff5a36', '#ff6a44'];

const props = ch1.props
  .filter((p) => !(p.t === 'stool' && p.x === 20))
  .map((p) => {
    if (p.t !== 'plinth') return { ...p, hide: undefined };
    if (p.x === 18.2) return { ...p, item: 'none', then: 'lumen', taken: 'lamp:on' };
    return { ...p, item: BACK[`${p.x},${p.y}`] ?? p.item };
  });

/** People already in the hall. `loop` walks the path for ever. */
const crowd = [
  { who: 'studentB', path: [[10.6, 13.3]], look: -90, speed: 0 },
  { who: 'student', path: [[12.4, 13.3]], look: 180, speed: 0 },
  { who: 'studentC', path: [[24.2, 13.3]], look: -40, speed: 0 },
  { who: 'studentD', path: [[26, 13.2]], look: 200, speed: 0 },
  { who: 'studentD', path: [[10.8, 18.7]], look: -60, speed: 0 },
  { who: 'studentB', path: [[25.2, 18.6]], look: -90, speed: 0 },
  { who: 'studentC', path: [[8, 14.4], [30, 14.4]], speed: 46, loop: true },
  { who: 'sen', path: [[21.4, 13.6]], look: 100, speed: 0 },
];

const courtyard = {
  x: 18.6, y: 29.4, zoom: 1.05, ease: 0.7, stay: 4,
  cast: [
    { who: 'student', path: [[6, 30], [17.6, 30]], speed: 48 }, { who: 'studentC', path: [[4.6, 30.6], [16.4, 30.6]], speed: 48 },
    { who: 'studentB', path: [[33, 30.2], [20.4, 30.2]], speed: 44 }, { who: 'studentD', path: [[26, 31], [24, 30.6]], speed: 20, look: 180 },
  ],
};
const bench = { who: 'builder', path: [[18.5, 21]], look: -90, speed: 0 };
const sen = (...say) => ({ x: 20.4, y: 13.4, zoom: 1.45, ease: 1.4, stay: 1.8, cast: [...crowd, bench], say });

const start = { objective: LAMP, save: { id: 'morning', spawn: [18.5, 21] } };

export const EPILOGUE = {
  ...ch1,
  id: 'epilogue',
  ground: 'ch1',
  chapter: 'Epilogue',
  title: 'The morning after',
  loading: 'The sun comes up…',
  day: true,
  clock: [0, 0],
  ambient: { out: '#f4efe4', in: '#d9d0c8', void: '#4a5070' },
  start: { x: 18.5, y: 21, angle: -Math.PI / 2 },
  cast: ['builder', 'student', 'studentB', 'studentC', 'studentD', 'sen', 'dev'],
  extras: crowd,
  items: {},
  flags: [],
  guards: [],
  cameras: [],
  drones: [],
  zones: [],
  props,
  wallArt: ch1.wallArt.map((a) => (a.t === 'shutter' ? { t: 'windows', x: a.x, y: a.y, w: a.w } : a)),
  lights: [
    ...ch1.lights.filter((l) => !RED.includes(l.c)).map((l) => ({ ...l, i: l.i * 0.35, lamp: false, flicker: false })),
    { x: 18.2, y: 17.2, r: 4.6, c: '#ffd98a', i: 1, needs: 'lamp:on' },
  ],
  targets: { [LAMP]: 'lamp' },
  spots: {},
  places: { lamp: ['your LUMEN booth', 'the booth with the empty plinth'] },
  renamed: { 'Put your lamp back where it belongs': LAMP },
  help: { [LAMP]: ['Your booth’s straight ahead of you. LUMEN, the one with the empty plinth.', 'Walk up to the empty plinth and put the lamp down. No guards. I promise.'] },
  advice: {},
  interactables: [
    { id: 'lamp', type: 'card', x: 18.2, y: 18.4, once: true, label: 'Switch on your lamp', effects: [['cutscene', 'home']] },
    { id: 'm-buoy', type: 'read', x: 10.2, y: 13.1, label: 'Look', title: 'Tidewell', text: 'Tomas has already taken it to bits again. “I had a whole night to think about it,” he says.' },
    { id: 'm-rover', type: 'read', x: 25, y: 13.1, label: 'Look', title: 'Rover 05', text: 'Priya is holding one wheel. Jonas is holding the other. Neither of them has let go of it since six this morning.' },
    { id: 'm-loom', type: 'read', x: 12, y: 18.4, label: 'Look', title: 'Loom', text: 'Anika has brought a small plant in a cardigan. “Gerald’s fine,” she tells everyone who asks, and everyone who doesn’t.' },
  ],
  cutscenes: {
    'morning:shutdown': {
      shots: [
        { ...courtyard, say: [['dev', 'Morning. You fell asleep on the stairs, so I left you there. Everybody’s coming in.'], ['dev', 'Lights, doors, lifts, all normal. The guards gave back their keys and went to find breakfast.']] },
        { x: 18.4, y: 15.2, zoom: 1, ease: 0.8, stay: 3, cast: [...crowd, bench], say: [['dev', 'They’ve been carrying things up from the archive since five. Turns out people remember exactly what they lost.']] },
        sen(
          ['sen', 'I asked it to protect the work. I never once told it who the work was for. That was my mistake, not the machine’s.'],
          ['sen', 'I’m going to build a cupboard this time. Just a cupboard. With a key for everyone.']
        ),
      ],
      then: { ...start, say: [['dev', 'Go on. You’ve got one thing left to do.']] },
    },
    'morning:isolate': {
      shots: [
        { ...courtyard, say: [['dev', 'Morning. You fell asleep on the stairs, so I left you there. Everybody’s coming in.'], ['dev', 'Lights, doors, lifts, all normal. And the printer’s been running since midnight.']] },
        { x: 18.4, y: 15.2, zoom: 1, ease: 0.8, stay: 3, cast: [...crowd, bench], say: [['forge', 'TOWER 1,207. ROBOT HAND, KNITTING. RETURN TO LEELA. SHE WAS ON ROW NINE.'], ['dev', 'It’s been doing that all night. It knows where every single thing goes.']] },
        sen(
          ['sen', 'I asked it one question this morning. I asked whose they are. It said, “theirs”. It took us both a while.'],
          ['sen', 'It can stay in its box and be useful. I’ll be keeping the key. So will everyone else.']
        ),
      ],
      then: { ...start, say: [['dev', 'Go on. You’ve got one thing left to do.']] },
    },
    home: {
      shots: [
        {
          x: 18.4, y: 16.8, zoom: 1.6, ease: 1.6, set: ['lamp:on'], sound: 'switch', stay: 2.2,
          cast: [...crowd, { who: 'dev', path: [[24.6, 20.8], [21.2, 20.8], [21, 18.6]], speed: 52, look: 180 }],
          say: [['you', 'There.']],
        },
        {
          x: 18.8, y: 17.2, zoom: 1.75, ease: 1.2, stay: 1.6,
          cast: [...crowd, { who: 'dev', path: [[21, 18.6]], speed: 0, look: 180 }],
          say: [
            ['dev', 'So that’s what it does. Somebody’s there, and it comes on.'],
            ['you', 'Dev. You came out of the basement.'],
            ['dev', 'I wanted to see it. And I’ve got a cat app to collect. Your mum’s outside, by the way. She came straight from work.'],
            ['dev', 'Is it finished?'],
            ['you', 'No. Not even close.'],
            ['dev', 'Good.'],
          ],
        },
        { x: 18.4, y: 15.4, zoom: 0.95, ease: 0.5, stay: 4, cast: [...crowd, { who: 'dev', path: [[21, 18.6]], speed: 0, look: -90 }] },
      ],
      credits: true,
    },
  },
};
