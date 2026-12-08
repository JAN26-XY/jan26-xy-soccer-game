// The two teams: who the player controls, how the AI presses, marks,
// keeps goal, passes, shoots and runs out of breath.
// One file, one job: every player on the pitch lives here.

import {
  BALL_R,
  DRIBBLE_DIST,
  GOAL,
  PITCH,
  PLAYER_R,
  SPEED,
  SQUADS,
  STAMINA,
  TEAMS,
  clamp,
  dist,
} from './config.js';
import { kickBall, passBall } from './physics.js';

export function makePlayer(teamKey, spec, pitchW, pitchH) {
  const team = TEAMS[teamKey];
  return {
    team: teamKey,
    num: spec.num,
    name: spec.name,
    role: spec.role,
    x: PITCH.left + spec.hx * (PITCH.right - PITCH.left),
    y: PITCH.top + spec.hy * (PITCH.bottom - PITCH.top),
    homeX: PITCH.left + spec.hx * (PITCH.right - PITCH.left),
    homeY: PITCH.top + spec.hy * (PITCH.bottom - PITCH.top),
    vx: 0,
    vy: 0,
    dir: teamKey === 'azure' ? 0 : Math.PI, // facing up the pitch
    stamina: STAMINA.max,
    sprinting: false,
    charge: 0, // shot charge 0..1 while the shoot key is held
    charging: false,
    stealTimer: 0,
    kit: team.kit,
    kitDark: team.kitDark,
    trim: team.trim,
  };
}

export function makeTeams() {
  return {
    azure: SQUADS.azure.map((s) => makePlayer('azure', s)),
    crimson: SQUADS.crimson.map((s) => makePlayer('crimson', s)),
  };
}

export function allPlayers(teams) {
  return [...teams.azure, ...teams.crimson];
}

export function attackDir(teamKey) {
  return teamKey === 'azure' ? 1 : -1; // azure attacks right, crimson left
}

export function ownGoalX(teamKey) {
  return teamKey === 'azure' ? PITCH.left : PITCH.right;
}

export function enemyGoalX(teamKey) {
  return teamKey === 'azure' ? PITCH.right : PITCH.left;
}

function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
  p.dir = Math.atan2(ty - p.y, tx - p.x);
}

function applyStamina(p, wantSprint, dt) {
  p.sprinting = wantSprint && p.stamina > 1;
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt);
}

function speedOf(p, base) {
  let s = base * (p.sprinting ? SPEED.sprint / SPEED.walk : 1);
  if (p.stamina < 25) s *= STAMINA.lowSpeed;
  return s;
}

function stepPlayer(p, dt) {
  p.x = clamp(p.x + p.vx * dt, PITCH.left - 8, PITCH.right + 8);
  p.y = clamp(p.y + p.vy * dt, PITCH.top + 6, PITCH.bottom - 6);
}

