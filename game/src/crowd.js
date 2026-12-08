// The crowd in the stands and the confetti that falls on a goal.
// One file, one job: the people watching, and how they react.

import { PITCH, VIEW_W, clamp } from './config.js';

const CROWD_COLORS = ['#ffd166', '#ef476f', '#06d6a0', '#f4f1de', '#8ecae6', '#ffb703', '#e07a5f', '#a7c957'];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCrowd(seed = 7) {
  const rand = mulberry32(seed);
  const dots = [];
  for (const strip of ['top', 'bottom']) {
    const y0 = strip === 'top' ? 72 : 668;
    for (let i = 0; i < 150; i++) {
      dots.push({
        x: 30 + rand() * (VIEW_W - 60),
        y: y0 + rand() * 26,
        r: 3.5 + rand() * 3,
        color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
        jump: rand() * Math.PI * 2,
        speed: 6 + rand() * 5,
      });
    }
  }
  return { dots, confetti: [], excitement: 0 };
}

export function exciteCrowd(crowd, amount = 1) {
  crowd.excitement = clamp(crowd.excitement + amount, 0, 1);
  const rand = Math.random;
  for (let i = 0; i < 130; i++) {
    crowd.confetti.push({
      x: PITCH.left + rand() * (PITCH.right - PITCH.left),
      y: 110 + rand() * 60,
      vx: (rand() - 0.5) * 90,
      vy: 60 + rand() * 120,
      w: 5 + rand() * 5,
      h: 3 + rand() * 4,
      color: CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)],
      rot: rand() * Math.PI,
      vr: (rand() - 0.5) * 8,
      life: 2.2 + rand() * 1.2,
    });
  }
}

export function updateCrowd(crowd, dt) {
  crowd.excitement = Math.max(0, crowd.excitement - dt * 0.25);
  for (const d of crowd.dots) d.jump += dt * d.speed;
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 40 * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.life > 0 && c.y < 720);
}

export function drawCrowd(ctx, crowd) {
  // Stands: dark banks above and below the pitch.
  ctx.fillStyle = '#14202e';
  ctx.fillRect(0, 66, VIEW_W, 40);
  ctx.fillRect(0, 662, VIEW_W, 58);
  ctx.fillStyle = '#0e1824';
  ctx.fillRect(0, 66, VIEW_W, 4);
  ctx.fillRect(0, 662, VIEW_W, 4);
  const e = crowd.excitement;
  for (const d of crowd.dots) {
    const jump = e > 0.05 ? Math.abs(Math.sin(d.jump)) * 14 * e : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y - jump, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
