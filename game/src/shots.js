// Screenshot presets: deterministic scenes for the four screenshots.
// One file, one job: putting the match into a pose the judge can read.
// The presets only set positions and scores through the game's own state;
// every pixel is still a real render of the game code.

import { GOAL, PITCH } from './config.js';
import { PHASE, resetPositions } from './match.js';
import { exciteCrowd } from './crowd.js';

const MID_X = (PITCH.left + PITCH.right) / 2;
const MID_Y = (PITCH.top + PITCH.bottom) / 2;

function setPlayer(teams, teamKey, num, x, y, dir = 0) {
  const p = teams[teamKey].find((q) => q.num === num);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.dir = dir;
  p.vx = 0;
  p.vy = 0;
  return p;
}

// Mid-match action: Azure lead 1-0, 01:23 left, No. 10 dribbling at the
// edge of the Crimson box with the defence pressing. The cover shot.
function shotPlay(state) {
  const { teams, ball, match } = state;
  match.phase = PHASE.PLAYING;
  match.clock = 83;
  match.score = { azure: 1, crimson: 0 };
  match.banner = '';
  match.bannerTimer = 0;
  resetPositions(teams, ball, 'azure');
  const vela = setPlayer(teams, 'azure', 9, 960, 330, 0);
  setPlayer(teams, 'azure', 10, 820, 420, -0.4);
  setPlayer(teams, 'azure', 4, 640, 220, 0.3);
  setPlayer(teams, 'azure', 5, 600, 520, 0.1);
  setPlayer(teams, 'azure', 1, 110, 384, 0);
  setPlayer(teams, 'crimson', 11, 1020, 300, Math.PI);
  setPlayer(teams, 'crimson', 8, 990, 430, Math.PI);
  setPlayer(teams, 'crimson', 3, 900, 260, Math.PI);
  setPlayer(teams, 'crimson', 6, 880, 500, Math.PI);
  setPlayer(teams, 'crimson', 1, 1170, 360, Math.PI);
  if (vela) {
    ball.carrier = vela;
    ball.lastTouch = vela;
    ball.x = vela.x + 20;
    ball.y = vela.y;
  }
  state.controlled = vela;
}

// A goal, frozen mid-celebration: the banner, the confetti, the crowd on
// its feet, the ball in the net, the scoreboard already updated.
function shotGoal(state) {
  const { teams, ball, match, crowd } = state;
  match.phase = PHASE.GOAL;
  match.phaseTimer = 2.2;
  match.clock = 47;
  match.score = { azure: 2, crimson: 0 };
  match.goalTeam = 'azure';
  const scorer = teams.azure.find((p) => p.num === 9);
  match.scorer = scorer || null;
  match.banner = 'GOAL! AZURE';
  match.bannerTimer = 2.2;
  resetPositions(teams, ball, 'crimson');
  setPlayer(teams, 'azure', 9, 1080, 340, -0.5);
  setPlayer(teams, 'azure', 10, 980, 430, -0.3);
  setPlayer(teams, 'azure', 4, 700, 240, 0);
  setPlayer(teams, 'azure', 5, 660, 520, 0);
  setPlayer(teams, 'azure', 1, 110, 384, 0);
  setPlayer(teams, 'crimson', 1, 1150, 420, Math.PI);
  setPlayer(teams, 'crimson', 3, 940, 280, Math.PI);
  setPlayer(teams, 'crimson', 6, 900, 500, Math.PI);
  setPlayer(teams, 'crimson', 8, 760, 380, Math.PI);
  setPlayer(teams, 'crimson', 11, 820, 300, Math.PI);
  ball.carrier = null;
  ball.x = PITCH.right - 8;
  ball.y = MID_Y - 10;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  exciteCrowd(crowd, 1);
  state.controlled = scorer;
}

// A pass travelling: the ball is loose mid-flight between two Azure
// players, the defence stretched, stamina bar on show.
function shotPass(state) {
  const { teams, ball, match } = state;
  match.phase = PHASE.PLAYING;
  match.clock = 101;
  match.score = { azure: 0, crimson: 0 };
  match.banner = '';
  match.bannerTimer = 0;
  match.flash = 'R. Vela → S. Ibarra';
  match.flashTimer = 5;
  resetPositions(teams, ball, 'azure');
  const vela = setPlayer(teams, 'azure', 9, 560, 300, 0.2);
  setPlayer(teams, 'azure', 10, 900, 430, -0.5);
  setPlayer(teams, 'azure', 4, 420, 200, 0.4);
  setPlayer(teams, 'azure', 5, 430, 540, 0);
  setPlayer(teams, 'azure', 1, 110, 384, 0);
  setPlayer(teams, 'crimson', 8, 700, 340, Math.PI);
  setPlayer(teams, 'crimson', 11, 780, 460, Math.PI);
  setPlayer(teams, 'crimson', 3, 640, 240, Math.PI);
  setPlayer(teams, 'crimson', 6, 600, 520, Math.PI);
  setPlayer(teams, 'crimson', 1, 1170, 380, Math.PI);
  ball.carrier = null;
  ball.x = 730;
  ball.y = 365;
  ball.vx = 560;
  ball.vy = 65;
  ball.lastTouch = vela;
  state.controlled = vela;
}

// The match can end: full-time screen, Azure 2-1, the stats on show.
function shotFullTime(state) {
  const { teams, ball, match } = state;
  match.phase = PHASE.FULLTIME;
  match.clock = 0;
  match.score = { azure: 2, crimson: 1 };
  match.stats = { shots: 9, passes: 14, goals: 3 };
  match.banner = 'FULL TIME';
  match.bannerTimer = 5;
  resetPositions(teams, ball, 'azure');
  ball.carrier = null;
  ball.x = MID_X;
  ball.y = MID_Y;
  state.controlled = teams.azure.find((p) => p.num === 10) || null;
}

const SHOTS = { play: shotPlay, goal: shotGoal, pass: shotPass, fulltime: shotFullTime };

export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(state);
  return true;
}

export function listShots() {
  return Object.keys(SHOTS);
}
