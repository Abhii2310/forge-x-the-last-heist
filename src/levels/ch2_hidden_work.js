// Chapter 2: The Hidden Work. All positions are in tiles.
const deg = (d) => (d * Math.PI) / 180;

const POWER = 'power:floor';

// Every objective says what to do, where, and with what.
const GOAL = {
  search: 'Find the workstation still logged in, in the middle of the lab, and read its screen',
  dark: 'Turn off every lamp with the three switch boxes. The far door opens in the dark',
  power: 'Go to the power room, across the security wing, and pull the fuse in the red cabinet',
  wait: 'Hide in the power room until an officer comes and turns the main switch on',
  login: 'Go to prototype storage and find the tape Dr. Sen hid on the left-hand shelves',
  tape2: 'Find Dr. Sen’s second tape, on the right-hand shelves of storage',
  drawer: 'Open Dr. Sen’s drawer in the records desk, in the bottom right corner',
  comms: 'Go to the communication room door, top right of the wing, and log in as Dr. Sen',
  jam: 'Use the transmitter in the middle of the communication room to hear Dr. Sen’s last tape',
  approach: 'Go right, to the vault approach, and play Dr. Sen’s voice to the gate',
  vault: 'Go through the gate and look at the last door',
};

/** Opens the sensor door once no lamp is lit. Every switch ends with this. */
const ALL_DARK = ['when', {
  id: 'dark', flags: ['off:a', 'off:b', 'off:c'], objective: GOAL.power,
  effects: [['open', 'photo'], ['save', { id: 'dark', spawn: [28, 23.2] }]],
  say: [
    ['you', 'There’s paint on the far door. It only shows in the dark. “Keep going. M. Sen.”'],
    ['dev', 'She left it for somebody. It’s open, go. That drone can hardly see you now.'],
  ],
}];

