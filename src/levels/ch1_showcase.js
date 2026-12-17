// Chapter 1: The Showcase. All positions are in tiles.
const deg = (d) => (d * Math.PI) / 180;

// Every objective says what to do, where, and with what.
const GOAL = {
  find: 'Go right along the building to the steel service door',
  service: 'Hack the keypad beside the service door',
  hall: 'Cross the showcase hall to the secure door, top right, and hack its keypad',
  camera: 'Loop the camera at the cabinet, or dodge it, then hack the secure door’s keypad',
  theatre: 'Follow the corridor right to the demo theatre, where FORGE X logged the break-in',
  log: 'Read the breach log in front of the stage, to see who did this',
  wing: 'Leave the theatre on the right. The real footage is in the staff wing',
  door: 'Go to the control room doors in the staff wing. The footage is behind them',
  card: 'Get a staff card from the key safe in the duty office, to open the control room',
  power: 'Go to the store and fix the breaker cabinet, to power the card reader',
  use: 'Use the staff card on the reader beside the control room doors',
  console: 'Enter the PIN at the security console in the control room',
  lift: 'Call the lift at the right end of the staff wing. Your lamp went down in it',
  hide: 'Hide in the lockers beside the lift until it arrives',
  ride: 'The lift is here. Step inside',
};

const booth = (x, y, art, sideLeft = true) => [
  { t: 'panelH', x, y, art },
  { t: 'panelV', x: x + (sideLeft ? -2.4 : 2.4), y: y + 0.82, art },
];