// The controlled player is the Azure outfield player nearest the ball.
export function pickControlled(teams, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of teams.azure) {
    if (p.role === 'gk') continue;
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Best pass target: the teammate most in the aim direction, preferring an
// open one ahead of the ball.
function pickPassTarget(from, teammates, aimX, aimY) {
  let best = null;
  let bestScore = -Infinity;
  for (const t of teammates) {
    if (t === from) continue;
    const dx = t.x - from.x;
    const dy = t.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    const align = (dx * aimX + dy * aimY) / d; // 1 = straight at the aim
    if (align < -0.2) continue;
    const score = align * 2 - d / 900 + (t.role === 'fw' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export function updatePlayers(state, dt) {
  const { teams, ball, input, match } = state;
  const players = allPlayers(teams);
  const controlled = pickControlled(teams, ball);
  state.controlled = controlled;

  // --- The player you control -------------------------------------------
  const ix = input.axisX();
  const iy = input.axisY();
  const moving = ix !== 0 || iy !== 0;
  if (moving) {
    const len = Math.hypot(ix, iy);
    const wantSprint = input.held('sprint');
    applyStamina(controlled, wantSprint, dt);
    const sp = speedOf(controlled, SPEED.walk);
    controlled.vx = (ix / len) * sp;
    controlled.vy = (iy / len) * sp;
    controlled.dir = Math.atan2(iy, ix);
  } else {
    applyStamina(controlled, false, dt);
    controlled.vx = 0;
    controlled.vy = 0;
  }

  // Pass: Z / J, or right-click. The ball travels to a teammate.
  if (input.tapped('pass') && ball.carrier === controlled) {
    const aimX = moving ? ix : Math.cos(controlled.dir);
    const aimY = moving ? iy : Math.sin(controlled.dir);
    const len = Math.hypot(aimX, aimY) || 1;
    const target = pickPassTarget(controlled, teams.azure, aimX / len, aimY / len);
    if (target) {
      const lead = 26;
      passBall(ball, target.x + target.vx * 0.12 + (target.x - controlled.x) * 0.08, target.y + lead * 0.1);
      ball.lastTouch = controlled;
      match.stats.passes += 1;
      match.flash = `${controlled.name} → ${target.name}`;
      match.flashTimer = 1.2;
    }
  }

  // Shoot: hold X / K to charge, release to shoot; click shoots at the point.
  if (ball.carrier === controlled) {
    if (input.held('shoot')) {
      controlled.charging = true;
      controlled.charge = Math.min(1, controlled.charge + dt / 0.9);
    } else if (controlled.charging) {
      controlled.charging = false;
      const power = 0.25 + 0.75 * controlled.charge;
      const gx = enemyGoalX('azure');
      const gy = (PITCH.top + PITCH.bottom) / 2 + (Math.random() - 0.5) * 40;
      kickBall(ball, gx, gy, power, 0.55 + 0.45 * controlled.charge);
      ball.lastTouch = controlled;
      match.stats.shots += 1;
      controlled.charge = 0;
    }
  } else {
    // Lose the ball mid-charge and the wind-up is gone, not banked.
    controlled.charging = false;
    controlled.charge = 0;
  }
  if (input.mouse.clicked && ball.carrier === controlled) {
    const d = dist(ball.x, ball.y, input.mouse.x, input.mouse.y);
    const power = clamp(d / 700, 0.3, 1);
    kickBall(ball, input.mouse.x, input.mouse.y, power, 0.5);
    ball.lastTouch = controlled;
    match.stats.shots += 1;
    controlled.charging = false;
    controlled.charge = 0;
  }

  // --- AI: teammates hold shape, one makes a run ------------------------
  for (const p of teams.azure) {
    if (p === controlled) continue;
    aiTeammate(p, state, dt);
  }

  // --- AI: Crimson presses, marks and keeps goal ------------------------
  for (const p of teams.crimson) {
    aiOpponent(p, state, dt);
  }

  // Goalkeepers on both sides track the ball along their line.
  for (const p of players) {
    if (p.role === 'gk') aiGoalkeeper(p, state, dt);
  }

  for (const p of players) stepPlayer(p, dt);

  // Keep players out of each other.
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      const min = PLAYER_R * 2 - 2;
      if (d < min && d > 0.01) {
        const push = (min - d) / 2;
        const nx = (b.x - a.x) / d;
        const ny = (b.y - a.y) / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // --- The ball: dribbling, stealing, loose touches ---------------------
  if (ball.carrier) {
    const c = ball.carrier;
    ball.x = c.x + Math.cos(c.dir) * DRIBBLE_DIST;
    ball.y = c.y + Math.sin(c.dir) * DRIBBLE_DIST;
    ball.z = 0;
    // An opponent pressing the carrier steals it after a short tussle.
    for (const p of players) {
      if (p.team === c.team) continue;
      if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 2) {
        p.stealTimer += dt;
        if (p.stealTimer > 0.35) {
          ball.carrier = p;
          ball.lastTouch = p;
          p.stealTimer = 0;
          if (p.team === 'crimson') match.flash = `${p.name} wins it back!`;
          else match.flash = `${p.name} wins it back!`;
          match.flashTimer = 1.2;
        }
      } else {
        p.stealTimer = Math.max(0, p.stealTimer - dt * 2);
      }
    }
  } else {
    // A loose ball is picked up by the first player who reaches it.
    // The kicker cannot re-trap it during the grace window, or a kick
    // would come straight back to their feet.
    for (const p of players) {
      if (ball.z > 24) continue; // a rising shot cannot be trapped
      if (ball.grace > 0 && p === ball.lastTouch) continue;
      if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 2) {
        ball.carrier = p;
        ball.lastTouch = p;
        ball.vx = 0;
        ball.vy = 0;
        break;
      }
    }
  }
}

function aiTeammate(p, state, dt) {
  const { ball, teams } = state;
  const carrier = ball.carrier;
  const weHaveIt = carrier && carrier.team === 'azure';
  // A loose ball: the nearest Azure outfield player runs to meet it, so a
  // pass actually connects instead of flying past its receiver.
  if (!carrier) {
    const mates = teams.azure.filter((q) => q !== state.controlled && q.role !== 'gk');
    const nearest = mates.sort(
      (a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y),
    )[0];
    if (p === nearest) {
      applyStamina(p, false, dt);
      moveToward(p, ball.x + ball.vx * 0.15, ball.y + ball.vy * 0.15, SPEED.ai, dt);
      return;
    }
  }
  const dir = attackDir('azure');
  let tx = p.homeX;
  let ty = p.homeY;
  if (weHaveIt && p.role === 'fw') {
    // One forward makes a run beyond the ball.
    tx = ball.x + dir * 150;
    ty = p.homeY + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.3;
    tx = clamp(tx, PITCH.left + 40, PITCH.right - 40);
  } else if (weHaveIt) {
    // Defenders push up a little and offer a passing lane.
    tx = p.homeX + dir * 60;
  } else {
    // Without the ball, fall back toward our own goal.
    tx = p.homeX - dir * 40;
    ty = p.homeY + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.25;
  }
  applyStamina(p, false, dt);
  moveToward(p, tx, ty, SPEED.ai * 0.9, dt);
}

function aiOpponent(p, state, dt) {
  const { ball, teams } = state;
  const carrier = ball.carrier;
  const theyHaveIt = carrier && carrier.team === 'crimson';
  const pressers = teams.crimson
    .filter((q) => q.role !== 'gk')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const dir = attackDir('crimson');
  let tx;
  let ty;
  if (p === pressers[0] || p === pressers[1]) {
    // The two nearest press the ball; the first goes at the carrier.
    if (p === pressers[0]) {
      tx = ball.x;
      ty = ball.y;
    } else {
      tx = ball.x + dir * 60;
      ty = ball.y + (p.homeY > (PITCH.top + PITCH.bottom) / 2 ? 60 : -60);
    }
    applyStamina(p, true, dt);
    moveToward(p, tx, ty, speedOf(p, SPEED.ai), dt);
    return;
  }
  if (theyHaveIt && p.role === 'fw') {
    tx = ball.x + dir * 140;
    ty = p.homeY + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.3;
  } else {
    tx = p.homeX - dir * 50;
    ty = p.homeY + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.3;
  }
  applyStamina(p, false, dt);
  moveToward(p, tx, clamp(ty, PITCH.top + 20, PITCH.bottom - 20), SPEED.ai * 0.85, dt);
}

function aiGoalkeeper(p, state, dt) {
  const { ball } = state;
  const gx = ownGoalX(p.team);
  const midY = (PITCH.top + PITCH.bottom) / 2;
  // Stand on the line between the ball and the middle of our goal.
  const t = clamp((ball.x - gx) / (enemyGoalX(p.team) - gx), 0, 1);
  const guardY = midY + (ball.y - midY) * 0.55;
  const tx = gx + (p.team === 'azure' ? 16 : -16);
  const ty = clamp(guardY, midY - GOAL.halfHeight + 6, midY + GOAL.halfHeight - 6);
  // A shot flying at our goal: dive across to cut it off.
  const ballComing =
    ball.carrier === null &&
    Math.abs(ball.vx) > 320 &&
    ((p.team === 'azure' && ball.vx < 0) || (p.team === 'crimson' && ball.vx > 0));
  applyStamina(p, false, dt);
  if (ballComing && Math.abs(ball.x - gx) < 420) {
    moveToward(p, tx, ball.y, SPEED.gk * 1.35, dt);
  } else {
    moveToward(p, tx, ty, SPEED.gk * 0.8, dt);
  }
}
