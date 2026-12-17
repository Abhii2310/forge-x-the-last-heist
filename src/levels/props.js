// Physical facts about every prop, shared by the simulation (collision, cover)
// and the renderer (footprint, height). Painting lives in render/props/.
//   cover 'tall'  always blocks sight
//   cover 'low'   hides a crouching player
//   solidRect     collision smaller than the footprint, e.g. a tree trunk
const tall = (w, d, h, extra) => ({ w, d, h, solid: true, cover: 'tall', ...extra });
const low = (w, d, h, extra) => ({ w, d, h, solid: true, cover: 'low', ...extra });
const flat = (w, d, h, extra) => ({ w, d, h, solid: false, ...extra });

export const PROPS = {
  // courtyard
  tree: tall(40, 30, 104, { pad: 34, solidRect: [13, 10, 14, 12] }),
  hedge: low(128, 22, 25),
  lamp: flat(14, 12, 84, { solid: true, solidRect: [4, 3, 6, 6] }),
  bench: low(58, 18, 20),
  bikes: low(84, 26, 26),
  bin: low(18, 16, 26),
  noticeboard: tall(62, 10, 46),
  bollard: flat(9, 8, 20, { solid: true }),

  // showcase hall
  panelH: tall(160, 8, 42),
  panelV: tall(8, 44, 42),
  plinth: low(36, 26, 21),
  desk: low(128, 24, 24),
  avdesk: low(62, 26, 24),
  planter: low(90, 20, 18, { pad: 14 }),
  pot: low(22, 20, 18, { pad: 20, h: 18 }),
  banner: flat(30, 8, 56, { solid: true, cover: 'tall' }),
  cabinet: tall(30, 18, 44),
  lockers: tall(62, 18, 47),
  crates: tall(46, 34, 46),
  boxes: low(44, 28, 24),
  mop: flat(22, 16, 30, { solid: true }),
  stool: flat(16, 14, 14, { solid: true }),

  // corridor and theatre
  trophy: tall(90, 16, 46),
  vending: tall(40, 24, 54),
  chairs: low(124, 20, 22),
  rack: tall(40, 26, 56),
  screen: tall(270, 14, 92, { pad: 16 }),
  terminal: low(34, 22, 26),
  studydesk: low(60, 26, 22),

  // staff wing, store and control room
  shelf: tall(96, 20, 54),
  trolley: low(50, 26, 22),
  copier: low(38, 24, 28),
  sofa: low(76, 26, 22),
  cooler: flat(16, 14, 38, { solid: true, cover: 'tall' }),
  keysafe: tall(30, 14, 40),
  console: low(150, 28, 25),
  monitors: tall(250, 14, 74),
  mine: low(40, 28, 21),
  breaker: tall(44, 18, 46),

  // Chapter 2: research floor
  labbench: low(124, 26, 26),
  labdesk: low(62, 26, 24),
  divider: tall(124, 7, 42),
  fume: tall(56, 22, 60),
  dock: flat(44, 30, 7),
  chair: flat(16, 14, 22, { solid: true }),
  robotarm: low(44, 34, 24, { pad: 26 }),
  workbench: low(112, 28, 24),
  printer: low(34, 28, 30),
  worklamp: flat(16, 12, 62, { solid: true, solidRect: [5, 3, 6, 6] }),
  switchbox: flat(16, 10, 34, { solid: true }),
  barrier: low(96, 14, 26),
  pillar: tall(30, 24, 66),
  generator: tall(88, 44, 50),
  transformer: tall(46, 34, 54),
  switchgear: tall(96, 16, 56),
  bigcrate: tall(54, 34, 46),
  pallet: low(62, 40, 26),
  mast: tall(26, 20, 84),
  transmitter: low(124, 26, 28),
  tapes: tall(48, 22, 58),
  cot: low(80, 30, 16),
  recdesk: low(62, 24, 24),

  // Chapter 3: the Archive Vault
  stack: tall(96, 22, 80),
  monolith: tall(34, 26, 96),
  pod: tall(52, 26, 60),
  server: tall(62, 24, 62),
  grate: flat(42, 28, 1),
  holo: low(44, 30, 14, { pad: 46 }),
  retrieval: low(128, 28, 26, { pad: 30 }),
  reeldesk: low(86, 28, 24, { pad: 22 }),
  stampdesk: low(62, 26, 22, { pad: 16 }),
  junction: tall(60, 18, 54, { pad: 16 }),
  cage: tall(96, 36, 62),
  analyser: low(124, 28, 26, { pad: 30 }),
  opdesk: low(60, 26, 22, { pad: 18 }),
  lever: flat(16, 12, 34, { solid: true }),
  screenwall: tall(96, 10, 48),
  pylon: tall(44, 26, 82),
  core: low(176, 84, 24, { pad: 100 }),
};