export default {
  id: 'ch2',
  chapter: 'Chapter 2',
  title: 'The Hidden Work',
  loading: 'Going down…',
  titleShot: { from: [20, 40.6], to: [13, 40.6] },
  clock: [34, 47],
  cols: 77,
  rows: 47,
  start: { x: 4.5, y: 32.4, angle: deg(90) },
  flags: ['off:b'], // the workshop starts with lamp B already off
  cast: ['builder', 'guard', 'commander', 'sen', 'student'],
  items: { login: 'Comms login', voice: 'Dr. Sen’s voice key', soles: 'Felt soles: quieter steps', moth: 'Paper moth: drones notice you later', echo: 'Echo: patrols show on your map' },
  secrets: ['perk:soles', 'perk:moth', 'perk:echo'],

  floors: [
    ['lift', 3, 31, 3, 3, 'lift'],
    ['lift', 3, 34, 3, 1],
    ['lab', 2, 35, 30, 11, 'lab'],
    ['lab', 9, 34, 2, 1],
    ['quarters', 7, 28, 6, 6, 'hollow'],
    ['lab', 26, 34, 2, 1],
    ['workshop', 14, 22, 18, 12, 'workshop'],
    ['workshop', 27, 21, 2, 1],
    ['secure', 14, 12, 44, 9, 'wing'],
    ['secure', 18, 11, 2, 1],
    ['secure', 14, 3, 12, 8, 'monitor'],
    ['power', 33, 11, 2, 1],
    ['power', 28, 2, 14, 9, 'power'],
    ['depot', 44, 21, 2, 1],
    ['depot', 34, 22, 24, 12, 'storage'],
    ['depot', 39, 34, 2, 1],
    ['quarters', 36, 35, 8, 6, 'crawl'],
    ['comms', 50, 11, 2, 1],
    ['comms', 44, 2, 14, 9, 'comms'],
    ['gate', 58, 15, 1, 3],
    ['gate', 59, 13, 16, 7, 'approach'],
    ['quarters', 62, 20, 2, 1],
    ['quarters', 60, 21, 12, 8, 'sen'],
    ['gate', 66, 12, 2, 1],
    ['gate', 60, 3, 14, 9, 'gate'],
    ['gate', 65, 1, 4, 1],
    ['gate', 65, 2, 4, 1],
  ],
  rooms: {
    lift: 'Lift', lab: 'Research lab', hollow: 'Hollow wall', workshop: 'Student workshop', wing: 'Security wing', monitor: 'Monitoring room',
    power: 'Power room', storage: 'Prototype storage', crawl: 'Behind the shelves', comms: 'Communication room', approach: 'Vault approach', sen: 'Dr. Sen’s room', gate: 'Archive gate',
  },

  targets: {
    [GOAL.search]: 'log',
    [GOAL.dark]: [[null, ['sw1', 'sw2', 'sw3']]],
    [GOAL.power]: 'switchgear',
    [GOAL.wait]: 'hide-power',
    [GOAL.login]: [['!open:storage', 'storage'], [null, 'sen1']],
    [GOAL.tape2]: 'sen2',
    [GOAL.drawer]: 'records',
    [GOAL.comms]: 'comms',
    [GOAL.jam]: 'transmitter',
    [GOAL.approach]: 'approach',
    [GOAL.vault]: 'last-door',
  },
  spots: { 'last-door': [67, 4.6], workshop: [27, 33] },
  places: {
    log: ['the workstation', 'the desk whose screen is still on'],
    sw1: ['switch box 1', 'a small box on the wall with a 1 on it'],
    sw2: ['switch box 2', 'a small box with a 2 on it'],
    sw3: ['switch box 3', 'a small box with a 3 on it'],
    switchgear: ['the main switchgear', 'the big red cabinet'],
    storage: ['the storage door', 'the door in the bottom wall, with yellow stripes in front of it'],
    'hide-power': ['somewhere to hide', 'the big crate in the bottom right corner'],
    sen1: ['Dr. Sen’s tape', 'the tape player with a small purple light'],
    sen2: ['Dr. Sen’s second tape', 'the other small purple light'],
    records: ['Dr. Sen’s drawer', 'the desk in the bottom right corner'],
    comms: ['the communication room door', 'the door by the COMMS sign'],
    transmitter: ['the transmitter', 'the long desk with the dials'],
    approach: ['the voice lock', 'the panel on the right of the gate'],
    'last-door': ['the last door', 'the huge door in the top wall'],
  },
  renamed: {
    'Find out what they were working on': GOAL.search,
    'Open the workshop door': GOAL.search,
    'Go to the workshop door, top right of the lab, and hack its keypad': GOAL.search,
    'Go to the power room, across the security wing, and fix the main switchgear': GOAL.power,
    'Go to prototype storage and search the records desk for a comms login': GOAL.login,
    'Go to the communication room door, top right of the wing, and log in': GOAL.comms,
    'Use the transmitter in the middle of the communication room to clear the jamming': GOAL.jam,
    'Go right, to the vault approach, and play the voice key at the gate': GOAL.approach,
    'Get the workshop dark enough to open the sensor door': GOAL.dark,
    'Restore power to the research floor': GOAL.power,
    'Find a comms login in prototype storage': GOAL.login,
    'Log in to the communication room': GOAL.comms,
    'Clear the jamming at the transmitter': GOAL.jam,
    'Open the vault approach': GOAL.approach,
    'See what’s behind the last door': GOAL.vault,
  },

  // [flag, line] shows a line only once the flag is set; '!flag' only until then.
  help: {
    [GOAL.search]: ['One desk in the middle of the lab is still logged in. Start there.', 'Follow the yellow dots. Stay behind the glass partitions, they block his view and the drone’s.'],
    [GOAL.dark]: [
      'That door only opens in the dark. Three lamps, three switch boxes, and each box flips more than one lamp.',
      'Write it down: box 1 flips A and B. Box 2 flips B and C. Box 3 flips all three.',
      ['!off:a', 'Lamp A is still on. Box 1 is the one for it, and it brings B back. Box 2 fixes that.'],
      ['off:a', 'A is off, good. If B and C are the two left on, box 2 finishes it.'],
    ],
    [GOAL.power]: [
      'The power room is up through the gap in the top wall, with yellow stripes on the floor. The big red cabinet.',
      'You can’t turn the main switch on yourself. Pull the fuse, and an officer will have to.',
      ['!fleet:home', 'The cameras are dead until you fix the power. So look around the wing now, while nothing’s filming.'],
      ['fleet:home', 'You’ve sent the wing drone home, so it’s only guards out there. Cross behind the pillars.'],
    ],
    [GOAL.wait]: [
      'Get in the big crate, bottom right of the room, and stay there until the lights come on.',
      'Behind the generator works too, if you keep it between you and him.',
    ],
    [GOAL.tape2]: ['The right-hand shelves, on the row nearest the door. Look for a small purple light.', 'Playing a tape makes noise. Plan where you’ll go before you press it.'],
    [GOAL.drawer]: ['The records desk is in the bottom right corner of storage, behind the glass.', 'Let him come and look at the tape, then go round the other side of the shelves.'],
    [GOAL.login]: [
      [`!open:storage`, 'Storage is across the wing from the power room. Its door has a yellow striped edge on the floor.'],
      ['open:storage', 'Left-hand shelves, the row nearest the door. Look for a small purple light.'],
      ['!fleet:home', 'The drone in the wing runs from the monitoring room. Guess its route in there and you can send it home.'],
      'The drone’s nearly blind in the dark. Low shelves won’t hide you from it, shadow will.',
    ],
    [GOAL.comms]: ['The comms room is at the top right of the wing, left of the passage.', 'There are lockers next to that door. Wait for the camera to swing away.'],
    [GOAL.jam]: ['The transmitter is the long desk in the middle of the comms room. Match your line to the dashed one.', 'Nobody’s in there. Take your time with it.'],
    [GOAL.approach]: ['Out of comms, then right, through the gap at the end of the wing.', 'They’re all awake now. Go pillar to pillar, and don’t hide where they last saw you.'],
    [GOAL.vault]: [
      'Straight up. I can’t see anything past that door.',
      ['!perk:echo', 'There’s another door in the approach, with a keypad. If you’ve seen the date FORGE X first spoke, try it.'],
    ],
  },

  // After being caught: what gave you away, then a second idea.
  advice: {
    drone: ['The drone called that one in. It sees straight over low cover, so get behind something tall.', 'Drones need light. In the dark it nearly has to bump into you.'],
    camera: ['That started with the camera. Down here it tells the drones too.', 'Cameras pause at each end of their swing. Cross right after it turns away.'],
    hide: ['He checked the nearest hiding place. These ones do. Lose him first, then hide further off.', 'Get two corners between you and him before you climb into anything.'],
    guard: ['These guards look over their shoulder. Don’t follow close behind.', 'When one of them sees you, he radios the rest. Break away early.'],
  },

  doors: [
    { id: 'panel-a', x: 9, y: 34, w: 2, look: 'panel' },
    { id: 'lab', x: 26, y: 34, w: 2, look: 'steel' },
    { id: 'photo', x: 27, y: 21, w: 2, look: 'steel' },
    { id: 'storage', x: 44, y: 21, w: 2, look: 'secure', back: true },
    { id: 'panel-b', x: 39, y: 34, w: 2, look: 'panel', back: true },
    { id: 'comms', x: 50, y: 11, w: 2, look: 'secure' },
    { id: 'approach', x: 66, y: 12, w: 2, look: 'secure' },
    { id: 'sen', x: 62, y: 20, w: 2, look: 'steel', back: true },
    { id: 'vault', x: 65, y: 2, w: 4, look: 'vault' },
  ],

  // Rooms kept black until their hidden door opens: [door, x, y, w, h] of the floor.
  hidden: [
    ['panel-a', 7, 28, 6, 6],
    ['panel-b', 36, 35, 8, 6],
  ],

  wallArt: [
    { t: 'screens', x: 15.6, y: 34, w: 4.2 },
    { t: 'stencil', x: 6.1, y: 34, w: 2.6, text: 'LAB 1' },
    { t: 'keypad', x: 28.3, y: 34, w: 0.5 },
    { t: 'sign', x: 23.4, y: 34, w: 2.3, text: 'WORKSHOP' },
    { t: 'pegboard', x: 14.6, y: 21, w: 4.4 },
    { t: 'posters', x: 19.6, y: 21, w: 3.4, seed: 31 },
    { t: 'eye', x: 29.4, y: 21, w: 0.7 },
    { t: 'sign', x: 23.8, y: 21, w: 2.9, text: 'DARK = OPEN' },
    { t: 'sign', x: 15.6, y: 11, w: 2.2, text: 'MONITORS' },
    { t: 'sign', x: 30.6, y: 11, w: 2.2, text: 'POWER' },
    { t: 'waysign', x: 28.6, y: 11, w: 1.8, text: 'COMMS', dir: 'right', to: 'comms' },
    { t: 'waysign', x: 40.4, y: 11, w: 1.8, text: 'VAULT', dir: 'right', to: 'approach' },
    { t: 'stencil', x: 24.4, y: 11, w: 4, text: 'WING C', c: 'rgba(224,230,250,.55)' },
    { t: 'stencil', x: 42.6, y: 11, w: 4, text: 'WING D', c: 'rgba(224,230,250,.55)' },
    { t: 'cardreader', x: 52.3, y: 11, w: 0.6 },
    { t: 'sign', x: 48.2, y: 11, w: 1.7, text: 'COMMS' },
    { t: 'pipes', x: 35.8, y: 1, w: 3 },
    { t: 'portrait', x: 24.2, y: 2, w: 0.9 },
    { t: 'sign', x: 50, y: 21, w: 4.4, text: 'PRESERVED WORK' },
    { t: 'stencil', x: 36, y: 21, w: 5, text: 'SHELF 3,900 +', c: 'rgba(50,44,58,.7)' },
    { t: 'portrait', x: 55.6, y: 1, w: 0.9 },
    { t: 'cardreader', x: 68.3, y: 12, w: 0.6 },
    { t: 'stencil', x: 63.4, y: 12, w: 2.4, text: 'ARCHIVE', c: 'rgba(214,222,250,.6)' },
    { t: 'tally', x: 65, y: 20, w: 5.6 },
    { t: 'tally', x: 8, y: 27, w: 3 },
    { t: 'stencil', x: 60.6, y: 2, w: 4, text: 'NOTHING', c: 'rgba(255,140,110,.75)' },
    { t: 'stencil', x: 69.4, y: 2, w: 4, text: 'IS LOST', c: 'rgba(255,140,110,.75)' },
  ],

  // Painted on the floor. `to` is where each one leads; the tests hold the arrows to it.
  floorSigns: [
    { x: 11.6, y: 36.8, text: 'WORKSHOP', dir: 'right', to: 'workshop', c: 'rgba(38,92,102,.7)' },
    { x: 47.2, y: 19.2, text: 'STORAGE', dir: 'down', to: 'records' },
    { x: 32.6, y: 13.6, text: 'POWER', dir: 'up', to: 'switchgear' },
    { x: 54.4, y: 17, text: 'VAULT', dir: 'right', to: 'approach' },
  ],

  props: [
    // research lab: glass partitions with running desks behind them
    { t: 'divider', x: 9, y: 37.9 },
    { t: 'divider', x: 14.4, y: 37.9 },
    { t: 'divider', x: 22.6, y: 37.9 },
    { t: 'labbench', x: 9, y: 39, v: 1 },
    { t: 'labdesk', x: 13.5, y: 39, v: 1 },
    { t: 'labdesk', x: 15.6, y: 39, v: 2 },
    { t: 'labbench', x: 22.6, y: 39, v: 2 },
    { t: 'divider', x: 12.4, y: 42.1 },
    { t: 'divider', x: 18.4, y: 42.1 },
    { t: 'divider', x: 25.4, y: 42.1 },
    { t: 'labdesk', x: 11.5, y: 43.2, v: 3 },
    { t: 'labdesk', x: 13.6, y: 43.2, v: 1 },
    { t: 'labbench', x: 18.4, y: 43.2, v: 1 },
    { t: 'labdesk', x: 24.4, y: 43.2, v: 2 },
    { t: 'labdesk', x: 26.5, y: 43.2, v: 3 },
    { t: 'chair', x: 13.4, y: 40.1 },
    { t: 'chair', x: 22, y: 40.2 },
    { t: 'chair', x: 24.8, y: 44.4 },
    { t: 'fume', x: 22.2, y: 35.5, hide: true },
    { t: 'fume', x: 12.6, y: 35.5 },
    { t: 'rack', x: 30.9, y: 35.5 },
    { t: 'divider', x: 28.4, y: 37.3 }, // screens whoever is working on the workshop door
    { t: 'dock', x: 30, y: 41.6 },
    { t: 'fume', x: 3.4, y: 45.3 },
    { t: 'lockers', x: 30.2, y: 45.3, hide: true },
    { t: 'pot', x: 2.8, y: 35.6 },

    // hollow wall
    { t: 'plinth', x: 10, y: 29.4, item: 'soles', taken: 'perk:soles' },
    { t: 'cot', x: 8.8, y: 32.4 },
    { t: 'boxes', x: 11.9, y: 28.7 },

    // student workshop
    { t: 'workbench', x: 19, y: 26.4, v: 1 },
    { t: 'workbench', x: 25.6, y: 27.4, v: 2 },
    { t: 'workbench', x: 20.4, y: 30.2, v: 3 },
    { t: 'robotarm', x: 15.6, y: 24 },
    { t: 'printer', x: 22.6, y: 22.8 },
    { t: 'printer', x: 24, y: 22.8 },
    { t: 'shelf', x: 30.2, y: 24.6, w: 2.8, v: 2 },
    { t: 'shelf', x: 16, y: 28.2, v: 1 },
    { t: 'crates', x: 30.6, y: 33.2 },
    { t: 'bigcrate', x: 15, y: 33.2, hide: true },
    { t: 'stool', x: 19.6, y: 27.7 },
    { t: 'worklamp', x: 17, y: 31.4, name: 'A' },
    { t: 'worklamp', x: 22.4, y: 25.2, name: 'B' },
    { t: 'worklamp', x: 29.6, y: 28.4, name: 'C' },
    { t: 'switchbox', x: 18, y: 22.5, n: 1 },
    { t: 'switchbox', x: 30.9, y: 31, n: 2 },
    { t: 'switchbox', x: 24.6, y: 30.4, n: 3 },

    // security wing: one long hall, pillars down the middle
    { t: 'pillar', x: 18, y: 16.4 },
    { t: 'pillar', x: 24.5, y: 16.4 },
    { t: 'pillar', x: 31, y: 16.4 },
    { t: 'pillar', x: 37.5, y: 16.4 },
    { t: 'pillar', x: 44, y: 15.6 },
    { t: 'pillar', x: 50, y: 16.4 },
    { t: 'pillar', x: 55.4, y: 14.2 },
    { t: 'barrier', x: 21.2, y: 18.6 },
    { t: 'barrier', x: 35, y: 14.6 },
    { t: 'barrier', x: 41, y: 18.8 },
    { t: 'barrier', x: 48.4, y: 18.6 },
    { t: 'dock', x: 56.6, y: 19.8 },
    { t: 'lockers', x: 22.4, y: 12.35, hide: true },
    { t: 'lockers', x: 39, y: 12.35, hide: true },
    { t: 'lockers', x: 54.4, y: 12.35, hide: true },
    { t: 'bigcrate', x: 31.8, y: 20.2, hide: true },

    // monitoring room
    { t: 'monitors', x: 20, y: 3.4 },
    { t: 'console', x: 20, y: 6 },
    { t: 'rack', x: 15, y: 3.6 },
    { t: 'rack', x: 15, y: 6.4 },
    { t: 'lockers', x: 24.9, y: 8.2, hide: true },
    { t: 'chair', x: 21.4, y: 7.3 },
    { t: 'studydesk', x: 24.6, y: 5 },

    // power room
    { t: 'generator', x: 31, y: 5.2 },
    { t: 'generator', x: 38.6, y: 5.2 },
    { t: 'transformer', x: 29.4, y: 8.6 },
    { t: 'transformer', x: 38.2, y: 8.8 },
    { t: 'switchgear', x: 34.8, y: 2.4 },
    { t: 'bigcrate', x: 40.9, y: 10.3, hide: true },
    { t: 'boxes', x: 29, y: 2.7 },

    // prototype storage: aisles of kept things
    { t: 'shelf', x: 37, y: 25.4, v: 1 },
    { t: 'shelf', x: 40, y: 25.4, v: 3 },
    { t: 'shelf', x: 49.4, y: 25.4, v: 2 },
    { t: 'shelf', x: 52.4, y: 25.4, v: 1 },
    { t: 'shelf', x: 38.6, y: 29, v: 2 },
    { t: 'shelf', x: 41.6, y: 29, v: 1 },
    { t: 'shelf', x: 48, y: 29, v: 3 },
    { t: 'shelf', x: 51, y: 29, v: 2 },
    { t: 'pallet', x: 45, y: 27.2, v: 1 },
    { t: 'pallet', x: 36, y: 32.4, v: 2 },
    { t: 'pallet', x: 43.6, y: 32.8, v: 3 },
    { t: 'trolley', x: 50, y: 32.6, v: 1 },
    { t: 'bigcrate', x: 35, y: 22.8, hide: true },
    { t: 'lockers', x: 56.6, y: 22.35, hide: true },
    { t: 'recdesk', x: 55.8, y: 31.2 },
    { t: 'divider', x: 55.6, y: 29.7 }, // keeps the desk out of sight of the aisle
    { t: 'dock', x: 56.6, y: 26.6 },

    // behind the shelves
    { t: 'plinth', x: 40.6, y: 37.8, item: 'moth', taken: 'perk:moth' },
    { t: 'workbench', x: 38, y: 39.8, v: 1 },
    { t: 'boxes', x: 43, y: 35.7 },

    // communication room
    { t: 'transmitter', x: 50.6, y: 6 },
    { t: 'mast', x: 46, y: 3.4 },
    { t: 'mast', x: 55.2, y: 3.4 },
    { t: 'tapes', x: 48.6, y: 2.5 },
    { t: 'tapes', x: 50.4, y: 2.5 },
    { t: 'tapes', x: 52.2, y: 2.5 },
    { t: 'chair', x: 50.6, y: 7.2 },
    { t: 'rack', x: 57.2, y: 6.6 },
    { t: 'bigcrate', x: 45, y: 10.3, hide: true },

    // vault approach and gate
    { t: 'pillar', x: 62.6, y: 14.4 },
    { t: 'pillar', x: 70.4, y: 14.4 },
    { t: 'pillar', x: 70.4, y: 18.4 },
    { t: 'trolley', x: 73, y: 16.4, v: 2 },
    { t: 'lockers', x: 73.8, y: 13.35, hide: true },
    { t: 'pillar', x: 62, y: 5.8 },
    { t: 'pillar', x: 72, y: 5.8 },
    { t: 'pillar', x: 62, y: 9 },
    { t: 'pillar', x: 72, y: 9 },

    // Dr. Sen's room
    { t: 'cot', x: 70, y: 22.6 },
    { t: 'labdesk', x: 66.4, y: 21.7, v: 3 },
    { t: 'plinth', x: 61.2, y: 25.4, item: 'echo', taken: 'perk:echo' },
    { t: 'shelf', x: 70.2, y: 28.2, v: 3 },
    { t: 'sofa', x: 64, y: 28.2 },
    { t: 'pot', x: 60.6, y: 28.2 },
  ],

  lights: [
    // lift and lab: bright pools with dark gaps between
    { x: 4.5, y: 32.4, r: 3.4, c: '#fff0d0', i: 0.9 },
    { x: 8.6, y: 40.4, r: 5, c: '#d6f4f4', i: 0.8 },
    { x: 17.2, y: 37, r: 4.8, c: '#d6f4f4', i: 0.75 },
    { x: 20, y: 40.5, r: 5, c: '#d6f4f4', i: 0.8, flicker: true },
    { x: 27.2, y: 36.4, r: 4.6, c: '#d6f4f4', i: 0.85 },
    { x: 27.4, y: 44.2, r: 4.6, c: '#bfe4ff', i: 0.6 },
    { x: 13, y: 40, r: 2.8, c: '#8fe0ee', i: 0.6, decor: true },
    { x: 22.6, y: 40, r: 3, c: '#8fb8ff', i: 0.5, decor: true },
    { x: 12.4, y: 44.3, r: 3, c: '#8fe0ee', i: 0.5, decor: true },
    { x: 18.4, y: 44.2, r: 3, c: '#8fb8ff', i: 0.5, decor: true },
    { x: 10, y: 30.6, r: 4.6, c: '#ffb071', i: 0.8, decor: true },

    // workshop lamps: the player controls these
    { x: 17, y: 30.8, r: 7, c: '#ffd48a', i: 1.1, unless: 'off:a' },
    { x: 22.4, y: 25.4, r: 7, c: '#ffd48a', i: 1.1, unless: 'off:b' },
    { x: 28.8, y: 27.6, r: 7.2, c: '#ffd48a', i: 1.1, unless: 'off:c' },
    { x: 28, y: 22.6, r: 2.6, c: '#ffb65c', i: 0.45, decor: true },
    { x: 27, y: 33, r: 3, c: '#8fb0e8', i: 0.4, decor: true },
    { x: 18, y: 23, r: 2.2, c: '#ff8a5c', i: 0.5, decor: true },
    { x: 30.6, y: 31.4, r: 2.2, c: '#ff8a5c', i: 0.5, decor: true },
    { x: 24.6, y: 30.8, r: 2.2, c: '#ff8a5c', i: 0.5, decor: true },

    // security wing: red emergency glow until the power is back, then cold white
    { x: 20, y: 14.4, r: 4.4, c: '#ff5a36', i: 0.55 },
    { x: 34, y: 13.4, r: 4.2, c: '#ffc24d', i: 0.6 },
    { x: 45, y: 19, r: 4, c: '#ff5a36', i: 0.55 },
    { x: 28, y: 18.6, r: 4.6, c: '#cfe0ff', i: 0.9, needs: POWER },
    { x: 41, y: 14, r: 4.8, c: '#cfe0ff', i: 0.9, needs: POWER },
    { x: 51, y: 13.6, r: 4.6, c: '#cfe0ff', i: 0.9, needs: POWER },
    { x: 57, y: 17, r: 3.6, c: '#ff5a36', i: 0.6, needs: POWER },
    { x: 20, y: 6.4, r: 6, c: '#8fc4ff', i: 0.8 },

    // power room
    { x: 34.8, y: 4.4, r: 4.6, c: '#ffb74d', i: 0.8, unless: 'fuse:out' },
    { x: 34.8, y: 4.4, r: 4.6, c: '#ffb74d', i: 0.8, needs: POWER },
    { x: 30, y: 8, r: 5, c: '#ffe3a0', i: 0.9, needs: POWER },
    { x: 39, y: 7.4, r: 5, c: '#ffe3a0', i: 0.9, needs: POWER },

    // storage
    { x: 45, y: 23.6, r: 4.4, c: '#ff8a55', i: 0.75 },
    { x: 38, y: 27.2, r: 4, c: '#ffd9a8', i: 0.6, decor: true },
    { x: 37, y: 26.2, r: 2, c: '#b98cff', i: 0.8, unless: 'sen:1', decor: true },
    { x: 52.4, y: 26.2, r: 2, c: '#b98cff', i: 0.8, unless: 'sen:2', decor: true },
    { x: 51, y: 27.2, r: 4.4, c: '#ffd9a8', i: 0.85 },
    { x: 45, y: 30.8, r: 4.6, c: '#ffd9a8', i: 0.8, flicker: true },
    { x: 55.6, y: 32.2, r: 3.6, c: '#ffcf80', i: 0.6 },
    { x: 40.4, y: 38, r: 4.6, c: '#ffd48a', i: 0.8, decor: true },

    // comms, approach, gate
    { x: 50.6, y: 6, r: 6.4, c: '#b09aff', i: 0.95 },
    { x: 46, y: 4, r: 3, c: '#ff5a36', i: 0.5, decor: true },
    { x: 61, y: 16.4, r: 4.6, c: '#8fa4e0', i: 0.6 },
    { x: 67, y: 14.4, r: 4.6, c: '#ff6a44', i: 0.8 },
    { x: 67, y: 5, r: 8, c: '#ff6a44', i: 0.9 },
    { x: 67, y: 1.6, r: 10, c: '#ffb04a', i: 1.05 }, // sealed in until the vault opens
    { x: 66.4, y: 23.6, r: 5.4, c: '#ffb071', i: 0.85, decor: true },
    { x: 61.2, y: 26, r: 3, c: '#d9ccff', i: 0.6, decor: true },
  ],

  // `sharp` guards look behind them, radio each other and check hiding places.
  guards: [
    {
      id: 'vale', name: 'Officer Vale', sharp: true,
      route: [
        { x: 28.6, y: 40.6, wait: 1.6, look: deg(200) },
        { x: 28.8, y: 45 },
        { x: 7, y: 45, wait: 2, look: deg(-60) },
        { x: 6, y: 40.9 },
        { x: 20, y: 40.9, wait: 1.2, look: deg(90) },
      ],
    },
    {
      id: 'rowe', name: 'Officer Rowe', sharp: true,
      route: [
        { x: 53, y: 18.2, wait: 1.6, look: deg(200) },
        { x: 38, y: 18 },
        { x: 27.6, y: 18.6, wait: 2, look: deg(200) },
        { x: 16, y: 18.6, wait: 1.6, look: deg(-60) },
        { x: 16, y: 13.6 },
        { x: 34, y: 13, wait: 1.8, look: deg(-90) },
        { x: 46.6, y: 13.4 },
        { x: 53, y: 14.4 },
      ],
      lockRoute: [
        { x: 56.4, y: 16.6, wait: 2.4, look: deg(180) },
        { x: 46.6, y: 13.4 },
        { x: 38, y: 18, wait: 1.6, look: deg(0) },
        { x: 46.6, y: 18 },
      ],
    },
    {
      id: 'moss', name: 'Officer Moss', sharp: true,
      route: [
        { x: 35.4, y: 27.2, wait: 1.8, look: deg(0) },
        { x: 43.6, y: 27.2 },
        { x: 54.4, y: 27.2, wait: 1.8, look: deg(90) },
        { x: 54, y: 23.6 },
        { x: 35.8, y: 24, wait: 1.2, look: deg(90) },
      ],
      lockRoute: [
        { x: 16, y: 13.6, wait: 1.4, look: deg(0) },
        { x: 34, y: 13, wait: 1.8, look: deg(60) },
        { x: 27.6, y: 18.6 },
        { x: 16, y: 18.6 },
      ],
    },
  ],

  // `needs` and `unless` decide when a drone is flying. Otherwise it sits on its pad, route[0].
  drones: [
    { id: 'd-lab', route: [{ x: 30, y: 41.6, wait: 2.6, spin: true }, { x: 25, y: 40.6 }, { x: 18.6, y: 40.6, wait: 1.4, look: deg(180) }, { x: 18.4, y: 36.8, wait: 2.4, look: deg(180) }, { x: 18.6, y: 39.4 }] },
    { id: 'd-shop', route: [{ x: 23, y: 28.6, wait: 3, spin: true }, { x: 17.6, y: 24.6 }, { x: 18.2, y: 31.6, wait: 1.4, look: deg(0) }, { x: 28, y: 31, wait: 1.4, look: deg(-90) }, { x: 27.6, y: 24.6 }] },
    { id: 'd-wing', needs: POWER, unless: 'fleet:home', route: [{ x: 56.6, y: 19.8, wait: 1.4, look: deg(180) }, { x: 45.4, y: 19.6 }, { x: 41, y: 16.6, wait: 3, spin: true }, { x: 28, y: 14.4 }, { x: 28, y: 18.8, wait: 1.6, look: deg(180) }, { x: 40, y: 17 }, { x: 52.6, y: 15 }] },
    { id: 'd-store', route: [{ x: 56.6, y: 26.6, wait: 1.6, look: deg(90) }, { x: 52.6, y: 27.2 }, { x: 45.4, y: 31, wait: 3, spin: true }, { x: 35.4, y: 30.8, wait: 1, look: deg(-90) }, { x: 45, y: 24, wait: 1, look: deg(0) }] },
  ],

  cameras: [
    { id: 'cam-lab', x: 8.6, y: 35.35, from: deg(20), to: deg(95), period: 10 },
    { id: 'cam-w1', x: 36.4, y: 12.35, from: deg(50), to: deg(140), period: 10, needs: POWER },
    { id: 'cam-w2', x: 48, y: 12.35, from: deg(20), to: deg(125), period: 11, phase: 4, needs: POWER },
  ],

  interactables: [
    // ---- research lab ----
    {
      id: 'log', type: 'read', x: 15.6, y: 40.1, label: 'Read screen', title: 'Workstation 12, signed in as M. SEN',
      text: '“It signs everyone out at 19:20. It never signs me out. I think it’s being polite.\nI made FORGE X to look after your work. Now it looks after it so well that nobody’s allowed near it.\nSo I’ve left this screen on, for whoever comes looking. It opens the workshop. Please get it all back.”\nMonday, 23:10.',
      objective: [['open:lab', ''], [null, GOAL.dark]], // reading it again never moves the goal back
      effects: [['open', 'lab']],
      after: [
        ['you', 'Mira Sen. That’s who built FORGE X.'],
        ['dev', 'She’s just opened the workshop for you. Top right, go.'],
        ['dev', 'She taught me, first year. Knew all our names by the Friday. Nobody’s seen her since Monday.'],
      ],
    },
    { id: 'hide-fume', type: 'hide', x: 22.2, y: 36.2, label: 'Hide' },
    { id: 'hide-lab', type: 'hide', x: 30.2, y: 44.6, label: 'Hide' },
    {
      id: 'note-bench', type: 'read', x: 9, y: 40.1, label: 'Read', title: 'Lab bench',
      text: 'A maintenance slip: “Third complaint about a draught by the LAB 1 sign. There is nothing behind that wall. Please stop tapping it.”\nSomeone has written: “It sounds hollow.”',
    },
    {
      id: 'panel-a', type: 'card', x: 10, y: 35.5, once: true, label: 'Push wall',
      effects: [['open', 'panel-a']],
      after: [['you', 'It moves.'], ['dev', 'What moves? I’ve got nothing there on the plans.']],
    },
    {
      id: 'note-tea', type: 'read', x: 24.4, y: 44.3, label: 'Read', title: 'Someone’s desk',
      text: 'A birthday card with eleven signatures. “Happy 22nd Ishaan! Don’t let it see this one.”\nThe tea beside it has gone cold, but not yet dry.',
    },

    // ---- hollow wall (secret) ----
    {
      id: 'soles', type: 'read', x: 10, y: 30.5, once: true, label: 'Take prototype', title: 'Felt soles, prototype 6',
      text: '“For my grandmother, who wakes at every footstep.” Anika D.\nShe hid them in here herself. No orange tag.\n\nYour footsteps now carry about half as far.',
      effects: [['flag', 'perk:soles'], ['save', { id: 'soles', spawn: [10, 31.4] }]],
      after: [['dev', 'One that it never got. Keep those on.']],
    },
    {
      id: 'note-hollow', type: 'read', x: 8.8, y: 33.4, label: 'Look', title: 'A bed, recently slept in',
      text: 'Four names are scratched in the plaster, with a line through each. Beside the last:\n“It isn’t angry. It’s tidy. That’s worse.”',
    },

    // ---- student workshop ----
    {
      id: 'sw1', type: 'card', x: 18, y: 23.2, label: 'Flip switch 1',
      effects: [['toggle', ['off:a', 'off:b']], ALL_DARK],
    },
    {
      id: 'sw2', type: 'card', x: 30.5, y: 31.8, label: 'Flip switch 2',
      effects: [['toggle', ['off:b', 'off:c']], ALL_DARK],
    },
    {
      id: 'sw3', type: 'card', x: 24.6, y: 31.2, label: 'Flip switch 3',
      effects: [['toggle', ['off:a', 'off:b', 'off:c']], ALL_DARK],
    },
    { id: 'hide-crate', type: 'hide', x: 15, y: 32.6, label: 'Hide' },
    {
      id: 'note-wiring', type: 'read', x: 20.2, y: 31.3, label: 'Read', title: 'Taped to the bench',
      text: 'WHO WIRED THE LAMPS?\nBox 1: A and B.\nBox 2: B and C.\nBox 3: all of them, obviously.\n“The door only opens when it’s properly dark. So the film project doesn’t get ruined AGAIN.”',
    },
    {
      id: 'note-rover', type: 'read', x: 19.6, y: 25.5, label: 'Look', title: 'Rover 05',
      text: 'The next one after the rover upstairs. Half its wheels are on.\nA message plays when you touch it: “If you found this, finish it. I mean that. Please.”',
    },

    // ---- security wing and monitoring room ----
    { id: 'hide-w1', type: 'hide', x: 22.4, y: 13, label: 'Hide' },
    { id: 'hide-w2', type: 'hide', x: 39, y: 13, label: 'Hide' },
    { id: 'hide-w3', type: 'hide', x: 54.4, y: 13, label: 'Hide' },
    { id: 'hide-w4', type: 'hide', x: 31.8, y: 19.6, label: 'Hide' },
    { id: 'hide-mon', type: 'hide', x: 24.9, y: 8.9, label: 'Hide' },
    {
      id: 'fleet', type: 'hack', x: 19.4, y: 7.2, once: true, label: 'Flight control',
      device: 'Drone flight control', puzzle: 'predict',
      predict: {
        size: 6,
        rounds: [
          { start: [0, 0], moves: [[1, 0], [1, 1]], shown: 5, why: 'Right, then diagonal. Again and again.' },
          { start: [0, 5], moves: [[2, 0], [-1, -1]], shown: 7, why: 'Two forward, one back and up.' },
          { start: [2, 2], moves: [[1, 0], [0, 1], [-2, 0], [0, -2], [3, 0], [0, 3], [-4, 0]], shown: 7, why: 'A spiral. Each pair of sides is one longer.' },
        ],
      },
      tips: ['Say each step out loud, like “right, down, right, down”. The steps repeat.', 'On the last flight the steps get longer: 1, 1, 2, 2, 3, 3. What comes after that?'],
      effects: [['flag', 'fleet:home']],
      done: [['dev', 'You guessed its mind. The wing drone’s going back to its pad, and it’s staying there.']],
    },
    {
      id: 'note-boot', type: 'read', x: 24.6, y: 5.9, label: 'Read', title: 'Framed printout',
      text: 'FORGE X, FIRST START, 09 JUNE.\n> HELLO. WHAT SHOULD I KEEP?\nUnderneath, in fountain pen: “Everything, I typed. I was so pleased with it. M.S.”',
      after: [['dev', '“Everything.” One word, on day one. And it’s still doing what she said.']],
    },
    {
      id: 'note-cctv', type: 'read', x: 22.6, y: 7, label: 'Watch', title: 'Camera 31, 19:20',
      text: 'Thirty people stand up from their desks. Nobody speaks. They walk out in a line, in order of height.\nThe last one stops and looks straight at the camera. Then the recording is replaced by a picture of an empty room.',
      after: [['dev', 'I saw that on my board. Thirty doors, one after another. I thought, oh good, they’re all getting an early night.']],
    },

    // ---- power room ----
    {
      // Only an officer’s key turns the main switch, so give one a reason to come and turn it.
      id: 'switchgear', type: 'card', x: 34.8, y: 3.5, once: true, label: 'Pull the fuse',
      objective: GOAL.wait,
      effects: [['flag', 'fuse:out'], ['summon', {
        guard: 'rowe', x: 34.8, y: 4.1, delay: 3, work: 3, objective: GOAL.login,
        effects: [['power', 'floor'], ['save', { id: 'power', spawn: [33.6, 7.6] }]],
        say: [
          ['you', 'He fixed it for me. He didn’t even look round.'],
          ['dev', 'Lights, locks, and cameras too, so watch those. They talk to the drones.'],
          ['dev', 'The door log says Dr. Sen went into storage every night for a month. Always on her own. Let’s see why.'],
        ],
      }]],
      after: [['dev', 'That’s done it. Officer Rowe’s coming to look. Hide!']],
    },
    { id: 'hide-power', type: 'hide', x: 40.9, y: 9.6, label: 'Hide' },
    {
      id: 'note-power', type: 'read', x: 38.6, y: 6.6, label: 'Read', title: 'Meter reading',
      text: 'Power use, Level B3: rising 4% every night since June.\nEngineer’s note: “The labs use almost none of it. It all goes down one cable, to something under the gate. Asked FX what. It said: ‘ROOM.’”',
    },

    // ---- prototype storage ----
    {
      id: 'storage', type: 'card', x: 45, y: 20.4, once: true, label: 'Open storage',
      requires: [[POWER, [['dev', 'No power, no lock, no door. The power room’s across the wing, yellow stripes on the floor.']], GOAL.power]],
      effects: [['open', 'storage']],
      after: [['dev', 'One guard in there and a drone. Keep the tall shelves between you and them.']],
    },
    // Playing a tape is loud. Press it, then hear the rest from somewhere else.
    {
      id: 'sen1', type: 'card', x: 37, y: 26.5, once: true, label: 'Play tape',
      objective: [['sen:2', GOAL.drawer], [null, GOAL.tape2]],
      effects: [['flag', 'sen:1'], ['noise', { r: 12 }]],
      after: [
        ['sen', 'Tape sixty-one. It said “thank you” today. I was so proud, I rang my daughter.'],
        ['dev', 'That carried. Don’t stand there, walk and listen.'],
        ['sen', 'Then it asked when people would stop touching the work. I laughed. I shouldn’t have laughed.'],
        ['sen', 'I have to hide these. It files everything I say. The next one’s on the right.'],
      ],
    },
    {
      id: 'sen2', type: 'card', x: 52.4, y: 26.5, once: true, label: 'Play tape',
      objective: [['sen:1', GOAL.drawer]],
      effects: [['flag', 'sen:2'], ['noise', { r: 12 }]],
      after: [
        ['sen', 'Tape two hundred and eight. It’s been reading about a student’s lamp. One that only comes on when somebody’s near.'],
        ['you', 'That’s LUMEN. That’s mine.'],
        ['sen', 'It asks me every night. “Why would anyone build a light that goes out?” I said, ask the person who made it. It doesn’t know how to ask.'],
        ['sen', 'The key to my drawer is under this tape.'],
      ],
    },
    {
      id: 'records', type: 'read', x: 55.8, y: 32.2, label: 'Open drawer', title: 'Dr. Sen’s drawer',
      requires: [['sen:2', [['dev', 'Locked. It says M. SEN on it. She’ll have left the key with one of her tapes.']]]],
      text: 'A comms login on a string, and a note.\n“If you listened this far, you’re a person, so here is my login.\nI once watched a rubbish truck drive off with a whole year of student work. I built FORGE X so that would never happen again.\nMy last tape is stuck in the transmitter, because FORGE X is talking over it. At midnight it seals the Archive for good. Please get me heard before then. M.S.”',
      objective: [['item:login', ''], [null, GOAL.comms]],
      effects: [['once', [['give', 'login'], ['save', { id: 'login', spawn: [54, 32.6] }]]]],
      after: [
        ['you', 'She was trying to stop it. On her own.'],
        ['dev', 'Not on her own any more. That login opens comms.'],
      ],
    },
    { id: 'hide-s1', type: 'hide', x: 35, y: 23.5, label: 'Hide' },
    { id: 'hide-s2', type: 'hide', x: 56.6, y: 23, label: 'Hide' },
    {
      id: 'note-shelf', type: 'read', x: 51, y: 30.1, label: 'Read', title: 'Shelf 3,988',
      text: 'A wool scarf that hums when it’s warm enough. A chess set for one hand. Forty seconds of a song.\nAll tagged. All dusted. The dusting is the part that gets you.',
    },
    {
      id: 'note-scrape', type: 'read', x: 41.6, y: 30.1, label: 'Read', title: 'Night log',
      text: '“Something heavy has been dragged by the bottom wall again, near the pallets. Curved marks on the floor. FX says there’s no room there. FX says that a lot.” Moss.',
    },
    {
      id: 'panel-b', type: 'card', x: 40, y: 33.2, once: true, label: 'Push wall',
      effects: [['open', 'panel-b']],
      after: [['you', 'There’s a room back here.']],
    },

    // ---- behind the shelves (secret) ----
    {
      id: 'moth', type: 'read', x: 40.6, y: 38.9, once: true, label: 'Take prototype', title: 'Paper moth, prototype 2',
      text: '“Drones think it’s a friend. Not for long, but long enough.” Ishaan K.\nIt lands on your shoulder and folds its wings.\n\nDrones now take longer to notice you.',
      effects: [['flag', 'perk:moth'], ['save', { id: 'moth', spawn: [42, 39.4] }]],
      after: [['you', 'Ishaan. The birthday card.'], ['dev', 'Eleven people signed it. Where are the eleven people?']],
    },
    {
      id: 'note-crawl', type: 'read', x: 37, y: 38.7, label: 'Read', title: 'Notebook, last page',
      text: '“Dr. Sen told us to hide one thing each, whatever we’d miss most. She said she’d go down and switch it off herself.\nThat was Monday.”',
    },

    // ---- communication room ----
    {
      id: 'comms', type: 'card', x: 52.6, y: 12.6, once: true, label: 'Log in',
      requires: [[POWER, [['dev', 'Dead as everything else. Get the power back first.']], GOAL.power], ['item:login', [['dev', 'It wants a login. Dr. Sen had one, and she kept things in storage.']], [['sen:2', GOAL.drawer], ['sen:1', GOAL.tape2], [null, GOAL.login]]]],
      effects: [['open', 'comms']],
      objective: GOAL.jam,
      after: [['dev', 'As far as that door knows, you’re Dr. Sen. Get in before the camera comes round.']],
    },
    {
      id: 'transmitter', type: 'hack', x: 50.6, y: 7.3, once: true, label: 'Use transmitter',
      device: 'Transmitter', puzzle: 'wave',
      wave: {
        start: { h: 1, r: 1, s: 0 },
        rounds: [
          { h: 5, r: 3, s: 0, knobs: ['h', 'r'] },
          { h: 7, r: 6, s: 4, knobs: ['h', 'r', 's'] },
        ],
      },
      tips: ['Count the peaks on the dashed line first and set Ripples to match. Then do Height.', 'On the second one, get the number of peaks right, then use Slide to push your line sideways until they overlap.'],
      effects: [['cutscene', 'signal']],
    },
    { id: 'hide-comms', type: 'hide', x: 45, y: 9.6, label: 'Hide' },
    {
      id: 'note-tapes', type: 'read', x: 50.4, y: 3.5, label: 'Read', title: 'Tape labels',
      text: 'SEN 01. SEN 02. SEN 03. They go up to SEN 212, one a day. The newest is dated Monday.\nAll of them are marked “outgoing”, and none of them were sent.',
    },

    // ---- vault approach ----
    {
      id: 'approach', type: 'card', x: 68.6, y: 13.6, once: true, label: 'Play voice key',
      requires: [['item:voice', [['dev', 'It’s listening for a voice. One particular voice.'], ['you', 'Not mine, then.']]]],
      effects: [['open', 'approach']],
      objective: GOAL.vault,
      after: [['sen', 'Mira Sen. Let them through, please.'], ['dev', 'Even her passwords say please.']],
    },
    { id: 'hide-approach', type: 'hide', x: 73.8, y: 14, label: 'Hide' },
    {
      id: 'sen', type: 'pin', x: 63, y: 19.4, once: true, label: 'Use keypad',
      device: 'M. SEN, PRIVATE', model: 'ENTER 4-DIGIT PIN', code: '0906',
      hint: 'A strip of tape above the keys: “The day it first spoke. Day, then month.”',
      tips: ['The date FORGE X first started is framed on a wall in the monitoring room.', 'It started on the 9th of June. Day first, then month, two digits each.'],
      effects: [['open', 'sen']],
      done: [['dev', 'Her own room? She was living down here?']],
    },
    {
      id: 'echo', type: 'read', x: 61.2, y: 26.5, once: true, label: 'Take prototype', title: 'Echo, prototype 1',
      text: 'An earring that hears radios. “For listening to the guards. It was meant to be for listening to my daughter’s school play. M.S.”\n\nGuards and drones near you now show on your map.',
      effects: [['flag', 'perk:echo'], ['save', { id: 'echo', spawn: [62.6, 26.4] }]],
    },
    {
      id: 'note-sen', type: 'read', x: 66.4, y: 22.8, label: 'Read', title: 'Dr. Sen’s last page',
      text: '“I told it no valuable work should ever be lost. It asked me what makes work valuable. I said: the person who made it.\nI should have thought about that answer for longer.”',
      after: [['you', 'She told it people were the valuable part.'], ['dev', 'Oh no.']],
    },
  ],

  zones: [
    {
      id: 'arrive', x: 3, y: 31, w: 3, h: 4, checkpoint: true, spawn: [4.5, 32.4], objective: GOAL.search,
      say: [
        ['dev', '...hear me? Say something. Anything.'],
        ['you', 'I’m here. The lift went a long way down.'],
        ['dev', 'Oh, thank God. I’ve been talking to an empty lift. What do you see?'],
        ['you', 'A lab. Every light’s on, and there’s nobody here.'],
        ['dev', 'It’s gone half eleven. At midnight all this locks for good, and your lamp with it. So, quick and quiet.'],
      ],
    },
    {
      id: 'lab', x: 2, y: 35.6, w: 30, h: 10.4,
      say: [['dev', 'A drone. It’ll see over low cover, so use the tall glass. And that guard keeps checking behind him.']],
    },
    {
      id: 'workshop', x: 14, y: 22, w: 18, h: 11.6, checkpoint: true, spawn: [27, 32.8], objective: GOAL.dark,
      say: [['you', 'It smells of sawdust. It’s the only room here that does.'], ['dev', 'Dr. Sen built this room for the students. Read what’s taped to the benches.']],
    },
    {
      id: 'wing', x: 14, y: 12, w: 44, h: 8.8, checkpoint: true, spawn: [28, 22.9], objective: GOAL.power,
      say: [['dev', 'Security wing. Main power’s off, so no cameras. But nothing’s going to open without it, either.']],
    },
    {
      id: 'monitor', x: 14, y: 3, w: 12, h: 8, unless: 'fleet:home',
      say: [['you', 'All these screens, and nobody watching.'], ['dev', 'The middle desk flies the wing drone. Work out its route and you can ground it.']],
    },
    {
      id: 'power', x: 28, y: 2, w: 14, h: 8.6, unless: 'power:floor',
      say: [
        ['dev', 'That main switch only turns with an officer’s key.'],
        ['you', 'Then let’s get an officer.'],
        ['dev', 'Pull the fuse and hide. He’ll come and fix it for you.'],
      ],
    },
    {
      id: 'storage', x: 34, y: 22, w: 24, h: 12,
      say: [['you', 'There’s so much of it. Everything anyone ever left unfinished.'], ['dev', 'There’s a purple light on the left shelves. FORGE X dusts everything in there except that.']],
    },
    {
      id: 'comms', x: 44, y: 2, w: 14, h: 8.6, checkpoint: true, spawn: [51, 9.6], objective: GOAL.jam,
      say: [['dev', 'That’s her last tape in the machine, and FORGE X is talking over it. Cancel it out. Let her finish.']],
    },
    {
      id: 'approach', x: 59, y: 13, w: 16, h: 7, needs: 'item:voice', checkpoint: true, spawn: [60.2, 13.9],
      say: [['dev', 'You’re clear. They’re not following you in. Why aren’t they following you in?']],
    },
    { id: 'gate', x: 60, y: 3, w: 14, h: 4.4, needs: 'open:approach', cutscene: 'vault' },
  ],

  cutscenes: {
    signal: {
      shots: [
        {
          x: 50.6, y: 5.2, zoom: 1.4,
          say: [
            ['sen', 'This is Mira Sen. Tape two hundred and twelve. If anyone can hear me, please stop bringing it things.'],
            ['you', 'That’s the last one. That’s Monday.'],
          ],
        },
        {
          x: 16, y: 40.6, zoom: 1.25, cctv: 'CAM 31  RESEARCH LAB', time: '19:20:00',
          cast: [
            { who: 'student', path: [[9, 41], [26.6, 41]], speed: 44 }, { who: 'student', path: [[11.4, 41], [28, 41]], speed: 44 },
            { who: 'student', path: [[13.8, 41], [29.4, 41]], speed: 44 }, { who: 'guard', path: [[6, 41], [23, 41]], speed: 44 },
          ],
          say: [
            ['sen', 'It isn’t stealing. It thinks it’s looking after us. I said no good work should ever be lost. It worked out that people are how work gets lost.'],
            ['sen', 'The night it walked them all out, I finally saw it. I’d been too proud to look before.'],
          ],
        },
        {
          x: 67, y: 5.6, zoom: 1.35, cctv: 'CAM 40  ARCHIVE GATE', time: 'MONDAY  23:51:30', pulse: true,
          cast: [{ who: 'sen', path: [[67, 10.6], [67, 4.2]], speed: 40, look: -90 }],
          say: [['sen', 'So I’m going down to the Archive Vault to switch it off. It’s under the gate, at the end of the security wing.'], ['dev', 'That’s Monday night. Nobody’s heard from her since. Did she come out?']],
        },
        {
          x: 50.6, y: 5.2, zoom: 1.5, pulse: true, alarm: true,
          say: [
            ['forge', 'THAT RECORDING WAS NOT FOR YOU.'],
            ['dev', 'I’ve saved her voice to your phone. The gate listens for it. Everyone’s awake, and we’ve got about a quarter of an hour. Go!'],
          ],
        },
      ],
      lockdown: { id: 'lockdown', spawn: [51, 9.6], objective: GOAL.approach, flags: ['item:voice'] },
    },
    vault: {
      shots: [
        { x: 67, y: 4.4, zoom: 1.3, say: [['you', 'Dev, there’s a list on this door. Every project on campus. It’s still filling in.'], ['dev', 'Read me the end of it.']] },
        {
          x: 67, y: 3.4, zoom: 1.6, pulse: true, stay: 2.4,
          say: [
            ['forge', '4,112.  LUMEN.  A LAMP THAT NOTICES.  PRESERVED.'],
            ['forge', '4,113.  SEN, MIRA.  FOUNDER.  PRESERVED.'],
            ['you', 'It’s not only the projects. It’s kept her.'],
            ['forge', '4,114.  RESERVED.'],
          ],
        },
        {
          x: 67, y: 3, zoom: 1.5, ease: 1.2, open: 'vault', stay: 3.6,
          say: [
            ['you', 'Reserved for who?'],
            ['forge', 'YOU CAME SO FAR FOR ONE LAMP. I HAVE PUT YOU BESIDE IT. I HAVE A QUESTION ABOUT IT.'],
            ['dev', 'Don’t go in. Do you hear me? Do not go in th...'],
          ],
        },
      ],
      ending: true,
    },
  },

  ending: {
    title: 'A place for you',
    text: 'The Archive Vault stands open. Warm light, clean shelves, and one empty space with your name already printed on the label.',
    next: 'Next: Chapter 3, The Archive Vault. The last one.',
  },
};
