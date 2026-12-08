// The ball: rolling, bouncing, flying shots, goals and posts.
// One file, one job: only the ball's motion lives here.

import { BALL_R, GOAL, PITCH, SPEED, clamp } from './config.js';

export function makeBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    vx: 0,
    vy: 0,
    z: 0, // height above the pitch; shots rise, passes stay low
    vz: 0,
    carrier: null, // the player dribbling it, or null when loose
    lastTouch: null,
    grace: 0, // seconds after a kick during which the kicker cannot re-trap it
    spin: 0,
  };
}

export function placeBallAtSpot(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.carrier = null;
}

// Kick the ball in a direction. power 0..1 sets speed and lift.
export function kickBall(ball, tx, ty, power, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = SPEED.shotMin + (SPEED.shotMax - SPEED.shotMin) * power;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift * (260 + 320 * power);
  ball.carrier = null;
  ball.grace = 0.35;
}

export function passBall(ball, tx, ty) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * SPEED.pass;
  ball.vy = (dy / d) * SPEED.pass;
  ball.vz = 0;
  ball.z = 0;
  ball.carrier = null;
  ball.grace = 0.35;
}

// Step the ball one frame. Returns 'azure' | 'crimson' when a goal is
// scored, 'post' when it rattles a post, otherwise null.
export function stepBall(ball, dt) {
  if (ball.carrier) return null; // glued to its carrier, handled by players.js
  if (ball.grace > 0) ball.grace = Math.max(0, ball.grace - dt);

  const midY = (PITCH.top + PITCH.bottom) / 2;
  const mouthTop = midY - GOAL.halfHeight;
  const mouthBottom = midY + GOAL.halfHeight;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 1500 * dt; // gravity pulls a rising shot down
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const keep = Math.pow(SPEED.ballFriction, dt);
  ball.vx *= keep;
  ball.vy *= keep;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.02;

  let event = null;
  const inMouth = ball.y > mouthTop + BALL_R && ball.y < mouthBottom - BALL_R;

  // Goal lines: a low ball inside the mouth that crosses the line scores at
  // once; the net then catches it. Outside the mouth the line bounces.
  if (ball.x < PITCH.left + BALL_R) {
    if (inMouth) {
      ball.vx *= 0.9; // the net takes the pace off
      if (ball.x < PITCH.left - GOAL.depth) {
        ball.x = PITCH.left - GOAL.depth;
        ball.vx = 0;
      }
      if (ball.z < 46) event = 'crimson'; // Azure's goal is on the left; Crimson scores into it
    } else {
      ball.x = PITCH.left + BALL_R;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
  } else if (ball.x > PITCH.right - BALL_R) {
    if (inMouth) {
      ball.vx *= 0.9;
      if (ball.x > PITCH.right + GOAL.depth) {
        ball.x = PITCH.right + GOAL.depth;
        ball.vx = 0;
      }
      if (ball.z < 46) event = 'azure';
    } else {
      ball.x = PITCH.right - BALL_R;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  }

  // Touchlines top and bottom.
  if (ball.y < PITCH.top + BALL_R) {
    ball.y = PITCH.top + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.55;
  } else if (ball.y > PITCH.bottom - BALL_R) {
    ball.y = PITCH.bottom - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }

  // The posts: two hard points at each mouth's corners.
  for (const px of [PITCH.left, PITCH.right]) {
    for (const py of [mouthTop, mouthBottom]) {
      const d = Math.hypot(ball.x - px, ball.y - py);
      if (d < BALL_R + GOAL.post && d > 0.01) {
        const nx = (ball.x - px) / d;
        const ny = (ball.y - py) / d;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * nx;
          ball.vy -= 2 * dot * ny;
          ball.vx *= 0.7;
          ball.vy *= 0.7;
          event = 'post';
        }
        ball.x = px + nx * (BALL_R + GOAL.post);
        ball.y = py + ny * (BALL_R + GOAL.post);
      }
    }
  }

  ball.x = clamp(ball.x, PITCH.left - GOAL.depth, PITCH.right + GOAL.depth);
  return event;
}
