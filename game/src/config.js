// Comet Cup: pitch geometry, match rules and team colours.
// One file, one job: every number the rest of the game shares lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const HUD_H = 64;

// The pitch sits between the two crowd stands.
export const PITCH = {
  left: 76,
  top: 112,
  right: 1204,
  bottom: 656,
};

// Goal mouths on the left and right touchlines.
export const GOAL = {
  halfHeight: 62, // mouth is 124 px tall, centred on the pitch
  depth: 26, // net box drawn outside the pitch
  post: 5,
};

export const MATCH_SECONDS = 120; // a 2:00 match
export const GOAL_CELEBRATION_SECONDS = 3.0;
export const KICKOFF_SECONDS = 1.6;

export const PLAYER_R = 13;
export const BALL_R = 7;
export const DRIBBLE_DIST = 20; // ball sticks this far ahead of its carrier

// Speeds in px per second.
export const SPEED = {
  walk: 175,
  sprint: 265,
  ai: 185,
  gk: 215,
  ballFriction: 0.62, // ball speed kept per second while rolling
  pass: 560,
  shotMin: 480,
  shotMax: 900,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 26, // per second
  regen: 13, // per second while not sprinting
  lowSpeed: 0.78, // speed factor when stamina is under 25
};

export const TEAMS = {
  azure: {
    key: 'azure',
    name: 'AZURE',
    fullName: 'Azure Comets',
    kit: '#2f7fe0',
    kitDark: '#1d5cb0',
    trim: '#bfe0ff',
    shorts: '#123a6b',
  },
  crimson: {
    key: 'crimson',
    name: 'CRIMSON',
    fullName: 'Crimson Foxes',
    kit: '#e04a3a',
    kitDark: '#a92e22',
    trim: '#ffd2c8',
    shorts: '#5c1710',
  },
};

// Squads: number, name, role, home spot (fractions across the pitch, 0..1
// from the team's own goal). Azure attacks right, Crimson attacks left.
export const SQUADS = {
  azure: [
    { num: 1, name: 'K. Moss', role: 'gk', hx: 0.03, hy: 0.5 },
    { num: 4, name: 'D. Okafor', role: 'df', hx: 0.24, hy: 0.28 },
    { num: 5, name: 'L. Brandt', role: 'df', hx: 0.24, hy: 0.72 },
    { num: 9, name: 'R. Vela', role: 'fw', hx: 0.55, hy: 0.32 },
    { num: 10, name: 'S. Ibarra', role: 'fw', hx: 0.55, hy: 0.68 },
  ],
  crimson: [
    { num: 1, name: 'T. Hale', role: 'gk', hx: 0.97, hy: 0.5 },
    { num: 3, name: 'M. Dube', role: 'df', hx: 0.76, hy: 0.28 },
    { num: 6, name: 'A. Ferro', role: 'df', hx: 0.76, hy: 0.72 },
    { num: 8, name: 'N. Kaur', role: 'fw', hx: 0.45, hy: 0.32 },
    { num: 11, name: 'P. Lindt', role: 'fw', hx: 0.45, hy: 0.68 },
  ],
};

export const CONTROLS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  pass: ['KeyZ', 'KeyJ'],
  shoot: ['KeyX', 'KeyK'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  start: ['Enter', 'Space'],
  restart: ['KeyR'],
};

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
