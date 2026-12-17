// World units are pixels at zoom 1. One tile = 32 units.
export const TILE = 32;
export const WALL_H = 40; // visual height of walls; the camera looks down at an angle
export const NAV_CELL = 16;

export const PLAYER = {
  radius: 9,
  walk: 126,
  crouch: 62,
  walkNoise: 78, // how far footsteps carry; crouching is silent
  interactRange: 46,
};

export const GUARD = {
  radius: 9,
  patrol: 62,
  investigate: 84,
  chase: 136, // slightly faster than the player: break line of sight, don't outrun
  fov: (34 * Math.PI) / 180, // half-angle
  range: 225,
  closeSense: 34,
  catchDist: 23,
  suspicionAt: 0.35,
};

export const CAMERA = {
  fov: (23 * Math.PI) / 180,
  range: 265,
};

export const DRONE = {
  radius: 10,
  patrol: 74,
  rush: 112,
  follow: 100, // slower than walking: you can always leave its light
  keep: 70,
  fov: (27 * Math.PI) / 180,
  range: 185,
};

export const COLORS = {
  bone: 0xece4d4,
  forge: 0xff5a36, // FORGE X and everything it controls
  signal: 0x7fe8bd, // the player's phone
  amber: 0xffb65c, // sodium lamps, human warmth
};
