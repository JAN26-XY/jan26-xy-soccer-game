// The match: title, kickoff, playing, goal celebrations, full time.
// One file, one job: the clock, the score and the flow between phases.

import { GOAL_CELEBRATION_SECONDS, KICKOFF_SECONDS, MATCH_SECONDS, PITCH } from './config.js';
import { placeBallAtSpot } from './physics.js';

export const PHASE = {
  TITLE: 'title',
  KICKOFF: 'kickoff',
  PLAYING: 'playing',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
};

export function makeMatch() {
  return {
    phase: PHASE.TITLE,
    clock: MATCH_SECONDS,
    score: { azure: 0, crimson: 0 },
    phaseTimer: 0,
    goalTeam: null,
    scorer: null,
    flash: '',
    flashTimer: 0,
    stats: { shots: 0, passes: 0, goals: 0 },
    banner: '',
    bannerTimer: 0,
  };
}

export function startMatch(match, teams, ball) {
  match.phase = PHASE.KICKOFF;
  match.phaseTimer = KICKOFF_SECONDS;
  match.clock = MATCH_SECONDS;
  match.score = { azure: 0, crimson: 0 };
  match.stats = { shots: 0, passes: 0, goals: 0 };
  match.flash = '';
  match.banner = 'KICK OFF';
  match.bannerTimer = KICKOFF_SECONDS;
  resetPositions(teams, ball, 'azure');
}

export function resetPositions(teams, ball, kickoffTeam) {
  for (const p of [...teams.azure, ...teams.crimson]) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.charge = 0;
    p.charging = false;
    p.stealTimer = 0;
    p.stamina = 100;
  }
  placeBallAtSpot(ball, (PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2);
  // The kickoff team starts with the ball at the centre spot.
  const taker = kickoffTeam === 'azure'
    ? teams.azure.find((p) => p.num === 10)
    : teams.crimson.find((p) => p.num === 11);
  if (taker) {
    taker.x = (PITCH.left + PITCH.right) / 2 - (kickoffTeam === 'azure' ? 24 : -24);
    taker.y = (PITCH.top + PITCH.bottom) / 2;
    ball.carrier = taker;
    ball.lastTouch = taker;
  }
}

function onGoal(match, teams, ball, scoringTeam) {
  match.score[scoringTeam] += 1;
  match.stats.goals += 1;
  match.phase = PHASE.GOAL;
  match.phaseTimer = GOAL_CELEBRATION_SECONDS;
  match.goalTeam = scoringTeam;
  const scorer = ball.lastTouch;
  match.scorer = scorer && scorer.team === scoringTeam ? scorer : null;
  match.banner = `GOAL! ${scoringTeam === 'azure' ? 'AZURE' : 'CRIMSON'}`;
  match.bannerTimer = GOAL_CELEBRATION_SECONDS;
  match.flash = '';
  ball.vx = 0;
  ball.vy = 0;
}

export function updateMatch(match, teams, ball, dt) {
  if (match.flashTimer > 0) match.flashTimer -= dt;
  if (match.bannerTimer > 0) match.bannerTimer -= dt;

  switch (match.phase) {
    case PHASE.TITLE:
      break;
    case PHASE.KICKOFF: {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.phase = PHASE.PLAYING;
        match.banner = '';
      }
      break;
    }
    case PHASE.PLAYING: {
      match.clock -= dt;
      if (match.clock <= 0) {
        match.clock = 0;
        match.phase = PHASE.FULLTIME;
        match.banner = 'FULL TIME';
        match.bannerTimer = 4;
        ball.carrier = null;
        ball.vx = 0;
        ball.vy = 0;
      }
      break;
    }
    case PHASE.GOAL: {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        const conceding = match.goalTeam === 'azure' ? 'crimson' : 'azure';
        match.phase = PHASE.KICKOFF;
        match.phaseTimer = KICKOFF_SECONDS;
        match.banner = 'KICK OFF';
        match.bannerTimer = KICKOFF_SECONDS;
        match.goalTeam = null;
        match.scorer = null;
        resetPositions(teams, ball, conceding);
      }
      break;
    }
    case PHASE.FULLTIME:
      break;
    default:
      break;
  }
  return match;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export { onGoal };
