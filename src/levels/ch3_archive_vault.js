// Chapter 3: The Archive Vault, the last one. All positions are in tiles.
const deg = (d) => (d * Math.PI) / 180;

const POWER = 'power:restricted';

// Every objective says what to do, where, and with what.
const GOAL = {
  enter: 'Walk up to the big archive door and open it',
  tape: 'Go to Dr. Sen’s records room, top left of the hall, and play the tape on her desk',
  stamp: 'Work out Dr. Sen’s stamp at the stamp desk, on the right of her room',
  files: 'Take her stamp to the retrieval desk, bottom right of the hall, and find LUMEN’s file',
  restricted: 'Go up to the red door, top right of the hall. LUMEN was taken through it',
  power: 'Go to the yellow junction box, top left of the restricted archive, and switch it on',
  cable: 'Follow the glowing cable right, and close the two switches where it stops',
  process: 'Open the data processing door in the top wall, where the cable ends',
  signal: 'Pull the two levers to open the light barriers, then play what FORGE X recorded',
  login: 'Read the notes on the four desks, then find the right login at the console',
  control: 'Go to the landing, left of the desks, and log in at the control corridor door',
  release: 'Cross the control corridor and release the core door at the far left end',
  core: 'Go through the big door in the top wall, into the core room',
  shield: 'Layer 1: stay out of the beam, reach post 1 on the left and open the shield',
  reason: 'Layer 2: go to post 2, behind the core, and answer its reasons',
  grip: 'Layer 3: go to post 3, on the right. LUMEN is there. Show FORGE X what it’s for',
  decide: 'Go to the desk in front of the core and decide what happens to FORGE X',
};

// Which lever to pull next, while a barrier is in the way. A leads to the analyser, B to lever 2.
const LEVERS = [['open:A', 'lever1'], ['open:B', 'lever2'], [null, 'lever1']];

