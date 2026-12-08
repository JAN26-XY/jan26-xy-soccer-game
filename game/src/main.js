// Comet Cup: the game loop and the wiring between the pieces.
// One file, one job: start the loop, step the match, draw the frame.

import { VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { makeBall, stepBall } from './physics.js';
import { makeTeams, updatePlayers } from './players.js';
import { PHASE, makeMatch, onGoal, startMatch, updateMatch } from './match.js';
import { exciteCrowd, makeCrowd, updateCrowd } from './crowd.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const state = {
  input: new Input(canvas),
  teams: makeTeams(),
  ball: makeBall(),
  match: makeMatch(),
  crowd: makeCrowd(seed),
  controlled: null,
  frozen: false, // a ?shot= preset freezes play so the scene stays put
  frames: 0,
  errors: [],
};

window.addEventListener('error', (e) => {
  state.errors.push(String(e.message || e.error || 'error'));
});

if (shotName && applyShot(state, shotName)) {
  state.frozen = true;
}

function update(dt) {
  const { match, teams, ball, input } = state;

  if (match.phase === PHASE.TITLE) {
    if (input.tapped('start') || input.mouse.clicked) {
      startMatch(match, teams, ball);
    }
    return;
  }
  if (match.phase === PHASE.FULLTIME) {
    if (input.tapped('restart')) {
      startMatch(match, teams, ball);
    }
    return;
  }
  if (match.phase === PHASE.PLAYING) {
    updatePlayers(state, dt);
    const event = stepBall(ball, dt);
    if (event === 'azure' || event === 'crimson') {
      onGoal(match, teams, ball, event);
      exciteCrowd(state.crowd, 1);
    } else if (event === 'post') {
      match.flash = 'Off the post!';
      match.flashTimer = 1.2;
    }
  }
  updateMatch(match, teams, ball, dt);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (!state.frozen) update(dt);
  updateCrowd(state.crowd, dt);
  drawGame(ctx, state);
  state.frames += 1;
  state.input.endFrame();
  requestAnimationFrame(frame);
}

// What the playtest driver reads: phase, clock, score, ball and any errors.
window.__comet = {
  state,
  ready: () => state.frames > 2,
  snapshot: () => ({
    phase: state.match.phase,
    clock: Math.round(state.match.clock * 10) / 10,
    score: { ...state.match.score },
    ball: {
      x: Math.round(state.ball.x),
      y: Math.round(state.ball.y),
      carrier: state.ball.carrier ? `#${state.ball.carrier.num} ${state.ball.carrier.name}` : null,
    },
    controlled: state.controlled ? `#${state.controlled.num} ${state.controlled.name}` : null,
    frames: state.frames,
    errors: [...state.errors],
  }),
};

requestAnimationFrame(frame);