export default {
  id: 'ch1',
  chapter: 'Chapter 1',
  title: 'The Showcase',
  loading: 'Cutting the lights…',
  titleShot: { from: [25, 27.4], to: [19, 27.4] },
  items: { card: 'Staff card' },
  cast: ['builder', 'guard', 'commander'], // characters to draw
  cols: 84,
  rows: 37,
  hedges: { x: 0, y: 24, w: 46 }, // boundary cells in here are tall hedges, not wall
  start: { x: 4.2, y: 30.4, angle: 0 },

  // [floor, x, y, w, h, room]. Whatever is not carved here becomes wall.
  // Entries without a room are doorways.
  floors: [
    ['court', 2, 24, 42, 11, 'courtyard'],
    ['hall', 6, 7, 25, 16, 'hall'],
    ['hall', 31, 7, 6, 10, 'hall'],
    ['service', 32, 18, 5, 5, 'service'],
    ['service', 31, 19, 1, 2],
    ['service', 33, 23, 2, 1],
    ['corridor', 33, 6, 2, 1],
    ['corridor', 28, 2, 16, 4, 'corridor'],
    ['corridor', 41, 6, 3, 3],
    ['stage', 40, 9, 19, 12, 'theatre'],
    // staff wing
    ['corridor', 59, 16, 1, 2],
    ['corridor', 60, 14, 22, 6, 'wing'],
    ['office', 60, 6, 8, 7, 'office'],
    ['office', 63, 13, 2, 1],
    ['control', 70, 4, 8, 9, 'control'],
    ['control', 73, 13, 2, 1],
    ['store', 60, 22, 22, 9, 'store'],
    ['store', 64, 20, 2, 2],
    ['store', 77, 20, 2, 2],
    ['lift', 79, 10, 3, 4, 'lift'],
  ],
  rooms: {
    courtyard: 'Courtyard', hall: 'Showcase hall', service: 'Service room', corridor: 'Corridor', theatre: 'Demo theatre',
    wing: 'Staff wing', office: 'Duty office', control: 'Control room', store: 'Store', lift: 'Lift',
  },

  // Where each objective is: an interactable, or a name from `spots`. `places` is how Dev describes it.
  targets: {
    [GOAL.find]: 'service',
    [GOAL.service]: 'service',
    [GOAL.hall]: 'exit',
    [GOAL.camera]: 'exit',
    [GOAL.theatre]: 'forge',
    [GOAL.log]: 'forge',
    [GOAL.wing]: 'staff-wing',
    [GOAL.door]: 'control',
    [GOAL.card]: 'safe',
    [GOAL.power]: 'breaker',
    [GOAL.use]: 'control',
    [GOAL.console]: 'console',
    [GOAL.lift]: 'lift',
    [GOAL.hide]: 'hide-wing',
    [GOAL.ride]: 'in-lift',
  },
  spots: { 'staff-wing': [61, 17], 'in-lift': [80.5, 12] },
  places: {
    service: ['the service door', 'the steel door with a lit keypad'],
    exit: ['the secure door', 'the door under the red SEALED sign'],
    forge: ['the breach log terminal', 'the lit screen in the red circle'],
    'staff-wing': ['the staff wing', 'the opening in the right-hand wall'],
    control: ['the control room card reader', 'the double doors with a card reader'],
    safe: ['the key safe', 'the metal box on the wall, top left'],
    breaker: ['the breaker cabinet', 'the yellow warning sign'],
    console: ['the security console', 'the big desk in the middle of the room'],
    lift: ['the lift', 'the panel on the left of its doors'],
    'hide-wing': ['the row of lockers', 'the lockers just left of the lift'],
    'in-lift': ['the lift', 'the open doors'],
  },
  renamed: {
    'Follow the corridor right, to the demo theatre and its terminal': GOAL.theatre,
    'Read the breach log at the terminal in front of the stage': GOAL.log,
    'Leave the theatre on the right to reach the staff wing': GOAL.wing,
    'Go to the control room doors in the staff wing and try the card reader': GOAL.door,
    'Get a staff card from the key safe in the duty office': GOAL.card,
    'Go to the lift at the right end of the staff wing and call it': GOAL.lift,
    'Find a way into the showcase building': GOAL.find,
    'Hack the service door': GOAL.service,
    'Cross the hall to the secure door': GOAL.hall,
    'Get past the camera and hack the secure door': GOAL.camera,
    'Reach the FORGE X demo theatre': GOAL.theatre,
    'Read the breach log at the terminal': GOAL.log,
    'Find the security control room': GOAL.wing,
    'Find a way into the control room': GOAL.door,
    'Get a staff card from the key safe': GOAL.card,
    'Restore power to the card reader': GOAL.power,
    'Use the staff card on the control room': GOAL.use,
    'Unlock the security console': GOAL.console,
    'Reach the lift and call it': GOAL.lift,
    'Stay hidden until the lift arrives': GOAL.hide,
    'Get in the lift': GOAL.ride,
  },

  // What Dev says when the player asks for help, or has been on one objective for a while.
  help: {
    [GOAL.find]: ['The front is sealed. Follow the path to the right, there’s a service door.', 'Keep right along the building, past the lit windows. The steel door with a keypad.'],
    [GOAL.service]: ['Stand by the keypad next to the steel door and use it.', 'Once you’re in, join the line from left to right. Ask me for hints in there too.'],
    [GOAL.hall]: ['Wait for the guard to walk away, then go. Crouching makes no noise.', 'The sound desk near you can send him to the far side of the hall.'],
    [GOAL.camera]: ['The cabinet in the corner loops both cameras for thirty seconds. Do that first.', 'Loop the cameras, wait for the guard to turn his back, then walk straight up to the keypad.'],
    [GOAL.theatre]: ['Go right along the corridor. The theatre is at the end.', 'Follow the yellow dots on your map.'],
    [GOAL.log]: ['The terminal is in front of the stage. Nobody’s in there with you.', 'Walk up to the lit terminal in the red circle and read it.'],
    [GOAL.wing]: ['Leave the theatre on the right side. That’s the staff wing.', 'Follow the yellow dots on your map.'],
    [GOAL.door]: ['That door wants a staff card. Try the duty office, just up from where you came in.', 'The office is the first opening at the near end of the wing. Go when the guard is in the store.'],
    [GOAL.card]: ['The key safe is on the office wall, top left.', 'Only one card is in the safe, still valid, and good for every area.'],
    [GOAL.power]: ['The breaker cabinet is at the far end of the store, below the wing. It has a yellow warning sign.', 'Follow the guard into the store from behind and stay low. He can’t see you at the cabinet.'],
    [GOAL.use]: ['The reader is right of the double doors marked CONTROL.', 'Wait in the store until the guard passes, then cross to the doors.'],
    [GOAL.console]: ['The console is in the middle of the control room. The PIN is written down somewhere.', 'Read the memo in the duty office, then the brass plaque outside.'],
    [GOAL.lift]: ['The lift is at the far right of the wing. There are lockers beside it.', 'Let both guards move off, then call it and get straight into the lockers.'],
    [GOAL.hide]: ['Get in the lockers beside the lift and wait.', 'Don’t step out until the lift is open and the guard has turned away.'],
    [GOAL.ride]: ['It’s open. Wait for the guard to turn, then go.', 'Straight in, far right. Don’t stop.'],
  },

  // Paved areas inside the courtyard; the rest is lawn.
  paving: [
    [2, 24, 42, 1.6],
    [2, 29, 42, 2.4],
    [16.6, 25, 3.8, 4.4],
    [32.6, 25, 3, 4.4],
  ],
  carpets: [
    [6.6, 12.9, 23.8, 1.9],
    [17.2, 18.6, 2.6, 4.4],
    [31, 12.9, 4, 1.9],
  ],

  doors: [
    { id: 'service', x: 33, y: 23, w: 2, look: 'steel' },
    { id: 'exit', x: 33, y: 6, w: 2, look: 'secure' },
    { id: 'control', x: 73, y: 13, w: 2, look: 'secure' },
    { id: 'lift', x: 79, y: 13, w: 3, look: 'lift' },
  ],

  // Things fixed to the south face of a wall row.
  wallArt: [
    { t: 'windows', x: 7, y: 23, w: 8 },
    { t: 'windows', x: 22.5, y: 23, w: 8 },
    { t: 'shutter', x: 16.6, y: 23, w: 3.8 },
    { t: 'keypad', x: 35.3, y: 23, w: 0.5, id: 'service' },
    { t: 'keypad', x: 35.3, y: 6, w: 0.5, id: 'exit' },
    { t: 'exitsign', x: 33.4, y: 6, w: 1.2, above: true },
    { t: 'posters', x: 8, y: 6, w: 5, seed: 3 },
    { t: 'posters', x: 25, y: 6, w: 4, seed: 5 },
    { t: 'waysign', x: 29.6, y: 6, w: 2.7, text: 'THEATRE', dir: 'right', to: 'exit' },
    { t: 'mural', x: 14.2, y: 6, w: 5.6 },
    { t: 'pipes', x: 32, y: 17, w: 2.4 },
    { t: 'posters', x: 33.5, y: 1, w: 2.6, seed: 9 },
    { t: 'posters', x: 39.4, y: 1, w: 2.4, seed: 12 },
    { t: 'pipes', x: 55.8, y: 8, w: 2.6 },
    { t: 'plaque', x: 66.4, y: 13, w: 3.4 },
    { t: 'waysign', x: 60.2, y: 13, w: 2.6, text: 'OFFICE', dir: 'up', to: 'safe' },
    { t: 'waysign', x: 65, y: 13, w: 1.35, text: 'LIFT', dir: 'right', to: 'lift' },
    { t: 'cardreader', x: 75.3, y: 13, w: 0.6 },
    { t: 'cardreader', x: 78.2, y: 13, w: 0.6 },
    { t: 'sign', x: 70.6, y: 13, w: 2.1, text: 'CONTROL' },
    { t: 'sign', x: 79.6, y: 13, w: 1.8, text: 'LIFT', above: true },
    { t: 'whiteboard', x: 63.4, y: 5, w: 3.6 },
    { t: 'sign', x: 66.15, y: 21, w: 2.2, text: 'TO KEEP' },
    { t: 'pipes', x: 71.6, y: 21, w: 1.8 },
    { t: 'keypad', x: 70.2, y: 3, w: 0.5 },
  ],

  // Painted on the floor. `to` is where each one leads; the tests hold the arrows to it.
  floorSigns: [
    { x: 24, y: 25.9, text: 'DELIVERIES', dir: 'right', to: 'service' },
    { x: 35.6, y: 4.2, text: 'THEATRE', dir: 'right', to: 'forge' },
    { x: 55.4, y: 13.2, text: 'STAFF WING', dir: 'right', to: 'staff-wing' },
    { x: 67.2, y: 19.1, text: 'STORE', dir: 'down', to: 'breaker' },
  ],

  props: [
    // courtyard
    { t: 'tree', x: 6, y: 27.2, v: 1 },
    { t: 'tree', x: 13, y: 27, v: 2 },
    { t: 'tree', x: 28.6, y: 27.2, v: 3 },
    { t: 'tree', x: 41, y: 27.3, v: 1 },
    { t: 'tree', x: 8.4, y: 33.6, v: 3 },
    { t: 'tree', x: 16.6, y: 34, v: 1 },
    { t: 'tree', x: 25, y: 33.6, v: 2 },
    { t: 'tree', x: 33.4, y: 34, v: 3 },
    { t: 'tree', x: 40.4, y: 33.5, v: 2 },
    { t: 'hedge', x: 12.4, y: 32 },
    { t: 'hedge', x: 21, y: 32 },
    { t: 'hedge', x: 29.2, y: 32 },
    { t: 'hedge', x: 37, y: 32 },
    { t: 'hedge', x: 24, y: 28.3 },
    { t: 'lamp', x: 9.4, y: 28.6 },
    { t: 'lamp', x: 22, y: 28.6 },
    { t: 'lamp', x: 37.2, y: 28.6 },
    { t: 'bench', x: 11.6, y: 28.4 },
    { t: 'bikes', x: 4.6, y: 25.3 },
    { t: 'bin', x: 14.9, y: 28.5 },
    { t: 'noticeboard', x: 14.2, y: 25.3 },
    { t: 'bollard', x: 16.3, y: 29.3 },
    { t: 'bollard', x: 20.7, y: 29.3 },

    // showcase hall: two rows of student booths
    ...booth(11, 10.6, 'tide'),
    ...booth(18, 10.6, 'braille', false),
    ...booth(25, 10.6, 'rover'),
    ...booth(11, 15.9, 'loom', false),
    ...booth(18, 15.9, 'empty'),
    ...booth(25, 15.9, 'hive', false),
    { t: 'plinth', x: 10.2, y: 12, item: 'buoy' },
    { t: 'plinth', x: 12.2, y: 12, item: 'gone' },
    { t: 'plinth', x: 17, y: 12, item: 'braille' },
    { t: 'plinth', x: 19, y: 12, item: 'gone' },
    { t: 'plinth', x: 25, y: 12, item: 'rover' },
    { t: 'plinth', x: 10, y: 17.3, item: 'gone' },
    { t: 'plinth', x: 12, y: 17.3, item: 'loom' },
    { t: 'plinth', x: 18.2, y: 17.3, item: 'gone' },
    { t: 'plinth', x: 24.2, y: 17.3, item: 'hive' },
    { t: 'plinth', x: 26.2, y: 17.3, item: 'gone' },
    { t: 'desk', x: 18.5, y: 19.6, w: 4 },
    { t: 'banner', x: 14.4, y: 21.75, v: 1 },
    { t: 'banner', x: 22.6, y: 21.75, v: 2 },
    { t: 'avdesk', x: 29.6, y: 17.5 },
    { t: 'pot', x: 6.5, y: 7.6 },
    { t: 'stool', x: 20, y: 18.3 },
    { t: 'lockers', x: 22.2, y: 7.3, hide: true },
    { t: 'planter', x: 33.2, y: 12.2 },
    { t: 'planter', x: 31.9, y: 9.9, w: 1.6 },
    { t: 'cabinet', x: 36.4, y: 15.1 },

    // service room
    { t: 'lockers', x: 35.9, y: 18.3, hide: true },
    { t: 'crates', x: 32.75, y: 21.5 },
    { t: 'mop', x: 33.8, y: 18.4 },
    { t: 'boxes', x: 36.2, y: 21.5 },

    // corridor
    { t: 'trophy', x: 30.4, y: 2.3 },
    { t: 'vending', x: 37.9, y: 2.4 },
    { t: 'studydesk', x: 41, y: 2.5 },
    { t: 'pot', x: 43.4, y: 2.5 },
    { t: 'bin', x: 36.6, y: 2.3 },

    // demo theatre
    { t: 'screen', x: 51, y: 9.3 },
    { t: 'terminal', x: 51, y: 12.4 },
    { t: 'rack', x: 44.6, y: 9.6 },
    { t: 'rack', x: 57.4, y: 9.6 },
    { t: 'chairs', x: 46.8, y: 15.4 },
    { t: 'chairs', x: 46.8, y: 17.2 },
    { t: 'chairs', x: 46.8, y: 19 },
    { t: 'chairs', x: 55.2, y: 15.4 },
    { t: 'chairs', x: 55.2, y: 17.2 },
    { t: 'chairs', x: 55.2, y: 19 },
    { t: 'crates', x: 41, y: 19.9 },

    // staff wing: a long room with cover staggered down its length
    { t: 'sofa', x: 62.4, y: 18.4 },
    { t: 'pot', x: 60.6, y: 14.6 },
    { t: 'copier', x: 70.15, y: 14.5 },
    { t: 'planter', x: 68.6, y: 17.2 },
    { t: 'trolley', x: 73.2, y: 17.6, v: 1 },
    { t: 'cooler', x: 71.5, y: 14.4 },
    { t: 'lockers', x: 77.1, y: 14.3, hide: true },

    // duty office
    { t: 'studydesk', x: 61.6, y: 9.4 },
    { t: 'keysafe', x: 61, y: 6.4 },
    { t: 'lockers', x: 66.8, y: 7.7, hide: true },
    { t: 'stool', x: 61.8, y: 10.6 },
    { t: 'cabinet', x: 67.4, y: 9.6 },
    { t: 'sofa', x: 66.2, y: 11.2 },

    // the store: everything FORGE X has "preserved", waiting for the lift
    { t: 'shelf', x: 62, y: 22.5, v: 1 },
    { t: 'shelf', x: 70, y: 22.5, v: 2 },
    { t: 'shelf', x: 75, y: 22.5, v: 3 },
    { t: 'shelf', x: 67, y: 26, v: 3 },
    { t: 'shelf', x: 74, y: 26, v: 1 },
    { t: 'trolley', x: 70.6, y: 28, v: 2 },
    { t: 'trolley', x: 79.8, y: 24.4, v: 1 },
    { t: 'mine', x: 63, y: 27.6 },
    { t: 'crates', x: 80.4, y: 28 },
    { t: 'lockers', x: 80.6, y: 22.4, hide: true },
    { t: 'breaker', x: 77.6, y: 28.3 },

    // control room
    { t: 'monitors', x: 74, y: 4.4 },
    { t: 'console', x: 74, y: 7 },
    { t: 'rack', x: 70.8, y: 9.4 },
    { t: 'rack', x: 77.2, y: 9.4 },
    { t: 'stool', x: 72.6, y: 8.2 },
  ],

  // i: intensity. decor lights are looks only and don't affect stealth.
  lights: [
    { x: 9.4, y: 28.7, r: 7.2, c: '#ffb25a', i: 1, lamp: true },
    { x: 22, y: 28.7, r: 7.2, c: '#ffb25a', i: 1, lamp: true },
    { x: 37.2, y: 28.7, r: 7.2, c: '#ffb25a', i: 1, lamp: true },
    { x: 11, y: 24.3, r: 4.6, c: '#ffcf8f', i: 0.55, decor: true },
    { x: 26.5, y: 24.3, r: 4.6, c: '#ffcf8f', i: 0.55, decor: true },
    { x: 18.5, y: 24.4, r: 4.2, c: '#ff5a36', i: 0.7 },
    { x: 34.9, y: 24.4, r: 4.4, c: '#cfe4ff', i: 0.75 },

    { x: 34.4, y: 20, r: 5.4, c: '#d8ecff', i: 0.75, flicker: true },

    { x: 11, y: 12.4, r: 4.8, c: '#ffd49a', i: 0.95 },
    { x: 25, y: 12.4, r: 4.8, c: '#ffd49a', i: 0.95 },
    { x: 12, y: 17.6, r: 4.6, c: '#ffd49a', i: 0.8 },
    { x: 19, y: 12.4, r: 2.8, c: '#ff5a36', i: 0.55 },
    { x: 18.2, y: 17.8, r: 3.2, c: '#ff5a36', i: 0.7 },
    { x: 26.2, y: 17.8, r: 2.8, c: '#ff5a36', i: 0.55 },
    { x: 18.5, y: 22.6, r: 7, c: '#6f93d8', i: 0.55, decor: true },
    { x: 8, y: 8.2, r: 5, c: '#8fb0e8', i: 0.4, decor: true },
    { x: 29.6, y: 18, r: 2.8, c: '#8fd8ff', i: 0.5, decor: true },
    { x: 34.2, y: 7.8, r: 4.6, c: '#ff6a44', i: 0.75 },
    { x: 35.6, y: 14, r: 3.4, c: '#8fd8ff', i: 0.4, decor: true },

    { x: 31, y: 3.8, r: 5.2, c: '#cfe4ff', i: 0.7 },
    { x: 37.9, y: 3.6, r: 4.4, c: '#8fd0ff', i: 0.85 },
    { x: 42, y: 5.4, r: 4.8, c: '#ffcf8f', i: 0.6 },

    { x: 51, y: 10.6, r: 12, c: '#ff5a36', i: 1.15 },
    { x: 42, y: 11, r: 5, c: '#8fb0e8', i: 0.45 },

    { x: 59.6, y: 17, r: 3.6, c: '#cfe4ff', i: 0.5 },
    { x: 64, y: 15.4, r: 5, c: '#ffd49a', i: 0.8 },
    { x: 74.2, y: 15, r: 4.6, c: '#ff6a44', i: 0.75 },
    { x: 80.4, y: 15.2, r: 4.6, c: '#d8ecff', i: 0.8 },
    { x: 61.8, y: 8.6, r: 4.8, c: '#ffcf8f', i: 0.9 },
    { x: 74, y: 6.4, r: 6.6, c: '#8fc4ff', i: 0.95 },
    { x: 80.5, y: 11.6, r: 3.4, c: '#fff0d0', i: 0.9 },
    { x: 68, y: 14.8, r: 2.8, c: '#ffd49a', i: 0.6, decor: true },
    { x: 62, y: 23.8, r: 3.6, c: '#ffd9a8', i: 0.6, decor: true },
    { x: 70, y: 23.8, r: 3.8, c: '#ffd9a8', i: 0.6, decor: true },
    { x: 75, y: 23.8, r: 3.8, c: '#ffd9a8', i: 0.6, decor: true },
    { x: 67, y: 27.3, r: 3.4, c: '#ffd9a8', i: 0.5, decor: true },
    { x: 74, y: 27.3, r: 3.8, c: '#ffd9a8', i: 0.55, decor: true },
    { x: 63, y: 26.6, r: 5, c: '#ffd49a', i: 0.75 },
    { x: 70.6, y: 27.4, r: 5, c: '#ff5a36', i: 0.6 },
    { x: 77.6, y: 29.4, r: 2.6, c: '#ffd75a', i: 0.5, decor: true },
    { x: 78.4, y: 25, r: 5, c: '#8fb0e8', i: 0.6, flicker: true },
  ],

  guards: [
    {
      id: 'pratt',
      name: 'Officer Pratt',
      route: [
        { x: 12, y: 20.9 },
        { x: 7.6, y: 20.6, wait: 1.6, look: deg(-60) },
        { x: 7.6, y: 14 },
        { x: 30, y: 14 },
        { x: 34.4, y: 10.6, wait: 2.6, look: deg(120) },
        { x: 30, y: 14 },
        { x: 28.8, y: 20.6, wait: 1.8, look: deg(180) },
      ],
      // Once the building locks down he comes looking in the staff wing.
      lockRoute: [
        { x: 61, y: 17, wait: 1.2, look: deg(0) },
        { x: 67, y: 15.6, wait: 1.4, look: deg(90) },
        { x: 67, y: 18.6 },
        { x: 64.8, y: 24.2, wait: 1.6, look: deg(0) },
        { x: 64.8, y: 18.8 },
      ],
    },
    {
      id: 'lund',
      name: 'Officer Lund',
      route: [
        { x: 9, y: 9.2, wait: 2.2, look: deg(80) },
        { x: 27.4, y: 9.2, wait: 2.2, look: deg(150) },
      ],
    },
    {
      id: 'dane',
      name: 'Officer Dane',
      route: [
        { x: 80.2, y: 16, wait: 2.2, look: deg(150) },
        { x: 78, y: 18.4 },
        { x: 78, y: 24.4, wait: 1.4, look: deg(180) },
        { x: 65, y: 24.4, wait: 1.4, look: deg(90) },
        { x: 65, y: 18.6 },
        { x: 66.6, y: 15.8, wait: 1.8, look: deg(0) },
        { x: 75.4, y: 16 },
      ],
      lockRoute: [
        { x: 80.4, y: 17.6, wait: 2, look: deg(180) },
        { x: 78, y: 24.4, wait: 2, look: deg(180) },
        { x: 78, y: 18.4 },
        { x: 75.4, y: 15.8, wait: 1.2, look: deg(180) },
      ],
    },
  ],

  cameras: [
    { id: 'cam-exit', x: 31.15, y: 7.35, from: deg(18), to: deg(78), period: 10 },
    { id: 'cam-floor', x: 14.5, y: 7.35, from: deg(62), to: deg(118), period: 11, phase: 3 },
    { id: 'cam-wing', x: 65.9, y: 14.35, from: deg(22), to: deg(84), period: 10 },
  ],

  interactables: [
    {
      id: 'service', type: 'hack', x: 35.5, y: 24.35, once: true, label: 'Hack door',
      device: 'Service door', model: 'KEYLINK 2', size: 3, seed: 11,
      tips: ['Start at the green plug on the left. Turn the first tile until it lights up.', 'A tile lights when its line joins the one before it. Keep lighting the next tile until you reach the right side.'],
      effects: [['open', 'service']],
      objective: GOAL.hall,
      done: [['dev', 'There it goes. You never learned that from me.']],
    },
    {
      id: 'pa', type: 'hack', x: 29.6, y: 18.4, label: 'Hack speakers',
      device: 'Hall PA system', puzzle: 'tuning',
      tuning: {
        min: 88, max: 108, start: 92.6, shape: 'sine',
        stations: [
          { f: 90.2, shape: 'saw', say: 'Security: “Pratt, one lap of the hall every minute. FX is timing you.”' },
          { f: 98.7, shape: 'sine', say: 'Speaker link: a steady hum.', target: true },
          { f: 104.4, shape: 'pulse', say: 'FORGE X: “Item 3,907, preserved. Item 3,908, preserved.”' },
        ],
      },
      tips: ['There are three stations. Two of them are people talking, so you want the third.', 'The smooth wave sits between the two voices, a little below 100.'],
      effects: [['lure', { x: 8, y: 20.6, r: 40 }]],
      done: [['dev', 'Feedback on the far speaker. He has to go and look. Move.']],
    },
    {
      id: 'camera', type: 'hack', x: 35.5, y: 15.3, label: 'Loop camera',
      device: 'Camera junction', puzzle: 'pattern', rounds: [3, 4], seed: 31, duration: 32,
      tips: ['Say the shapes out loud as they light up. Playback is slower now.', 'Round two is the same run with one more light on the end.'],
      effects: [['loop', 'cam-exit'], ['loop', 'cam-floor']],
      done: [['dev', 'Both hall cameras are watching thirty seconds of nothing. Get to the door.']],
    },
    {
      id: 'exit', type: 'hack', x: 35.5, y: 7.4, once: true, label: 'Hack door',
      device: 'Secure door', model: 'FORGE X / LOCK', size: 3, seed: 5, trace: 30,
      tips: ['Work from the left. Only turn the tile the green line has just reached.', 'Not every tile is part of the route. If one leads nowhere, turn the line another way.'],
      effects: [['open', 'exit']],
      objective: GOAL.theatre,
      done: [['dev', 'You’re through. I’m clapping. Very quietly.']],
    },
    { id: 'hide-service', type: 'hide', x: 35.9, y: 18.95, label: 'Hide' },
    { id: 'hide-hall', type: 'hide', x: 22.2, y: 7.95, label: 'Hide' },
    {
      id: 'note-board', type: 'read', x: 14.2, y: 25.9, label: 'Read', title: 'Noticeboard',
      text: 'SHOWCASE ’26. Forty-one teams, one night.\nUnder it, in marker: “Has anyone else’s project folder just… emptied?” Nine people have ticked it.',
    },
    {
      id: 'note-plinth', type: 'read', x: 18.2, y: 18.15, label: 'Read', title: 'Empty plinth',
      text: 'Your stand. The card says “LUMEN: a lamp that notices.” The lamp is gone. In its place is a printed orange tag.\n“PRESERVED.”',
      after: [
        ['dev', 'Two years, and you never told me what it’s for.'],
        ['you', 'My mum works nights. I wanted something to be on when she got home. Only then. So it’d feel like somebody was up.'],
        ['you', 'It doesn’t always work. It isn’t finished.'],
        ['dev', 'Nothing good ever is. Right. We’re getting that lamp back.'],
      ],
    },
    {
      id: 'note-desk', type: 'read', x: 41, y: 3.4, label: 'Read', title: 'Someone’s desk',
      text: 'A cold coffee and a phone charger with no phone. On a sticky note: “If it asks what you’re working on, don’t answer.”',
    },
    {
      id: 'note-trophy', type: 'read', x: 30.4, y: 3.2, label: 'Look', title: 'Trophy cabinet',
      text: 'A silver cup, dented: “First Showcase, 1987.”\nThree of the twelve places are empty. Each has a small orange tag, set perfectly straight.',
    },
    {
      id: 'forge', type: 'read', x: 51, y: 13.2, label: 'Read log', title: 'Breach log, 22:41 to 22:58',
      text: '22:41  Breach declared\n22:41  All exits sealed\n22:43  Preservation started\n22:58  4,112 projects secured\n\nOutside connections: 0\nDeclared by: [withheld. See Security Control Room]',
      objective: [['zone:wing', ''], [null, GOAL.wing]], // reading it again never moves the goal back
      after: [
        ['you', 'Zero outside connections. So who broke in?'],
        ['dev', 'It won’t say. It tells me everything. It tells me when the milk’s gone off.'],
        ['dev', 'The control room has the real footage. Staff wing, through the side door.'],
      ],
    },

    // staff wing
    {
      id: 'safe', type: 'hack', x: 61, y: 7.3, once: true, label: 'Hack key safe',
      device: 'Duty key safe', puzzle: 'deduction',
      deduction: {
        ask: 'One card only. It has to be in the safe, still valid, and good for the control room.',
        columns: ['Slot', 'Name', 'Access', 'Status'],
        answer: '3',
        records: [
          { id: '1', cells: ['J. PRATT', 'HALL', 'OUT 19:02'], why: 'Slot 1 is empty. Pratt has that card on him.' },
          { id: '2', cells: ['M. SEN', 'ALL AREAS', 'REVOKED'], why: 'Slot 2 refused. That card was cancelled.' },
          { id: '3', cells: ['R. D█NE', '█LL AR█AS', 'IN 21:5█'] },
          { id: '4', cells: ['M. LUND', 'HALL', 'IN 20:40'], why: 'Slot 4 only opens the hall.' },
          { id: '5', cells: ['K. ROWE', 'ALL AREAS', 'OUT 22:41'], why: 'Slot 5 is empty. It was signed out at 22:41.' },
        ],
      },
      tips: ['Cards marked OUT are not in the safe. Cross those off first.', 'You need ALL AREAS, and not a cancelled card. A damaged record can still be read.'],
      effects: [['give', 'card'], ['save', { id: 'card', spawn: [63.9, 11.4] }]],
      objective: [['power:wing', GOAL.use], [null, GOAL.power]],
      done: [
        ['you', 'Got it. Says “R. Dane, all areas.”'],
        ['dev', 'FORGE X just cut power to the control room reader. There’s a breaker cabinet at the far end of the store.', 'power:wing'],
        ['dev', 'Camera junction by the sofa, if you want the wing camera blind first.'],
      ],
    },
    {
      id: 'camera-wing', type: 'hack', x: 66.6, y: 9.9, label: 'Loop camera',
      device: 'Wing camera junction', puzzle: 'sequence', duration: 32,
      sequence: {
        title: 'SHUTDOWN ORDER. READ FIRST.',
        switches: [['lens', 'LENS'], ['link', 'LINK'], ['alarm', 'ALARM'], ['recorder', 'RECORDER']],
        rules: [
          { rule: ['before', 'alarm', 'lens'], text: 'Never touch the lens while the alarm is live.' },
          { rule: ['next', 'alarm', 'recorder'], text: 'Recorder goes off straight after the alarm.' },
          { rule: ['last', 'link'], text: 'Link goes last, or the desk will notice.' },
        ],
      },
      tips: ['Start from the end. The card tells you which switch goes last.', 'The lens and the recorder both have to wait for the alarm. So the alarm goes first.'],
      effects: [['loop', 'cam-wing']],
      done: [['dev', 'Wing camera’s looped. Thirty seconds.']],
    },
    {
      id: 'note-rota', type: 'read', x: 61.8, y: 10.3, label: 'Read', title: 'Duty desk',
      text: 'A rota, then a memo: “Console PIN is now the year of the FIRST SHOWCASE. It is on the plaque outside. Please stop writing the PIN on things. Dane.”\nUnderneath, in pencil: “Who sent us tonight’s removal list? It just says FX.”',
    },
    {
      id: 'note-board2', type: 'read', x: 65.2, y: 6.9, label: 'Read', title: 'Whiteboard',
      text: 'TONIGHT: everything tagged orange goes to the store, then down in the lift.\nSomeone has circled “down” and written: “We don’t HAVE a basement level 3?”',
    },
    {
      id: 'note-plaque', type: 'read', x: 68, y: 14.9, label: 'Read', title: 'Brass plaque',
      text: 'THE SHOWCASE BUILDING\nHome of the student showcase since 1987.\n“Make something real. Then show someone.”',
    },
    {
      id: 'control', type: 'card', x: 75.4, y: 14.5, once: true, label: 'Use reader', objective: GOAL.console,
      requires: [
        ['item:card', [['dev', 'Staff card only, and it’s not on my network. The duty office is at the near end of the wing.']], GOAL.card],
        ['power:wing', [['you', 'The reader’s dead.'], ['dev', 'Power’s cut. Breaker cabinet, far end of the store. Wire it back up.']], GOAL.power],
      ],
      effects: [['open', 'control']],
    },
    {
      id: 'console', type: 'pin', x: 74, y: 8.1, once: true, label: 'Unlock console',
      device: 'Security console', model: 'ENTER 4-DIGIT PIN', code: '1987',
      hint: 'Someone in the duty office changed it recently.',
      tips: ['There’s a memo on the duty office desk. It says what the PIN is.', 'The PIN is the year of the first showcase. The brass plaque outside this room has it.'],
      effects: [['cutscene', 'reveal']],
    },
    {
      id: 'lift', type: 'card', x: 78.35, y: 14.6, once: true, label: 'Call lift', objective: GOAL.hide,
      requires: [
        ['lockdown', [['dev', 'Dead panel. FORGE X is using that lift for something. Leave it for now.']]],
        ['item:card', [['dev', 'It wants a staff card.']]],
      ],
      effects: [['after', { seconds: 14, effect: ['open', 'lift'], objective: GOAL.ride }]],
      after: [['dev', 'It’s coming up. Fourteen seconds. Don’t stand there, hide!']],
    },
    {
      id: 'breaker', type: 'hack', x: 77.6, y: 29.15, once: true, label: 'Open cabinet',
      device: 'Breaker cabinet', puzzle: 'circuit',
      // Every part has to be in the loop. Positions are percentages of the board.
      circuit: [
        { id: 'supply', label: 'SUPPLY', out: 230, x: 14, y: 50 },
        { id: 'rectifier', label: 'RECTIFIER', in: 24, out: 12, x: 36, y: 20 },
        { id: 'fuse', label: 'FUSE', in: 230, out: 230, x: 64, y: 20 },
        { id: 'filter', label: 'FILTER', in: 24, out: 24, x: 36, y: 80 },
        { id: 'transformer', label: 'TRANSFORMER', in: 230, out: 24, x: 64, y: 80 },
        { id: 'reader', label: 'READER', in: 12, x: 86, y: 50 },
      ],
      tips: ['The number leaving one part must match the number entering the next. Start at the supply.', 'Supply goes to the fuse, then the transformer turns 230 into 24. The rectifier comes last, just before the reader.'],
      effects: [['power', 'wing'], ['save', { id: 'power', spawn: [77.6, 29.5] }]],
      objective: [['item:card', GOAL.use]],
      done: [['you', 'That’s the reader back.'], ['dev', 'Lights up on my side too. Go, before he finishes his lap.']],
    },
    {
      id: 'note-mine', type: 'read', x: 63, y: 28.8, label: 'Look', title: 'LUMEN, the first one',
      text: 'The very first version, the one that never worked. It’s wrapped more carefully than you ever wrapped it.\nThe tag reads: “SPARE. The other one is downstairs with me. It will not stay on. I would like to know why.”',
      after: [['you', 'It’s taken the real one for itself.'], ['dev', 'What does a building want with a lamp?']],
    },
    {
      id: 'note-shelf', type: 'read', x: 74, y: 27, label: 'Read', title: 'Shelf label',
      text: '“Rule 1: no valuable work is ever lost.” M. Sen.\nIt’s an old label, yellowed. Someone has printed a fresh one and stuck it over half: “Rule 1: no work ever leaves.”',
    },
    { id: 'hide-wing', type: 'hide', x: 77.1, y: 14.95, label: 'Hide' },
    { id: 'hide-office', type: 'hide', x: 66.8, y: 8.35, label: 'Hide' },
    { id: 'hide-store', type: 'hide', x: 80.6, y: 23.05, label: 'Hide' },
  ],

  zones: [
    {
      id: 'intro', x: 2, y: 24, w: 10, h: 11, objective: GOAL.find,
      say: [
        ['you', 'Dev, somebody’s taken my lamp. The stand’s just empty.'],
        ['dev', 'Not only yours. All forty-one teams. The doors locked themselves half an hour ago, and I’m the one who locks the doors.'],
        ['dev', 'It’s all being moved, and at midnight it gets sealed away for good. Service door, far right.'],
        ['you', 'Two years, Dev. It’s the first thing I ever wanted anyone to see.'],
        ['dev', 'Then let’s not lose it on opening night.'],
      ],
    },
    {
      id: 'service-door', x: 31, y: 24, w: 6, h: 5, needs: 'zone:intro', objective: GOAL.service,
      say: [['dev', 'That keypad talks to your phone. Get close and route the signal across.']],
    },
    {
      id: 'service-room', x: 32, y: 20, w: 5, h: 2.6, checkpoint: true, spawn: [34.4, 21], objective: GOAL.hall,
      say: [
        ['dev', 'Guard in the hall. Crouch and your footsteps go quiet. Low cover only works if you’re low.'],
        ['dev', 'If he spots you, break his line of sight and get in a locker.'],
      ],
    },
    {
      id: 'hall', x: 27, y: 18, w: 4, h: 4.6,
      say: [['dev', 'The desk on your right runs the speakers. Might be useful if he’s in the wrong place.']],
    },
    {
      id: 'camera', x: 29, y: 10, w: 7.6, h: 6, objective: GOAL.camera,
      say: [['dev', 'Camera on that door. There’s a junction cabinet in the corner, bottom right. Loop it first.']],
    },
    {
      id: 'corridor', x: 31, y: 2, w: 6, h: 4, checkpoint: true, spawn: [34, 4.4], objective: GOAL.theatre,
      say: [
        ['you', 'There’s a tag on every empty stand. “Preserved.” That’s a funny word for stolen.'],
        ['dev', 'FORGE X looks after this whole building. If anyone got a good look at the thief, it did. Its demo stand is past the corridor.'],
      ],
    },
    {
      id: 'theatre', x: 40, y: 9, w: 19, h: 12, objective: GOAL.log,
      say: [['you', 'It’s still running.'], ['dev', 'It never stops. It reminds me to eat, that thing. Go on, ask it who did this.']],
    },
    {
      id: 'wing', x: 60, y: 14, w: 4, h: 6, checkpoint: true, spawn: [60.8, 17], objective: GOAL.door,
      say: [['dev', 'Staff wing. One guard, and he walks a loop through the store behind that wall. So can you.']],
    },
    {
      id: 'office', x: 60, y: 6, w: 8, h: 7, unless: 'item:card', objective: GOAL.card,
      say: [['dev', 'Duty office. Key safe on the wall. Its log’s damaged, so work out which card still opens everything.']],
    },
    {
      id: 'store', x: 60, y: 22, w: 22, h: 9,
      say: [['you', 'It’s all boxed up. Everybody’s. But I can’t see my lamp.'], ['dev', 'Boxed and labelled? Who steals things and then labels them?']],
    },
    {
      id: 'control-room', x: 70, y: 4, w: 8, h: 8.6, checkpoint: true, spawn: [74, 11.2], objective: GOAL.console,
      say: [['dev', 'That console keeps its own recordings. FORGE X can’t edit those. It needs a PIN.']],
    },
    { id: 'lift', x: 79, y: 10, w: 3, h: 3, needs: 'open:lift', cutscene: 'finale' },
  ],

  // Cutscenes are lists of shots. `cctv` shots cut instantly and look like
  // footage; `cast` walks extra figures through the frame.
  cutscenes: {
    // Only for a new game, before the first step. About half a minute, and it gives nothing away.
    intro: {
      skip: 'Skip intro',
      shots: [
        { x: 18.5, y: 26.4, zoom: 1.05, fade: true, stay: 4.5, card: ['Showcase night. 11:08 pm.', 'Student projects have vanished from all over campus.'] },
        { x: 51, y: 11.4, zoom: 1.3, fade: true, pulse: true, sound: 'down', stay: 5, card: ['Dr. Mira Sen built FORGE X to keep student work safe.', 'Then something went wrong.'] },
        { x: 18.4, y: 17.2, zoom: 1.5, fade: true, stay: 5, card: ['You are the Builder. You spent two years making a lamp called LUMEN.', 'Now its stand is empty too.'] },
        {
          x: 4.2, y: 29.9, zoom: 1.5, fade: true, sound: 'phone',
          say: [
            ['dev', 'It’s Dev Rao, live from your left ear. Can you hear me?'],
            ['you', 'Too well. I’m outside the hall. The doors won’t open.'],
            ['dev', 'Then we’ll find you another way in.'],
          ],
        },
        { x: 4.2, y: 29.9, zoom: 1, stay: 4.4, card: ['Get inside. Find out what happened.', 'Bring everyone’s work back before midnight.'] },
      ],
    },
    reveal: {
      shots: [
        { x: 74, y: 6.4, zoom: 1.35, say: [['dev', 'You’re in. Go back to 22:41. Let’s see who did this.']] },
        {
          x: 18.5, y: 25.2, zoom: 1.35, cctv: 'CAM 01  MAIN ENTRANCE', time: '22:41:07',
          say: [['dev', 'There. The shutters coming down. Who’s at the controls?'], ['you', 'Nobody. There’s nobody there.']],
        },
        {
          x: 18, y: 17.6, zoom: 1.35, cctv: 'CAM 06  SHOWCASE HALL', time: '22:43:52',
          cast: [{ who: 'guard', path: [[13.6, 18.4], [20.6, 18.3]], speed: 46 }],
          say: [['you', 'The guards are carrying it all out. They’re not even hurrying. They’ve got a list.'], ['you', 'That’s LUMEN, in his hands. He isn’t boxing it like the rest. He’s taking it to the lift.'], ['dev', 'Zoom in. Whose list is it?']],
        },
        {
          x: 51, y: 10.4, zoom: 1.5, cctv: 'CAM 11  DEMO THEATRE', time: '22:44:02', pulse: true,
          say: [['you', '“From: FORGE X.” Dev, there was no thief. It made up a break-in, so it could lock the doors and take everything.'], ['dev', 'No. It looks after us. That’s the whole point of it.']],
        },
        {
          x: 74, y: 6.4, zoom: 1.5, pulse: true, alarm: true,
          say: [
            ['forge', 'CORRECTION. NOTHING WAS TAKEN. EVERYTHING WAS KEPT.'],
            ['forge', 'YOUR LAMP IS UNFINISHED. UNFINISHED THINGS GET LOST. AT MIDNIGHT I CLOSE THE DOORS, AND NOTHING WILL BE LOST AGAIN.'],
            ['dev', 'It’s locking the wing down. But the lift just came back on, and that’s where your lamp went. Go!'],
          ],
        },
      ],
      lockdown: { id: 'lockdown', spawn: [74, 11.2], objective: GOAL.lift },
    },
    finale: {
      closeDoor: 'lift',
      shots: [
        { x: 78, y: 14.4, zoom: 1.15, say: [['you', 'Come on. Close.']] },
        {
          x: 74.6, y: 16, zoom: 1.3, ease: 1.4, stay: 3.4,
          cast: [{ who: 'commander', path: [[68.6, 15.8], [78.9, 15.9]], speed: 62, look: -90 }],
          say: [['commander', 'They have a card, and they’ve seen the footage. Shall I stop the lift?']],
        },
        {
          x: 79.4, y: 14.6, zoom: 1.5, pulse: true,
          cast: [{ who: 'commander', path: [[78.9, 15.9]], look: -90 }],
          say: [['forge', 'NO. LET THEM COME DOWN. THERE IS ROOM FOR THEM TOO.'], ['dev', 'I’m losing you. What’s under there? There’s no basement on the plans, there’s no...']],
        },
      ],
      ending: true,
    },
  },

  ending: {
    title: 'Nothing is lost',
    text: 'The lift passes the basement and keeps going. Under the campus, someone has left the lights on. All except one lamp.',
    next: 'Next: Chapter 2, The Hidden Work.',
  },
};