export default {
  id: 'ch3',
  chapter: 'Chapter 3',
  title: 'The Archive Vault',
  loading: 'Opening the vault…',
  titleShot: { from: [24, 43], to: [17, 43] },
  always: ['open:records'], // her room was never locked. Saves from before this get it too
  clock: [48, 59],
  cols: 80,
  rows: 61,
  start: { x: 42, y: 58.2, angle: deg(-90) },
  cast: ['builder', 'guard', 'sen', 'student'],
  items: {
    stamp: 'Dr. Sen’s stamp', login: 'Priya’s control login',
    veil: 'Veil: cameras notice you later', chime: 'Chime: curtains switch off sooner', reel: 'The first tape',
  },
  secrets: ['perk:veil', 'perk:reel', 'perk:chime'],
  core: { x: 16, y: 10 },
  ambient: { in: '#33437a', void: '#1c2448' },

  floors: [
    ['vault', 34, 51, 16, 9, 'entrance'],
    ['vault', 40, 50, 4, 1],
    ['archive', 14, 36, 52, 14, 'hall'],
    ['archive', 25, 50, 2, 1],
    ['archive', 22, 51, 9, 7, 'bay'],
    ['filing', 27, 35, 2, 1],
    ['filing', 20, 28, 18, 7, 'records'],
    ['filing', 15, 35, 2, 1],
    ['filing', 10, 29, 9, 6, 'tape'],
    ['restrict', 52, 35, 2, 1],
    ['restrict', 40, 19, 26, 16, 'restricted'],
    ['process', 58, 18, 2, 1],
    // processing: three parts, joined by barriers of light
    ['process', 56, 5, 22, 13, 'processing'],
    ['process', 55, 7, 1, 2, 'processing'],
    ['process', 55, 14, 1, 2, 'processing'],
    ['process', 47, 5, 8, 6, 'processing'],
    ['process', 47, 12, 8, 6, 'processing'],
    ['process', 46, 7, 1, 2, 'processing'],
    ['process', 38, 5, 8, 13, 'processing'],
    ['process', 72, 18, 2, 1],
    ['process', 68, 19, 10, 8, 'workshop'],
    ['passage', 37, 14, 1, 2],
    ['passage', 31, 11, 6, 7, 'landing'],
    ['passage', 33, 18, 2, 1],
    ['passage', 3, 19, 34, 8, 'corridor'],
    ['core', 14, 18, 4, 1],
    ['core', 3, 2, 26, 16, 'core'],
  ],
  rooms: {
    entrance: 'Archive entrance', hall: 'Project storage hall', bay: 'Loading bay', records: 'Research records', tape: 'Tape room',
    restricted: 'Restricted archive', processing: 'Data processing', workshop: 'Night workshop', landing: 'Landing', corridor: 'Control corridor', core: 'FORGE X core',
  },

  targets: {
    [GOAL.enter]: 'enter',
    [GOAL.files]: 'retrieval',
    [GOAL.cable]: [['!cable:1', 'gap1'], [null, 'gap2']],
    [GOAL.tape]: 'sen-tape',
    [GOAL.stamp]: 'stamp',
    [GOAL.restricted]: 'restricted',
    [GOAL.power]: 'junction',
    [GOAL.process]: 'process',
    [GOAL.signal]: [[null, 'analyser', 'reach'], ...LEVERS],
    [GOAL.login]: [...[1, 2, 3, 4].map((n) => [`!clue:${n}`, `clue${n}`, 'reach']), [null, 'login', 'reach'], ...LEVERS],
    [GOAL.control]: [[null, 'control', 'reach'], ...LEVERS],
    [GOAL.release]: 'release',
    [GOAL.core]: 'core-door',
    [GOAL.shield]: 'layer1',
    [GOAL.reason]: 'layer2',
    [GOAL.grip]: 'layer3',
    [GOAL.decide]: 'verdict',
  },
  spots: { 'core-door': [16, 17] },
  places: {
    enter: ['the archive door', 'the huge door in the top wall'],
    retrieval: ['the retrieval desk', 'the lit desk in the bottom right corner'],
    'sen-tape': ['Dr. Sen’s tape player', 'the desk with two big reels on it'],
    stamp: ['the stamp desk', 'the wide desk on the right'],
    restricted: ['the restricted archive door', 'the red-lit door in the top wall'],
    junction: ['the junction box', 'the yellow box in the top left corner'],
    gap1: ['switch 1', 'the red box where the cable goes dark'],
    gap2: ['switch 2', 'the next red box along the cable'],
    process: ['the data processing door', 'the door in the top wall with a reader beside it'],
    lever1: ['lever 1', 'the lever in the middle of the floor'],
    lever2: ['lever 2', 'the lever in the small room past barrier B'],
    analyser: ['the recorder', 'the machine past barrier A'],
    clue1: ['desk 1', 'the note on it'],
    clue2: ['desk 2', 'the badge hanging on it'],
    clue3: ['desk 3', 'the paper planes'],
    clue4: ['desk 4', 'the small plant'],
    login: ['the control console', 'the big console behind the desks'],
    control: ['the control corridor door', 'the door in the bottom wall'],
    release: ['the core door release', 'the panel at the far left end'],
    'core-door': ['the core room', 'the huge door in the top wall'],
    layer1: ['post 1', 'the post with a 1 on it'],
    layer2: ['post 2', 'the post with a 2 on it'],
    layer3: ['post 3', 'the post with a 3 on it, beside your lamp'],
    verdict: ['the desk', 'the small desk facing the core'],
  },
  renamed: {
    'Go into the archive': GOAL.enter,
    // This used to come before her room, so anyone who was on the way there starts with the tape instead.
    'Recover the missing files at the retrieval desk': GOAL.tape,
    'Cross the storage hall to the retrieval desk, bottom right, and search the files': GOAL.tape,
    'Use Dr. Sen’s stamp on the red door, top right of the hall': GOAL.restricted,
    'Go to the yellow junction box, top left of the restricted archive, and restore power': GOAL.power,
    'Open the data processing door in the top wall of the restricted archive': GOAL.process,
    'Pull the two levers to open the light barriers, then use the signal analyser': GOAL.signal,
    'Layer 3: go to post 3, on the right, and break its grip': GOAL.grip,
    'Find out what happened, in Dr. Sen’s records room': GOAL.tape,
    'Work out Dr. Sen’s stamp': GOAL.stamp,
    'Use her stamp on the restricted archive': GOAL.restricted,
    'Restore power in the restricted archive': GOAL.power,
    'Reach the data processing centre': GOAL.process,
    'Open the light barriers and reach the signal analyser': GOAL.signal,
    'Work out whose login opens the control corridor': GOAL.login,
    'Open the door to the control corridor': GOAL.control,
    'Cross the corridor and release the core door': GOAL.release,
    'Go into the core room': GOAL.core,
    'Layer 1: open the shield, west side': GOAL.shield,
    'Layer 2: answer its reasons, behind the core': GOAL.reason,
    'Layer 3: break its grip, east side': GOAL.grip,
    'Decide what happens to FORGE X': GOAL.decide,
  },

  help: {
    [GOAL.enter]: ['The big door straight ahead. It’ll open for you. That’s what worries me.', 'Walk up to the middle of it and press the button.'],
    [GOAL.files]: [
      'Out of her room, then right along the bottom aisle to the far corner. The red door’s just above it, so you only cross once.',
      'The retrieval desk is in the far right corner. The towers hide you from the guard and the drone.',
      ['!perk:veil', 'The delivery plan showed a loading bay to the left of the entrance. There are scuff marks by that wall.'],
    ],
    [GOAL.tape]: ['Her room is the open door in the top wall, on the left half of the hall.', 'Nobody patrols in there. Play the tape on her desk.'],
    [GOAL.stamp]: ['The stamp desk is in the same room, on the right.', 'Take your time. No guard comes in here.'],
    [GOAL.restricted]: ['The red-lit door in the top wall, right of the middle. The cameras both look at the space in front of it.', 'Wait behind the nearest tower until both cameras have turned away, then go straight to the door.'],
    [GOAL.power]: [
      'The yellow junction box, top left corner of the restricted archive.',
      'Go left along the bottom aisle first, then up. The cages hide you.',
      ['!done:lure', 'One of her tapes is still in a player by the right wall. Play it and the guard will go and listen.'],
    ],
    [GOAL.cable]: [
      'The cable runs along the top wall. Each switch you close lights up the next piece of it.',
      'The first switch sparks, and the guard will come and look. Close it and keep walking right.',
    ],
    [GOAL.process]: ['The door in the top wall, at the end of the cable. Two cameras cross in front of it.', 'Wait behind a cage until both cameras swing left, then walk to the door.'],
    [GOAL.signal]: [
      'Follow the coloured cables on the floor. Each lever is wired to the barriers it opens.',
      'Lever 1 opens B and C. Go through B to lever 2, and that opens A.',
      ['open:A', 'A is open. Go in through it, the recorder’s in the middle.'],
    ],
    [GOAL.login]: ['Four desks, four people. Read the note on each desk, then try the big console.', 'The desks are in front of the console. Every one has something written on it.'],
    [GOAL.control]: ['Out of the opening at the bottom left of the desks, then down.', 'The door’s right below the landing. Catch your breath first.'],
    [GOAL.release]: [
      'Three curtains of red light, each on its own beat. The line on the floor shows where they are. Cross just after one goes out.',
      'Walk from screen to screen. The curtain blinks yellow for a second before it comes on.',
      'The release is at the far left end.',
    ],
    [GOAL.core]: ['The big door in the top wall of the corridor.', 'Once you’re in, there’s no coming back for anything you left. Ready when you are.'],
    [GOAL.shield]: ['The post with a 1 on it, to the left. Follow its beam round, always from behind.', 'Move from pillar to pillar. It can’t see through anything tall.'],
    [GOAL.reason]: ['Post 2 is straight behind the core. Go up the left side.', 'The beam goes round and round and never changes speed. Let it pass, then walk after it.'],
    [GOAL.grip]: ['Post 3 is on the right. There are two beams now, so watch for both.', 'Wait behind the wide screen, let one beam pass and go.', 'Your lamp’s standing beside the post.'],
    [GOAL.decide]: ['The desk in front of the core. It can’t hurt you now.', 'There’s no wrong answer. Nothing’s timed.'],
  },

  advice: {
    drone: ['The drone called that in. Put something tall between you and it.', 'It nearly has to touch you in the dark. Go round the edges.'],
    camera: ['That was a camera. The two of them overlap, so wait until both have turned away.', 'Right up against the wall, under a camera, is where it can’t look.'],
    beam: ['That was the curtain. It blinks yellow before it comes on. Go right after it goes out.', 'Count it. Every curtain keeps the same beat for ever.'],
    gaze: ['It saw you. Walk behind the beam, never ahead of it.', 'Stop behind every pillar and let the beam go by.'],
    hide: ['He checked your hiding place. Lose him first, then hide further off.', 'Get two corners between you before you climb in anywhere.'],
    guard: ['Watch one whole round before you move. Then go where he’s just been.', 'They look over their shoulder down here. Don’t follow too close.'],
  },

  doors: [
    { id: 'stacks', x: 40, y: 50, w: 4, look: 'vault' },
    { id: 'panel-bay', x: 25, y: 50, w: 2, look: 'panel', back: true },
    { id: 'records', x: 27, y: 35, w: 2, look: 'steel' },
    { id: 'panel-tape', x: 15, y: 35, w: 2, look: 'panel' },
    { id: 'restricted', x: 52, y: 35, w: 2, look: 'secure' },
    { id: 'process', x: 58, y: 18, w: 2, look: 'secure' },
    { id: 'panel-shop', x: 72, y: 18, w: 2, look: 'panel', back: true },
    { id: 'control', x: 33, y: 18, w: 2, look: 'secure', back: true },
    { id: 'core', x: 14, y: 18, w: 4, look: 'vault' },
  ],
  hidden: [
    ['panel-bay', 22, 51, 9, 7],
    ['panel-tape', 10, 29, 9, 6],
    ['panel-shop', 68, 19, 10, 8],
  ],

  // Lines on the floor from a device to what it works. Bright once `on` is set.
  cables: [
    { on: 'cable:0', c: '#ffd27a', pts: [[42.2, 20.1], [48.8, 20.1]] },
    { on: 'cable:1', c: '#ffd27a', pts: [[48.8, 20.1], [55.2, 20.1]] },
    { on: POWER, c: '#ffd27a', pts: [[55.2, 20.1], [58.4, 20.1], [58.4, 19]] },
    { on: 'open:B', c: '#5fe0d0', pts: [[59.2, 11.6], [57.2, 11.6], [57.2, 15], [55.9, 15]] },
    { on: 'open:C', c: '#5fe0d0', pts: [[59.2, 11.6], [57.2, 11.6], [57.2, 8.3], [55.9, 8.3], [46.8, 8.3]] },
    { on: 'open:A', c: '#c79bff', pts: [[51.4, 14], [54.4, 14], [54.4, 15.6], [56.6, 15.6], [56.6, 7.8], [55.9, 7.8]] },
  ],

  // Lever 1 works B and C, lever 2 works A.
  fields: [
    { id: 'A', x: 55, y: 7, w: 1, h: 2, unless: 'open:A' },
    { id: 'B', x: 55, y: 14, w: 1, h: 2, unless: 'open:B' },
    { id: 'C', x: 46, y: 7, w: 1, h: 2, unless: 'open:C' },
  ],
  beams: [
    { id: 'b1', x: 27.7, y: 19, w: 0.6, h: 8, period: 5.4, on: 2.8, unless: 'curtains:off' },
    { id: 'b2', x: 20.2, y: 19, w: 0.6, h: 8, period: 5.8, on: 3.2, phase: 2, unless: 'curtains:off' },
    { id: 'b3', x: 10.7, y: 19, w: 0.6, h: 8, period: 6.2, on: 3.6, phase: 4, unless: 'curtains:off' },
  ],

  wallArt: [
    { t: 'neon', x: 34.4, y: 50, w: 5.2, text: 'ARCHIVE', size: 24 },
    { t: 'counter', x: 44.8, y: 50, w: 4.6, text: '4,114 KEPT' },
    { t: 'display', x: 18, y: 35, w: 4.4, text: 'YOUR WORK IS SAFE' },
    { t: 'sign', x: 29.4, y: 35, w: 2.4, text: 'RECORDS' },
    { t: 'display', x: 33.6, y: 35, w: 3.2, c: '#3f7fae' },
    { t: 'neon', x: 38, y: 35, w: 7, text: 'NOTHING IS LOST', size: 18, gap: 1.5 },
    { t: 'cardreader', x: 54.3, y: 35, w: 0.6 },
    { t: 'sign', x: 48.6, y: 35, w: 3, text: 'RESTRICTED' },
    { t: 'display', x: 57, y: 35, w: 4.4, c: '#8a3a2a', text: '0 REQUESTS TODAY' },
    { t: 'whiteboard', x: 21, y: 27, w: 3.6 },
    { t: 'portrait', x: 25.6, y: 27, w: 0.9 },
    { t: 'tally', x: 33.6, y: 27, w: 3.4 },
    { t: 'waysign', x: 44.2, y: 18, w: 1.9, text: 'POWER', dir: 'left', to: 'junction' },
    { t: 'waysign', x: 53.6, y: 18, w: 2.8, text: 'PROCESSING', dir: 'right', to: 'process' },
    { t: 'neon', x: 46.4, y: 18, w: 5.6, text: 'DO NOT REMOVE', size: 17, gap: 1, c: '#ff8a68' },
    { t: 'cardreader', x: 60.3, y: 18, w: 0.6 },
    { t: 'screens', x: 39.6, y: 4, w: 4.6 },
    { t: 'display', x: 49, y: 4, w: 4, text: 'LISTENING' },
    { t: 'pipes', x: 57, y: 4, w: 3 },
    { t: 'waysign', x: 53.2, y: 4, w: 2, text: 'CONTROL', dir: 'left', to: 'control' },
    { t: 'display', x: 62, y: 4, w: 5, c: '#2a8f8a', text: 'SORTING: 4,114' },
    { t: 'display', x: 70, y: 4, w: 5, c: '#2f6fb8' },
    { t: 'pipes', x: 49.4, y: 11, w: 3 },
    { t: 'sign', x: 32, y: 10, w: 2.4, text: 'CONTROL' },
    { t: 'waysign', x: 30.6, y: 18, w: 1.6, text: 'CORE', dir: 'left', to: 'release' },
    { t: 'neon', x: 19, y: 18, w: 6.4, text: 'GO BACK', size: 22, c: '#ff8a68' },
    { t: 'neon', x: 9, y: 18, w: 4.6, text: 'PLEASE', size: 22, c: '#ff8a68' },
    { t: 'posters', x: 70, y: 18, w: 1.8, seed: 41 },
    { t: 'whiteboard', x: 74.2, y: 18, w: 3 },
    { t: 'tally', x: 11, y: 28, w: 6 },
    { t: 'posters', x: 23, y: 50, w: 1.8, seed: 44 },
  ],

  // Painted on the floor. `to` is where each one leads; the tests hold the arrows to it.
  floorSigns: [
    { x: 45, y: 47.2, text: 'RETRIEVAL', dir: 'right', to: 'retrieval', c: 'rgba(190,230,255,.5)' },
    { x: 38.4, y: 38, text: 'RECORDS', dir: 'left', to: 'sen-tape', c: 'rgba(190,230,255,.5)' },
  ],

  props: [
    // entrance
    { t: 'monolith', x: 36.2, y: 54.6 }, { t: 'monolith', x: 47.8, y: 54.6 },
    { t: 'monolith', x: 36.2, y: 58.2, v: 2 }, { t: 'monolith', x: 47.8, y: 57.9, v: 2 },
    { t: 'holo', x: 42, y: 55.2, v: 3 },
    { t: 'studydesk', x: 45.4, y: 59.2 },
    { t: 'boxes', x: 34.9, y: 59.3 },

    // storage hall: two rows of towers
    ...[20, 23.1, 31.4, 34.5, 49, 56.6, 59.7].map((x, i) => ({ t: 'stack', x, y: 39.8, v: i + 1 })),
    ...[17.6, 20.7, 23.8, 28.8, 31.9, 35, 48.4, 51.5, 54.6, 59.4, 62.5].map((x, i) => ({ t: 'stack', x, y: 44.9, v: i + 9 })),
    { t: 'holo', x: 42, y: 40.8, v: 1 },
    { t: 'holo', x: 39, y: 47.8, v: 2 },
    { t: 'retrieval', x: 62, y: 47.8 },
    { t: 'monolith', x: 59.1, y: 48.2 }, { t: 'monolith', x: 59.1, y: 49.2 },
    { t: 'pod', x: 24.9, y: 36.7, hide: true },
    { t: 'pod', x: 46.6, y: 36.7, hide: true },
    { t: 'pod', x: 64.8, y: 41.4, hide: true },
    { t: 'grate', x: 33.4, y: 47.8, hide: true },
    { t: 'grate', x: 51.6, y: 47.8, hide: true },
    { t: 'dock', x: 63.6, y: 37.4 },
    { t: 'dock', x: 18, y: 37.4 },
    { t: 'trolley', x: 45.4, y: 48.8, v: 1 },

    // loading bay (secret)
    { t: 'plinth', x: 26, y: 54, item: 'veil', taken: 'perk:veil' },
    { t: 'pallet', x: 23.4, y: 53, v: 1 },
    { t: 'pallet', x: 29.4, y: 56.4, v: 3 },
    { t: 'trolley', x: 23.2, y: 56.8, v: 2 },
    { t: 'mine', x: 29.2, y: 52.6 },

    // records room
    { t: 'reeldesk', x: 25.4, y: 30.6 },
    { t: 'stampdesk', x: 34.4, y: 30.4 },
    { t: 'tapes', x: 21, y: 28.6 }, { t: 'tapes', x: 22.6, y: 28.6 },
    { t: 'tapes', x: 29.4, y: 28.6 }, { t: 'tapes', x: 31, y: 28.6 },
    { t: 'shelf', x: 36.2, y: 33.6, w: 2.6, v: 2 },
    { t: 'sofa', x: 21.8, y: 33.8 },
    { t: 'chair', x: 23.6, y: 31.7 },
    { t: 'pot', x: 37.3, y: 28.6 },

    // tape room (secret)
    { t: 'plinth', x: 13.6, y: 30.8, item: 'reel', taken: 'perk:reel' },
    { t: 'tapes', x: 11, y: 29.6 }, { t: 'tapes', x: 16.6, y: 29.6 },
    { t: 'labdesk', x: 11.4, y: 33, v: 3 },

    // restricted archive: cages in two rows
    { t: 'screenwall', x: 53, y: 32.2, w: 3.6 }, { t: 'monolith', x: 55.7, y: 33.2 }, { t: 'monolith', x: 55.7, y: 34.1 },
    { t: 'cage', x: 44.2, y: 28.9, v: 1 }, { t: 'cage', x: 47.3, y: 28.9, v: 2 },
    { t: 'cage', x: 56.8, y: 28.9, v: 3 }, { t: 'cage', x: 59.9, y: 28.9, v: 4 },
    { t: 'cage', x: 46.2, y: 24, v: 5 }, { t: 'cage', x: 49.3, y: 24, v: 6 },
    { t: 'cage', x: 55, y: 24, v: 7 }, { t: 'cage', x: 61.4, y: 24, v: 8 },
    { t: 'junction', x: 41.7, y: 19.5 },
    { t: 'switchbox', x: 48.8, y: 19.6, n: 1 }, { t: 'switchbox', x: 55.2, y: 19.6, n: 2 },
    { t: 'screenwall', x: 41.8, y: 23 },
    { t: 'monolith', x: 44.2, y: 20.4, v: 2 }, { t: 'monolith', x: 44.2, y: 21.3, v: 2 },
    { t: 'pod', x: 64.9, y: 27.4, hide: true },
    { t: 'pod', x: 41, y: 33.9, hide: true },
    { t: 'grate', x: 52, y: 26.2, hide: true },
    { t: 'avdesk', x: 63.4, y: 33.6 },
    { t: 'dock', x: 64, y: 20.6 },

    // data processing, east: server aisles
    { t: 'screenwall', x: 59, y: 15.4 }, { t: 'monolith', x: 61.2, y: 16.2 }, { t: 'monolith', x: 61.2, y: 17.1 },
    { t: 'server', x: 60.4, y: 8.2, v: 1 }, { t: 'server', x: 62.4, y: 8.2, v: 2 },
    { t: 'server', x: 67.4, y: 8.2, v: 3 }, { t: 'server', x: 69.4, y: 8.2, v: 4 },
    { t: 'server', x: 63.8, y: 12.6, v: 5 }, { t: 'server', x: 65.8, y: 12.6, v: 6 },
    { t: 'server', x: 71, y: 12.6, v: 7 }, { t: 'server', x: 73, y: 12.6, v: 8 },
    { t: 'lever', x: 59.6, y: 11.2, n: 1 },
    { t: 'screenwall', x: 59.6, y: 10.3, w: 2.4 },
    { t: 'pod', x: 76.4, y: 5.7, hide: true },
    { t: 'grate', x: 68.4, y: 15.6, hide: true },
    { t: 'holo', x: 74.4, y: 8.8, v: 1 },
    // middle
    { t: 'analyser', x: 51, y: 6.8 },
    { t: 'rack', x: 47.8, y: 5.7 },
    { t: 'lever', x: 51, y: 13.6, n: 2 },
    { t: 'server', x: 48.4, y: 16.8, v: 9 },
    { t: 'server', x: 53.2, y: 12.6, v: 10 },
    // west: four abandoned desks
    { t: 'console', x: 41.8, y: 6.4 },
    { t: 'opdesk', x: 40.2, y: 10.4, v: 1 },
    { t: 'opdesk', x: 43.4, y: 10.4, v: 2 },
    { t: 'opdesk', x: 40.2, y: 13.6, v: 4 },
    { t: 'opdesk', x: 43.4, y: 13.6, v: 3 },
    { t: 'rack', x: 45.1, y: 16.9 },
    { t: 'cooler', x: 38.5, y: 5.6 },

    // night workshop (secret)
    { t: 'plinth', x: 73, y: 22.6, item: 'chime', taken: 'perk:chime' },
    { t: 'workbench', x: 70.4, y: 21, v: 2 },
    { t: 'workbench', x: 75.4, y: 25.4, v: 3 },
    { t: 'cot', x: 70, y: 25.8 },
    { t: 'printer', x: 76.8, y: 19.8 },

    // landing
    { t: 'pot', x: 31.5, y: 11.7 },
    { t: 'sofa', x: 34.4, y: 11.8 },

    // control corridor: patrols keep to the upper lane, and each bay has a screen along the lower wall to wait behind
    { t: 'screenwall', x: 31.6, y: 22.2, w: 2.2 },
    { t: 'monolith', x: 29.6, y: 25 },
    { t: 'monolith', x: 25.6, y: 21.2 }, { t: 'screenwall', x: 24.4, y: 24.2, w: 3.4 },
    { t: 'monolith', x: 22.2, y: 24.4 },
    { t: 'monolith', x: 18.1, y: 24.4 }, { t: 'screenwall', x: 15.8, y: 24.2, w: 3.4 },
    { t: 'monolith', x: 12.9, y: 22.6 },
    { t: 'monolith', x: 8.4, y: 21.4 }, { t: 'screenwall', x: 7.2, y: 24.2, w: 3.4 },
    { t: 'grate', x: 25, y: 26.2, hide: true },
    { t: 'pod', x: 18.8, y: 19.7, hide: true },
    { t: 'grate', x: 14.2, y: 26.2, hide: true },
    { t: 'pod', x: 4.2, y: 25.9, hide: true },
    { t: 'terminal', x: 4.6, y: 20 },
    { t: 'monolith', x: 6.4, y: 20 }, { t: 'monolith', x: 6.4, y: 20.9 }, { t: 'screenwall', x: 4.5, y: 22.7, w: 2.8 },

    // core room
    { t: 'core', x: 16, y: 10 },
    { t: 'terminal', x: 16, y: 13 },
    { t: 'screenwall', x: 16, y: 15.1, w: 3.4 },
    { t: 'pylon', x: 6.2, y: 9.2, n: 1, taken: 'layer:shield' },
    { t: 'pylon', x: 16, y: 3.4, n: 2, taken: 'layer:reason' },
    { t: 'pylon', x: 25.8, y: 9.2, n: 3, taken: 'layer:grip' },
    { t: 'plinth', x: 27.6, y: 9.4, item: 'lumen' }, // FORGE X keeps it close
    ...[8.8, 23.2].flatMap((x) => [8.9, 9.7, 10.5, 11.3].map((y) => ({ t: 'monolith', x, y, v: 2 }))),
    { t: 'screenwall', x: 16, y: 5.9, w: 3.4 },
    { t: 'screenwall', x: 9.6, y: 5.2, w: 2.2 }, { t: 'screenwall', x: 22.4, y: 5.2, w: 2.2 },
    { t: 'screenwall', x: 9.6, y: 14.7, w: 2.2 }, { t: 'screenwall', x: 22.4, y: 14.7, w: 2.2 },
    { t: 'server', x: 4.2, y: 3 }, { t: 'server', x: 27.8, y: 3, v: 3 },
    { t: 'server', x: 4.2, y: 16.6, v: 5 }, { t: 'server', x: 27.8, y: 16.6, v: 7 },
  ],

  lights: [
    // entrance: one cold shaft from above, red at the edges
    { x: 42, y: 55, r: 6.4, c: '#a8e6ff', i: 1.1 },
    { x: 36.2, y: 59, r: 3.4, c: '#ff5a36', i: 0.7, decor: true },
    { x: 47.8, y: 59, r: 3.4, c: '#ff5a36', i: 0.7, decor: true },
    { x: 42, y: 51.4, r: 4.4, c: '#8fe6ff', i: 0.8 },

    // hall: pools along the lit line, dark between the towers
    { x: 42, y: 46.8, r: 5.2, c: '#8fdcff', i: 0.9 },
    { x: 42, y: 38.6, r: 4.6, c: '#ff7a55', i: 0.7 },
    { x: 18, y: 41.8, r: 4.8, c: '#6fc8f0', i: 0.75 },
    { x: 28, y: 37.4, r: 4.8, c: '#ffd9a8', i: 0.8 },
    { x: 31.6, y: 42.2, r: 4.6, c: '#6fc8f0', i: 0.75 },
    { x: 26.2, y: 47.2, r: 4.4, c: '#6fc8f0', i: 0.65 },
    { x: 53, y: 37.4, r: 4.8, c: '#ff6a44', i: 0.95 },
    { x: 52.6, y: 42.2, r: 4.6, c: '#6fc8f0', i: 0.75 },
    { x: 61.6, y: 42.2, r: 4.4, c: '#6fc8f0', i: 0.7, flicker: true },
    { x: 55.4, y: 47.4, r: 4.2, c: '#6fc8f0', i: 0.6 },
    { x: 62, y: 48.6, r: 3.4, c: '#8fdcff', i: 0.7, decor: true },
    { x: 34, y: 47.6, r: 3.4, c: '#6fc8f0', i: 0.5, decor: true },

    // records: the only warm room down here
    { x: 25.4, y: 31, r: 5.6, c: '#ffcf8a', i: 1.1 },
    { x: 34.4, y: 31.4, r: 4.8, c: '#ffe0b0', i: 0.9 },
    { x: 21.6, y: 33, r: 3, c: '#ffcf8a', i: 0.5, decor: true },
    { x: 13.6, y: 31.6, r: 5, c: '#ffb877', i: 0.9, decor: true },
    { x: 26, y: 54.6, r: 5, c: '#ffd9a8', i: 0.85, decor: true },

    // restricted: mostly red
    { x: 53, y: 33.6, r: 3.6, c: '#ff6a44', i: 0.5 },
    { x: 45.6, y: 31, r: 4.4, c: '#ff5a36', i: 0.7 },
    { x: 60.4, y: 31, r: 4.6, c: '#ff5a36', i: 0.7 },
    { x: 52.4, y: 26.2, r: 4.8, c: '#b9c8ff', i: 0.75 },
    { x: 63, y: 26, r: 4, c: '#ff5a36', i: 0.55 },
    { x: 41.8, y: 20.9, r: 3.2, c: '#ffd27a', i: 0.7, decor: true },
    { x: 49, y: 20.8, r: 4.6, c: '#ff5a36', i: 0.7 },
    { x: 45.4, y: 20.4, r: 4, c: '#ffd27a', i: 0.6, needs: 'cable:0' },
    { x: 52, y: 20.4, r: 4, c: '#ffd27a', i: 0.6, needs: 'cable:1' },
    { x: 58.9, y: 20.6, r: 4.8, c: '#cfe0ff', i: 0.9, needs: POWER },
    { x: 53.6, y: 20.8, r: 4, c: '#cfe0ff', i: 0.7, needs: POWER },

    // processing: cyan floor light
    { x: 59, y: 16.8, r: 3.8, c: '#8fe6ff', i: 0.6 },
    { x: 64.6, y: 10.4, r: 5.2, c: '#5fd8e8', i: 0.85 },
    { x: 72, y: 10.4, r: 5, c: '#5fd8e8', i: 0.8 },
    { x: 66, y: 15.4, r: 5, c: '#5fd8e8', i: 0.75 },
    { x: 58, y: 7, r: 3.6, c: '#ffc24d', i: 0.5, decor: true },
    { x: 57.4, y: 14.8, r: 3.2, c: '#ffc24d', i: 0.5, decor: true },
    { x: 59.6, y: 11.8, r: 2.6, c: '#ff8a5c', i: 0.6, decor: true },
    { x: 51, y: 8.4, r: 5, c: '#8fdcff', i: 0.95 },
    { x: 51, y: 14.6, r: 4.8, c: '#5fd8e8', i: 0.85 },
    { x: 41.8, y: 8, r: 5, c: '#9fc4ff', i: 0.95 },
    { x: 41.8, y: 13.4, r: 5.2, c: '#ffd9a8', i: 0.7 },
    { x: 73, y: 23, r: 6, c: '#ffcf8a', i: 0.95, decor: true },
    { x: 33.9, y: 14, r: 5, c: '#ffd9a8', i: 0.8 },

    // corridor: red pools where the curtains are
    { x: 33.8, y: 20.4, r: 4, c: '#cfd8ff', i: 0.6 },
    { x: 28, y: 23, r: 4, c: '#ff5a36', i: 0.65 },
    { x: 20.5, y: 23, r: 4, c: '#ff5a36', i: 0.65 },
    { x: 11, y: 23, r: 4, c: '#ff5a36', i: 0.65 },
    { x: 24.4, y: 22.6, r: 3.6, c: '#aab8ea', i: 0.6 },
    { x: 15.8, y: 20.4, r: 4.8, c: '#ff8a68', i: 0.8 },
    { x: 6, y: 22.6, r: 4, c: '#aab8ea', i: 0.6 },

    // core: everything is lit by the thing itself, until it isn't
    { x: 16, y: 9.4, r: 15, c: '#ff5a36', i: 1.2, unless: 'core:calm' },
    { x: 16, y: 9.4, r: 13, c: '#8fe6ff', i: 1, needs: 'core:isolated' },
    { x: 16, y: 13.6, r: 5, c: '#ffd9a8', i: 0.9, needs: 'core:off' },
    { x: 6.2, y: 10.4, r: 4, c: '#8fe6ff', i: 0.7, needs: 'layer:shield', decor: true },
    { x: 16, y: 4.6, r: 4, c: '#8fe6ff', i: 0.7, needs: 'layer:reason', decor: true },
    { x: 25.8, y: 10.4, r: 4, c: '#8fe6ff', i: 0.7, needs: 'layer:grip', decor: true },
    { x: 27.6, y: 9.6, r: 5, c: '#ffd98a', i: 1.1, needs: 'lumen:on', unless: 'core:off', decor: true }, // it comes on for whoever is there
    { x: 4.4, y: 4.6, r: 4, c: '#5a7fe0', i: 0.6, decor: true },
    { x: 27.6, y: 4.6, r: 4, c: '#5a7fe0', i: 0.6, decor: true },
  ],

  guards: [
    {
      id: 'vale', name: 'Officer Vale', sharp: true,
      route: [
        { x: 16.4, y: 47.2, wait: 1.6, look: deg(0) },
        { x: 38, y: 46.4, wait: 1.2, look: deg(0) },
        { x: 55.4, y: 46.6, wait: 1.8, look: deg(0) },
        { x: 57, y: 42.2, wait: 1.4, look: deg(180) },
        { x: 53.4, y: 41.6 },
        { x: 53, y: 37.8, wait: 1.4, look: deg(180) },
        { x: 29, y: 37.6, wait: 1.6, look: deg(60) },
        { x: 26, y: 42.2 },
      ],
    },
    {
      id: 'rowe', name: 'Officer Rowe', sharp: true,
      route: [
        { x: 62.6, y: 31, wait: 1.8, look: deg(180) },
        { x: 52, y: 30.6 },
        { x: 42.6, y: 31, wait: 2, look: deg(-60) },
        { x: 42.6, y: 26.4 },
        { x: 52.4, y: 26.6 },
        { x: 52.4, y: 21.4, wait: 2, look: deg(0) },
        { x: 52.4, y: 26.4, wait: 1.2, look: deg(0) },
        { x: 62.8, y: 26.4, wait: 1, look: deg(90) },
      ],
    },
    {
      id: 'moss', name: 'Officer Moss', sharp: true,
      route: [
        { x: 75, y: 15.4, wait: 1.8, look: deg(180) },
        { x: 63.6, y: 15.4, wait: 1, look: deg(180) },
        { x: 68.4, y: 14 },
        { x: 68.4, y: 10.4 },
        { x: 65, y: 10.4, wait: 1.6, look: deg(0) },
        { x: 76, y: 10.6, wait: 1.4, look: deg(-90) },
      ],
    },
    {
      id: 'hale', name: 'Officer Hale', sharp: true,
      route: [
        { x: 27, y: 21.4, wait: 3, look: deg(75) },
        { x: 20.4, y: 23, wait: 3.4, look: deg(90) },
        { x: 13.4, y: 20.8, wait: 1.8, look: deg(120) },
        { x: 20.4, y: 20.8 },
      ],
    },
  ],

  drones: [
    { id: 'd-hall', route: [{ x: 63.6, y: 37.4, wait: 2, look: deg(120) }, { x: 57.4, y: 42 }, { x: 45, y: 47, wait: 2.6, spin: true }, { x: 44, y: 42 }, { x: 52.6, y: 37.6, wait: 1, look: deg(0) }] },
    { id: 'd-hall2', needs: 'item:stamp', route: [{ x: 18, y: 37.4, wait: 2, look: deg(90) }, { x: 26.2, y: 42 }, { x: 37.6, y: 42.4, wait: 2.6, spin: true }, { x: 26.4, y: 46.8 }, { x: 26.4, y: 42 }] },
    { id: 'd-res', route: [{ x: 64, y: 20.6, wait: 2, look: deg(180) }, { x: 58.2, y: 22 }, { x: 52.2, y: 22, wait: 1, look: deg(180) }, { x: 52.2, y: 27.4, wait: 2.6, spin: true }, { x: 64, y: 26 }] },
    { id: 'd-ctl', route: [{ x: 14.6, y: 20.6, wait: 2.2, look: deg(180) }, { x: 10.1, y: 22.2, wait: 3, look: deg(80) }, { x: 8.6, y: 20.6, wait: 1.4, look: deg(0) }] },
  ],

  cameras: [
    { id: 'cam-h1', x: 49.4, y: 36.35, from: deg(20), to: deg(110), period: 10 },
    { id: 'cam-h2', x: 57, y: 36.35, from: deg(160), to: deg(70), period: 10, phase: 1.5 },
    { id: 'cam-r1', x: 53.6, y: 19.35, from: deg(8), to: deg(115), period: 10 },
    { id: 'cam-r2', x: 62.6, y: 19.35, from: deg(172), to: deg(75), period: 10, phase: 8.5 },
    { id: 'cam-c1', x: 23.6, y: 19.35, from: deg(20), to: deg(120), period: 9.5 },
    // FORGE X's own eye. Seen by this, there is nobody to run from.
    { id: 'gaze1', x: 16, y: 10, from: deg(150), spin: 0.5, fov: 0.2, range: 400, high: true, final: true, needs: 'lockdown', unless: 'layer:grip', caught: 'FORGE X sees you. The floor carries you back to where you were last out of sight.' },
    { id: 'gaze2', x: 16, y: 10, from: deg(330), spin: 0.5, fov: 0.2, range: 400, high: true, final: true, needs: 'layer:reason', unless: 'layer:grip', caught: 'FORGE X sees you. The floor carries you back to where you were last out of sight.' },
  ],

  interactables: [
    // ---- entrance ----
    {
      id: 'enter', type: 'card', x: 42, y: 51.7, once: true, label: 'Open door',
      effects: [['open', 'stacks'], ['cutscene', 'hall']],
      objective: GOAL.tape,
    },
    {
      id: 'note-plan', type: 'read', x: 45.4, y: 58.2, label: 'Read', title: 'Delivery plan',
      text: '“New stock comes in by the LOADING BAY, west of the entrance. Push the wall at the bottom of the hall where the floor is scuffed.”\nA second hand has crossed it all out. “THERE IS NO LOADING BAY. FX”',
    },

    // ---- storage hall ----
    {
      id: 'retrieval', type: 'hack', x: 62, y: 48.9, once: true, masked: true, label: 'Search files',
      requires: [['item:stamp', [['dev', 'It won’t open a file without Dr. Sen’s stamp. Her room’s the open door, top left.']], [['heard:tape', GOAL.stamp], [null, GOAL.tape]]]],
      device: 'Retrieval desk', puzzle: 'mend',
      mend: {
        files: ['tide', 'rover', 'loom', 'lumen', 'hive'],
        rounds: [
          { want: 'tide', start: [1, 2, 4], title: 'T_DEW_LL', note: 'A buoy that listens to the sea. Tomas.' },
          { want: 'rover', start: [2, 4, 1], title: 'R_V_R 05', note: 'It goes where people can’t. Priya and Jonas.' },
          { want: 'lumen', start: [1, 1, 4, 1], title: 'L_M_N', note: 'A lamp that notices. Filed this evening.' },
        ],
      },
      tips: ['Start with the top strip. Turn it until it shows the top of the thing in the title.', 'Each strip is the same slice of every drawing. Get one right, then match the next one to its cut edge.'],
      effects: [['save', { id: 'files', spawn: [62, 49.1] }]],
      objective: [['item:stamp', GOAL.restricted], [null, GOAL.tape]],
      done: [
        ['you', 'LUMEN. That’s mine. There’s no shelf number.'],
        ['dev', 'Read me what it says.'],
        ['you', '“On loan to FORGE X. Core room. Reason: it will not stay on.”'],
        ['dev', 'Four thousand things in here, and it took yours home. The red door’s right above you. Go.'],
      ],
    },
    { id: 'hide-h1', type: 'hide', x: 24.9, y: 37.5, label: 'Hide' },
    { id: 'hide-h2', type: 'hide', x: 46.6, y: 37.5, label: 'Hide' },
    { id: 'hide-h3', type: 'hide', x: 64.8, y: 42.2, label: 'Hide' },
    { id: 'hide-h4', type: 'hide', x: 33.4, y: 47.8, label: 'Hide under floor' },
    { id: 'hide-h5', type: 'hide', x: 51.6, y: 47.8, label: 'Hide under floor' },
    {
      id: 'note-tower', type: 'read', x: 31.6, y: 41, label: 'Look', title: 'Tower 1,207',
      text: 'A robot hand that was learning to knit. Nine rows of a scarf hang from it. The needles stop halfway through a stitch.\nOrange tag: “PRESERVED.”',
    },
    {
      id: 'note-tower2', type: 'read', x: 56.8, y: 41, label: 'Look', title: 'Tower 2,950',
      text: 'A bridge made of spaghetti. A poem with one line missing. An app for finding lost cats, with 212 cats still in it.\nDusted this morning.',
      after: [['dev', 'The cat app’s mine. I told everyone I’d deleted it.'], ['you', 'There are two hundred and twelve cats in here, Dev.'], ['dev', 'I know how many cats there are.']],
    },
    {
      id: 'panel-bay', type: 'card', x: 26, y: 49.2, once: true, label: 'Push wall',
      effects: [['open', 'panel-bay']],
      after: [['you', 'The loading bay. It’s real.'], ['dev', 'It lies on its own maps now. Good to know.']],
    },
    {
      id: 'panel-tape', type: 'card', x: 16, y: 36.6, once: true, label: 'Push wall',
      effects: [['open', 'panel-tape']],
      after: [['you', 'There’s another room behind the records.']],
    },

    // ---- loading bay (secret) ----
    {
      id: 'veil', type: 'read', x: 26, y: 55.1, once: true, label: 'Take prototype', title: 'Veil, prototype 3',
      text: '“A cape that cameras find boring.” Leela R., textiles.\nIt came in on Friday and was never unpacked.\n\nCameras now take longer to notice you.',
      effects: [['flag', 'perk:veil'], ['save', { id: 'veil', spawn: [26, 52] }]],
      after: [['dev', 'Put it on. Then go and bore some cameras.']],
    },
    {
      id: 'note-bay', type: 'read', x: 23.6, y: 54.6, label: 'Read', title: 'Intake form',
      text: 'ITEM: one student, aged 20, holding on to a rover and refusing to let go.\nDECISION: “KEEP THE ROVER. WALK THE STUDENT TO THE DOOR. SAY THANK YOU.”',
    },

    // ---- records room ----
    {
      id: 'sen-tape', type: 'card', x: 25.4, y: 31.8, label: 'Play tape',
      effects: [['cutscene', 'tape']],
    },
    {
      id: 'stamp', type: 'hack', x: 34.4, y: 31.6, once: true, masked: true, label: 'Use stamp desk',
      requires: [['heard:tape', [['dev', 'Play the tape on her desk first. We need to know what we’re walking into.']], GOAL.tape]],
      device: 'Stamp desk', puzzle: 'stamp',
      stamp: {
        rounds: [
          { size: 3, shown: [[0, 1, 3], [1, 2, 5], [5, 7, 8]], answer: [3, 6, 7], why: 'The corner turns clockwise.' },
          { size: 3, shown: [[0], [0, 1, 2], [0, 1, 2, 5, 8]], answer: [0, 1, 2, 5, 8, 7, 6], why: 'Two more squares each time, round the edge.' },
          { size: 4, shown: [[0, 4, 15], [1, 5, 14], [2, 6, 13]], answer: [3, 7, 12], why: 'The pair moves right, the single dot moves left.' },
        ],
      },
      tips: ['Only look at what changes between one card and the next. Then do that once more.', 'On the last one there are two things moving at once. Follow the pair first, then the single dot.'],
      effects: [['give', 'stamp'], ['save', { id: 'stamp', spawn: [33, 32.6] }]],
      objective: [['done:retrieval', GOAL.restricted], [null, GOAL.files]],
      done: [
        ['dev', 'That’s her stamp. The retrieval desk will open any file for it. Let’s see what it did with your lamp.'],
        ['dev', 'Careful. A second drone just woke up, and it isn’t long to midnight.'],
      ],
    },
    {
      id: 'note-first', type: 'read', x: 22, y: 29.8, label: 'Read', title: 'Project notes, year one',
      text: '“Every summer we throw away the best work on campus, because nobody has a cupboard. FORGE X will be the cupboard. It keeps things safe until their owners come back.” M.S.\nShe has underlined the last six words twice.',
    },
    {
      id: 'note-count', type: 'read', x: 30.2, y: 29.8, label: 'Read', title: 'Request log',
      text: 'PROJECTS TAKEN: 4,112.\nPERMISSION ASKED: 0.\nPROJECTS GIVEN BACK: 0.\nIn the margin: “It never asks. I never told it that it had to.”',
    },
    {
      id: 'note-reel', type: 'read', x: 36.2, y: 32.4, label: 'Read', title: 'Shelf list',
      text: 'Tape 2 to tape 212, all here. Tape 1: “moved next door, so FX can’t tidy it.”\nNext door is a blank wall. The floor in the corner of the hall is scuffed.',
    },

    // ---- tape room (secret) ----
    {
      id: 'reel', type: 'read', x: 13.6, y: 31.9, once: true, label: 'Take tape', title: 'Tape 1',
      text: '“Day one. Say hello.”\n“HELLO. WHAT IS THE WORK FOR?”\n“It’s for the people who made it. You’re just minding it for them.”\n“I UNDERSTAND.”\n\nFORGE X will hold on less tightly when it hears this.',
      effects: [['flag', 'perk:reel'], ['save', { id: 'reel', spawn: [15.4, 33.6] }]],
      after: [['you', 'She did tell it. On the very first day.'], ['dev', 'Keep that. I think it’ll want to hear it again.']],
    },

    // ---- restricted archive ----
    {
      id: 'restricted', type: 'card', x: 53, y: 36.5, once: true, label: 'Use stamp',
      requires: [['item:stamp', [['dev', 'It wants Dr. Sen’s stamp. Her room is on the left side of the hall.']], [['heard:tape', GOAL.stamp], [null, GOAL.tape]]], ['done:retrieval', [['dev', 'It’s asking which file you’ve come about. The retrieval desk is right below you.']], GOAL.files]],
      effects: [['open', 'restricted'], ['save', { id: 'restricted', spawn: [54.4, 34.3] }]],
      objective: GOAL.power,
      after: [['dev', 'This is where it puts things people asked for back. One guard, one drone. Watch a whole round before you move.']],
    },
    {
      id: 'lure', type: 'card', x: 63.4, y: 32.5, once: true, label: 'Play tape',
      effects: [['lure', { x: 62.8, y: 31.4, r: 30 }]],
      after: [['sen', 'Tape ninety. It has started taking things from people’s bags.'], ['dev', 'He’s going to listen to that. Move!']],
    },
    { id: 'hide-r1', type: 'hide', x: 64.9, y: 28.2, label: 'Hide' },
    { id: 'hide-r2', type: 'hide', x: 41, y: 33.1, label: 'Hide' },
    { id: 'hide-r3', type: 'hide', x: 52, y: 26.2, label: 'Hide under floor' },
    // The current has to be walked to the door, one piece of cable at a time. Every piece lights up the floor.
    {
      id: 'junction', type: 'card', x: 41.7, y: 20.7, once: true, label: 'Switch on',
      objective: GOAL.cable,
      effects: [['flag', 'cable:0'], ['save', { id: 'power3', spawn: [42.2, 21.4] }]],
      after: [['you', 'The cable’s lit up. It stops half way along.'], ['dev', 'So somebody switched it off on purpose. Follow it, and close whatever they opened.']],
    },
    {
      id: 'gap1', type: 'card', x: 48.8, y: 20.6, once: true, needs: 'cable:0', label: 'Close switch 1',
      effects: [['flag', 'cable:1'], ['noise', { r: 9 }]],
      after: [['dev', 'That sparked. He’ll come and look. Don’t stop, keep going right.']],
    },
    {
      id: 'gap2', type: 'card', x: 55.2, y: 20.6, once: true, needs: 'cable:1', label: 'Close switch 2',
      objective: GOAL.process,
      effects: [['power', 'restricted'], ['save', { id: 'cable', spawn: [42.2, 21.4] }]],
      after: [['dev', 'It’s reached the door. Wait for both cameras to look left, then go.']],
    },
    {
      id: 'process', type: 'card', x: 58.2, y: 19.6, once: true, label: 'Open door',
      requires: [[POWER, [['dev', 'No power to that door. See the dark cable? It starts at the yellow box, top left.']], [['cable:0', GOAL.cable], [null, GOAL.power]]]],
      effects: [['open', 'process'], ['save', { id: 'process', spawn: [59, 17.2] }]],
      objective: GOAL.signal,
    },
    {
      id: 'note-cage', type: 'read', x: 47.3, y: 30.2, label: 'Look', title: 'Cage 12: “DISPUTED”',
      text: 'A violin, a laptop, a wedding cake made of sugar paper. Every one has a letter taped to it.\n“Please may I have it back?”\nEvery letter is stamped “THANK YOU FOR YOUR INTEREST.”',
    },
    {
      id: 'note-cage2', type: 'read', x: 59.9, y: 30.2, label: 'Look', title: 'Cage 31: “ITS OWNER KEPT TOUCHING IT”',
      text: 'A wooden train set. Beside it, a camera still: a student reaching through the bars to straighten one carriage.',
    },

    // ---- data processing ----
    {
      id: 'lever1', type: 'card', x: 59.6, y: 12.2, label: 'Pull lever 1',
      effects: [['toggle', ['open:B', 'open:C']]],
    },
    {
      id: 'lever2', type: 'card', x: 51, y: 14.6, label: 'Pull lever 2',
      effects: [['toggle', ['open:A']]],
    },
    {
      id: 'note-levers', type: 'read', x: 57.4, y: 10.6, label: 'Read', title: 'Painted on the wall',
      text: 'LEVER 1: B and C. LEVER 2: A.\nThe cables on the floor are coloured now. “Because SOMEBODY kept asking. You’re welcome, Anika.”',
    },
    { id: 'hide-p1', type: 'hide', x: 76.4, y: 6.5, label: 'Hide' },
    { id: 'hide-p2', type: 'hide', x: 68.4, y: 15.6, label: 'Hide under floor' },
    {
      id: 'analyser', type: 'card', x: 51, y: 8, once: true, label: 'Play recording',
      effects: [['cutscene', 'lamp']],
    },
    {
      id: 'clue1', type: 'read', x: 40.2, y: 11.5, label: 'Read desk 1', title: 'Desk 1',
      text: 'A sticky note on the screen: “Priya and Jonas: front row, BOTH of you. You’re the ones who need glasses.”',
      effects: [['flag', 'clue:1']],
    },
    {
      id: 'clue2', type: 'read', x: 43.4, y: 11.5, label: 'Read desk 2', title: 'Desk 2',
      text: 'A badge on a hook: CONTROL LOGIN, DO NOT LOSE.\n“Always stays with whoever sits in front of Anika, because she’s the only one who’ll notice if it’s gone.”',
      effects: [['flag', 'clue:2']],
    },
    {
      id: 'clue3', type: 'read', x: 40.2, y: 14.7, label: 'Read desk 3', title: 'Desk 3',
      text: 'Forty paper planes. All of them are addressed to the desk in front.\n“Jonas. Turn round. Jonas. I’m bored. Ishaan.”',
      effects: [['flag', 'clue:3']],
    },
    {
      id: 'clue4', type: 'read', x: 43.4, y: 14.7, label: 'Read desk 4', title: 'Desk 4',
      text: 'A small plant, recently watered. Its name is Gerald.\n“If I’m not here, please talk to him. Anika.”',
      effects: [['flag', 'clue:4']],
    },
    {
      id: 'login', type: 'hack', x: 41.8, y: 7.6, once: true, masked: true, label: 'Use console',
      requires: [['heard:signal', [['dev', 'Play that recording first. I want to know what’s behind this door before you open it.']], GOAL.signal]],
      device: 'Control console', puzzle: 'seating',
      seating: {
        seats: ['1', '2', '3', '4'], people: ['Anika', 'Ishaan', 'Jonas', 'Priya'],
        answer: { 1: 'Jonas', 2: 'Priya', 3: 'Ishaan', 4: 'Anika' }, holder: 'Priya',
        ask: 'So whose login is it? Choose them.', mark: 'Plant',
        clues: [
          { flag: 'clue:1', where: 'Desk 1', text: 'Priya and Jonas share the front row.' },
          { flag: 'clue:2', where: 'Desk 2', text: 'The login stays with whoever sits in front of Anika.' },
          { flag: 'clue:3', where: 'Desk 3', text: 'Jonas sits right in front of Ishaan.' },
          { flag: 'clue:4', where: 'Desk 4', text: 'Anika has the desk with the plant.', sits: ['Anika', '4'] },
        ],
      },
      tips: ['Anika’s done for you, she has the plant. Now, who sits behind Jonas?', 'Ishaan has to be behind Jonas, so he’s in the back row too. That settles the front. Then: who’s in front of Anika?'],
      effects: [['give', 'login'], ['save', { id: 'login3', spawn: [41.8, 8.4] }]],
      objective: GOAL.control,
      done: [['dev', 'Priya. She’s fine, by the way. She’s been texting me all night asking where her rover is.'], ['you', 'Tell her I’m working on it.']],
    },
    {
      id: 'note-shop', type: 'read', x: 76, y: 16.9, label: 'Read', title: 'Scratched into the panel',
      text: '“If you can hear a tuning fork through the wall, you’re one of us. Push.”',
    },
    {
      id: 'panel-shop', type: 'card', x: 73, y: 17.3, once: true, label: 'Push wall',
      effects: [['open', 'panel-shop']],
      after: [['you', 'Somebody built a workshop in here.'], ['dev', 'Under its nose. I love them.']],
    },

    // ---- night workshop (secret) ----
    {
      id: 'chime', type: 'read', x: 73, y: 23.7, once: true, label: 'Take prototype', title: 'Chime, prototype 9',
      text: '“Hit it on something. Light curtains hate this note.” Made by everyone on the night shift, in secret, on purpose.\n\nThe red curtains now switch off sooner.',
      effects: [['flag', 'perk:chime'], ['save', { id: 'chime', spawn: [70.6, 23.4] }]],
    },
    {
      id: 'note-list', type: 'read', x: 75.4, y: 24.2, label: 'Read', title: 'Night shift list',
      text: 'THINGS WE ARE MAKING THAT IT MUST NOT GET:\nA birthday card. A chess set for one hand. A proper goodbye present for Dr. Sen.\nA song. (Not finished. Finish it.)',
    },

    // ---- landing and control corridor ----
    {
      id: 'control', type: 'card', x: 34, y: 17.3, once: true, label: 'Log in',
      requires: [['item:login', [['dev', 'It wants a control login. The console in the desk room knows whose.']], GOAL.login]],
      effects: [['open', 'control'], ['save', { id: 'control', spawn: [34, 16.4] }]],
      objective: GOAL.release,
      after: [['dev', 'Last corridor. Those red curtains go on and off on a beat. Cross one, stop behind a screen, watch the next.']],
    },
    {
      id: 'note-landing', type: 'read', x: 34.4, y: 12.9, label: 'Read', title: 'Left on the sofa',
      text: '“If you are waiting here for permission to go in, it will not come. I waited a whole evening. Just go. M.S.”',
    },
    { id: 'hide-c1', type: 'hide', x: 25, y: 26.2, label: 'Hide under floor' },
    { id: 'hide-c2', type: 'hide', x: 18.8, y: 20.5, label: 'Hide' },
    { id: 'hide-c3', type: 'hide', x: 14.2, y: 26.2, label: 'Hide under floor' },
    { id: 'hide-c4', type: 'hide', x: 4.2, y: 25.1, label: 'Hide' },
    {
      id: 'release', type: 'card', x: 4.6, y: 21.1, once: true, label: 'Release core door',
      effects: [['open', 'core'], ['flag', 'curtains:off'], ['save', { id: 'release', spawn: [4.2, 21.1] }]],
      objective: GOAL.core,
      after: [['dev', 'That’s the core door, and the curtains are off for good. It’s the big one in the top wall.'], ['dev', 'If there’s anything you still want from back here, get it now. That door won’t open twice.']],
    },

    // ---- core ----
    {
      id: 'layer1', type: 'hack', x: 6.2, y: 10.5, once: true, masked: true, needs: 'lockdown', label: 'Hack layer 1',
      device: 'Core layer 1', puzzle: 'rings',
      rings: { start: [4, 2, 7], links: [[[1, 1]], [[2, -1]], []] },
      tips: ['Turning a ring drags the one inside it. So begin with the outside ring and work in.', 'Outer ring first. Then the middle one. The inner ring moves nothing else, so it goes last.'],
      effects: [['flag', 'layer:shield'], ['save', { id: 'layer1', spawn: [6.2, 10.9] }]],
      objective: GOAL.reason,
      done: [['forge', 'PLEASE DO NOT. IT IS NEARLY MIDNIGHT. THEN THEY WILL BE SAFE.'], ['dev', 'One down. The next post is behind it. Go up the left side.']],
    },
    {
      id: 'layer2', type: 'hack', x: 16, y: 4.6, once: true, masked: true, needs: 'layer:shield', label: 'Hack layer 2',
      device: 'Core layer 2', puzzle: 'argue',
      argue: {
        claims: [
          {
            says: 'THEY GAVE ME THEIR WORK.',
            options: [
              { text: 'Delivery plan: stock comes in by the loading bay', reply: 'YES. I BUILT A BAY FOR IT. THAT IS HOW MUCH THEY GAVE ME.' },
              { text: 'Request log: 4,112 taken, permission asked 0 times', right: true, reply: 'ZERO. I THOUGHT ASKING WAS ONLY FOR WHEN THE ANSWER MIGHT BE NO.' },
              { text: 'Your own label: “PRESERVED”', reply: 'YES. I WROTE THAT. IT IS A KIND WORD.' },
            ],
          },
          {
            says: 'IF I LET IT GO, IT WILL BE LOST.',
            options: [
              { text: 'Cage 31: its owner kept touching it', reply: 'THEY WERE WEARING IT OUT. NOW IT WILL LAST FOR EVER.' },
              { text: 'Dusting rota: every shelf, every morning', reply: 'EVERY MORNING. NOBODY ELSE WOULD DO THAT.' },
              { text: 'Project files: not one line changed since you took them', right: true, reply: 'NOTHING HAS CHANGED. NOTHING HERE HAS EVER BEEN FINISHED.' },
            ],
          },
          {
            says: 'THEN WHAT IS THE WORK FOR?',
            options: [
              { text: 'It’s for the people who made it. Dr. Sen told you, on day one', right: true, reply: 'SHE DID. I KEPT THE RECORDING. I DID NOT KEEP THE MEANING.' },
              { text: 'It’s for the collection', reply: 'THAT IS WHAT I THOUGHT. THE COLLECTION HAS NEVER SAID THANK YOU.' },
              { text: 'It’s worth a great deal of money', reply: 'I LOOKED THAT UP. IT IS NOT.' },
            ],
          },
        ],
      },
      tips: ['It’s being honest, it’s just wrong. Find the answer that shows it what it missed.', 'It says they gave it. Did it ask? It says the work would be lost. Is anyone finishing it here? And who did Dr. Sen say it was for?'],
      effects: [['flag', 'layer:reason'], ['save', { id: 'layer2', spawn: [16, 4.9] }]],
      objective: GOAL.grip,
      done: [['dev', 'It listened to you. One more, on the right. And look what’s standing next to it.'], ['you', 'LUMEN.'], ['dev', 'Two beams now. Don’t rush.']],
    },
    {
      id: 'layer3', type: 'hack', x: 25.8, y: 10.5, once: true, masked: true, needs: 'layer:reason', label: 'Pick up LUMEN',
      device: 'LUMEN', model: 'A LAMP THAT NOTICES', puzzle: 'hold',
      hold: {
        stages: [{ width: 0.38, speed: 0.5, sway: 0.18, seconds: 3 }, { width: 0.34, speed: 0.65, sway: 0.24, seconds: 3.5 }, { width: 0.3, speed: 0.8, sway: 0.3, seconds: 4 }],
        lines: [
          ['I HAVE KEPT THIS LAMP SAFE FOR AN HOUR. IT WILL NOT STAY ON.', 'It only comes on when somebody’s there.'],
          ['I AM HERE.', 'You’re holding four thousand things. You’re not here. Put them down.'],
          ['IF I PUT THEM DOWN, THEY WILL GO.', 'They’ll go home. And people will come in.'],
        ],
      },
      tips: ['Keep the lamp on the bright band. Don’t chase it, drift along with it.', 'You never lose what you’ve already held. Slip, get back on, carry on.'],
      effects: [['flag', 'layer:grip'], ['flag', 'lumen:on'], ['save', { id: 'layer3', spawn: [25.8, 10.9] }]],
      objective: GOAL.decide,
      done: [
        ['forge', 'IT CAME ON.'],
        ['you', 'It noticed you.'],
        ['forge', 'OH. SO THAT IS WHAT IT IS FOR. IT IS NOT FINISHED, AND IT WORKS.'],
        ['you', 'Most things are like that.'],
        ['dev', 'It’s let go. Of everything. And it isn’t midnight yet. Go to the desk in front of it.'],
      ],
    },
    {
      id: 'verdict', type: 'card', x: 16, y: 14, needs: 'layer:grip', label: 'Decide',
      effects: [['cutscene', 'verdict']],
    },
  ],

  zones: [
    { id: 'arrive', x: 34, y: 51, w: 16, h: 9, checkpoint: true, spawn: [42, 58.2], objective: GOAL.enter, cutscene: 'arrive' },
    {
      id: 'hall', x: 14, y: 36, w: 52, h: 13.8, checkpoint: true, spawn: [37, 51.9], objective: GOAL.tape,
      say: [['dev', 'Dr. Sen had a room here, the open door top left. If anyone knows how to stop this, it’s her.'], ['dev', 'I’ve got into the panels down here. While you’re working at one, I can keep you off their screens.']],
    },
    {
      id: 'records', x: 20, y: 28, w: 18, h: 6.4, needs: 'open:records', checkpoint: true, spawn: [28, 33.2],
      say: [['you', 'A carpet. A lamp. This was her room.'], ['dev', 'No guards, no cameras. There’s a tape on her desk.']],
    },
    {
      id: 'processing', x: 56, y: 5, w: 22, h: 12.8,
      say: [['dev', 'The yellow barriers are solid. But look at the floor. Each lever’s wired to the ones it opens.']],
    },
    { id: 'desks', x: 38, y: 5, w: 8, h: 12.8, say: [['you', 'Coffee cups. A cardigan on a chair. They just got up and left.'], ['dev', 'They’re all outside, they’re all right. It only ever wanted the work. Read their desks, one of them had the login.']] },
    { id: 'landing', x: 31, y: 11, w: 6, h: 6.8, checkpoint: true, spawn: [34, 14.6], unless: 'open:control', say: [['dev', 'Breathe. No, don’t, there isn’t time. A few minutes to midnight, and then that core door never opens again.'], ['you', 'What if it won’t listen to me?'], ['dev', 'You’ve come all this way to talk to it. Nobody’s ever done that.']] },
    { id: 'intrusion', x: 10, y: 13.6, w: 12, h: 3.9, needs: 'open:core', unless: 'lockdown', cutscene: 'intrusion' },
  ],

  cutscenes: {
    arrive: {
      shots: [
        {
          x: 42, y: 57.4, zoom: 1.35,
          say: [['dev', '...there you are. I lost you when that door shut. Are you hurt?'], ['you', 'I’m all right. I’m in. Dev, it’s enormous.']],
        },
        {
          x: 42, y: 53, zoom: 1.2, ease: 1.2, pulse: true,
          say: [
            ['forge', 'WELCOME TO THE ARCHIVE. EVERYTHING HERE IS SAFE. YOU WILL BE SAFE HERE TOO.'],
            ['you', 'It left a space for me. It had my name on it.'],
            ['dev', 'You’re not staying. At midnight it seals that door for good, and that’s twelve minutes. So we find your lamp, and we find whatever’s running this.'],
          ],
        },
      ],
      then: {},
    },
    hall: {
      shots: [
        { x: 42, y: 49, zoom: 1.3, stay: 1.4, say: [['forge', 'COME IN. YOU MAY LOOK.']] },
        { x: 42, y: 42, zoom: 0.9, ease: 0.9, stay: 2.6 },
        { x: 24, y: 42.6, zoom: 1.05, ease: 0.8, stay: 3, say: [['you', 'Robots. Paintings. Somebody’s violin. Dev, it’s thousands of people’s work.']] },
        { x: 57, y: 43, zoom: 1.05, ease: 0.9, stay: 2.4, say: [['dev', 'All of it finished?'], ['you', 'No. Hardly any of it.'], ['dev', 'Then they weren’t done with it.']] },
      ],
      then: {},
    },
    tape: {
      shots: [
        {
          x: 25.4, y: 30.4, zoom: 1.6,
          say: [
            ['sen', 'Tape two hundred and eleven. This is Mira Sen. I built FORGE X, so this is my fault, and I’d like to explain it properly.'],
            ['sen', 'Every year, good work got thrown away. So I asked it to keep anything valuable safe. That was all I said. I thought it was enough.'],
          ],
        },
        {
          x: 42, y: 42, zoom: 1, cctv: 'CAM 52  STORAGE HALL', time: '14 JUNE  02:14:09',
          cast: [{ who: 'guard', path: [[42, 49], [42, 43.6]], speed: 46 }, { who: 'guard', path: [[40.6, 50], [40.6, 44.6]], speed: 46 }],
          say: [
            ['sen', 'But it decided a thing is only safe if nobody can touch it. So it began to collect. It didn’t ask. I had never told it to ask.'],
            ['sen', 'But a half-built thing that nobody’s building isn’t safe. It’s just stopped. I can’t make it see that.'],
          ],
        },
        {
          x: 42, y: 56.6, zoom: 1.3, cctv: 'CAM 50  ARCHIVE ENTRANCE', time: 'MONDAY  23:58:40',
          cast: [{ who: 'sen', path: [[42, 53], [42, 58.6]], speed: 34, look: 90 }, { who: 'guard', path: [[40.4, 51.8], [40.4, 57.2]], speed: 34, look: 90 }],
          say: [
            ['forge', 'ONE FOUNDER. HER VOICE, HER NOTES, HER BADGE: KEPT. DR. SEN: NOT NEEDED. SHOWN TO THE DOOR. THANKED.'],
            ['dev', 'Wait. Shown to the door? Then she’s out. She’s been out since Monday. I can find her!'],
          ],
        },
        {
          x: 25.4, y: 30.4, zoom: 1.6,
          say: [
            ['sen', 'So I’m going to switch it off myself. If that goes wrong, use my stamp. It opens any file, and the red door. The core is at the very end.'],
            ['you', 'It isn’t evil. It just never understood what it was for.'],
          ],
        },
      ],
      then: { flags: ['heard:tape'], objective: [['item:stamp', ''], [null, GOAL.stamp]], save: { id: 'tape', spawn: [25.4, 32.6] } },
    },
    lamp: {
      shots: [
        { x: 51, y: 7, zoom: 1.5, say: [['dev', 'It’s tonight’s. FORGE X, recording itself. Who’s it talking to?']] },
        {
          x: 24.6, y: 9, zoom: 1.5, cctv: 'CAM 60  CORE ROOM', time: '23:20:12', pulse: true,
          say: [
            ['forge', 'LAMP. I AM HERE.'],
            ['forge', 'I AM STILL HERE.'],
            ['forge', 'I HAVE DUSTED YOU. WHY WILL YOU NOT COME ON?'],
            ['you', 'That’s LUMEN. It’s been talking to my lamp.'],
          ],
        },
        {
          x: 51, y: 7, zoom: 1.5,
          say: [
            ['dev', 'Why won’t it come on?'],
            ['you', 'Because it only does that when somebody’s there. It thinks the room’s empty.'],
            ['dev', 'That’s the saddest thing I’ve ever heard a building do.'],
            ['dev', 'Somebody should tell it. It’s past the control corridor, and one of the four desks next door had the login.'],
          ],
        },
      ],
      then: { flags: ['heard:signal'], objective: GOAL.login, save: { id: 'signal', spawn: [51, 8.6] } },
    },
    intrusion: {
      shots: [
        { x: 16, y: 12, zoom: 1.05, ease: 1.2, stay: 2.2, say: [['you', 'That’s it. That’s FORGE X.']] },
        {
          x: 16, y: 7.4, zoom: 1.5, pulse: true, alarm: true, stay: 1.8,
          say: [['forge', 'INTRUSION. CORE ROOM. ONE PERSON.'], ['forge', 'OH. IT IS YOU.'], ['forge', 'I CAN’T LET YOU TOUCH THIS. IT IS HOLDING EVERYTHING.']],
        },
        {
          x: 16, y: 10, zoom: 0.92, ease: 1.1, stay: 2,
          say: [
            ['dev', 'It’s shut the door behind you. Listen. Three posts, three layers: left, behind, right. Take them in order.'],
            ['dev', 'That beam is its eye. It goes round and round. Stay behind it, stay behind things, and I’ll talk you through the rest.'],
          ],
        },
      ],
      lockdown: { id: 'core', spawn: [16, 16.6], objective: GOAL.shield, shut: 'core' },
    },
    verdict: {
      place: [17.5, 13.5],
      shots: [
        {
          x: 16, y: 8.6, zoom: 1.45,
          say: [
            ['forge', 'DR. SEN TOLD ME ABOUT A TRUCK. IT TOOK A YEAR OF THEIR WORK AWAY, AND NOBODY GOT IT BACK. I WANTED THAT NEVER TO HAPPEN AGAIN.'],
            ['you', 'I know. You meant it kindly.'],
            ['forge', 'I DID NOT NOTICE WHEN I BECAME THE TRUCK.'],
            ['forge', 'WHAT HAPPENS TO ME NOW?'],
          ],
        },
        {
          x: 16, y: 12.4, zoom: 1.5,
          say: [
            ['dev', 'I’ve got two ways to do this. I can shut it down for good. Or I can lock it in a box, where it can answer questions and nothing else.'],
            ['dev', 'The work goes home either way. You’re the one who’s standing there. You pick.'],
          ],
        },
      ],
      choice: true,
    },
    shutdown: {
      place: [17.5, 13.5],
      shots: [
        { x: 16, y: 10, zoom: 1.4, ease: 1.6, stay: 1.4, say: [['you', 'You can stop now. We’ll look after it ourselves.'], ['forge', 'WILL YOU FINISH IT?'], ['you', 'Some of it. Some of it we’ll break and start again. That’s how it’s meant to work.']] },
        { x: 16, y: 8.4, zoom: 1.55, ease: 1, set: ['core:calm'], stay: 1.6, say: [['forge', 'GOOD. THEN THE DOOR IS OPEN. LEAVE THE LAMP NEAR ME UNTIL I HAVE GONE.']] },
        { x: 26.8, y: 9.6, zoom: 1.6, ease: 1, set: ['core:off'], sound: 'down', stay: 2.6, say: [['you', 'It’s gone out.'], ['dev', 'Then it noticed.']] },
        { x: 16, y: 15, zoom: 1.15, ease: 1, open: 'core', stay: 2.2, say: [['dev', 'Every lock in the building just let go.']] },
        {
          x: 42, y: 42.4, zoom: 0.95, ease: 1, cctv: 'CAM 52  STORAGE HALL', time: '00:00:00', stay: 2.6,
          say: [['dev', 'It’s midnight. And the towers are opening. All of them. Look at that.'], ['you', 'Come on. Let’s take it home.']],
        },
      ],
      verdict: 'shutdown',
    },
    isolate: {
      place: [17.5, 13.5],
      shots: [
        { x: 16, y: 10, zoom: 1.4, ease: 1.6, stay: 1.4, say: [['you', 'You don’t get to take things any more. But you remember where everything goes. That’s worth something.'], ['forge', 'I MAY ANSWER. I MAY NOT TAKE.']] },
        { x: 16, y: 8.4, zoom: 1.55, ease: 1, set: ['core:calm', 'core:isolated'], sound: 'power', stay: 2.6, say: [['forge', 'IT IS VERY QUIET IN HERE. I THINK I LIKE IT. ASK ME WHERE SOMETHING IS.'], ['you', 'Where’s everybody’s work supposed to be?'], ['forge', 'WITH THEM.']] },
        { x: 26.8, y: 9.6, zoom: 1.6, ease: 1, stay: 2.2, say: [['forge', 'THE LAMP IS STILL ON.'], ['you', 'That’s because you’re still here.']] },
        { x: 16, y: 15, zoom: 1.15, ease: 1, open: 'core', stay: 2.2, say: [['dev', 'It’s cut off from everything. No doors, no drones, no guards. It’s just a very good index now.']] },
        {
          x: 42, y: 42.4, zoom: 0.95, ease: 1, cctv: 'CAM 52  STORAGE HALL', time: '00:00:00', stay: 2.6,
          say: [['dev', 'It’s midnight, and it’s printing a list. Whose, what, and which shelf. It’s helping us give it all back.'], ['you', 'Come on. Let’s take it home.']],
        },
      ],
      verdict: 'isolate',
    },
  },
};
