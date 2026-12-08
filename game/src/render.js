// Everything the eye sees: the pitch, the goals, the players, the ball,
// the scoreboard, the clock, the banners and the title and full-time screens.
// One file, one job: drawing, never game logic.

import { BALL_R, GOAL, HUD_H, PITCH, PLAYER_R, TEAMS, VIEW_H, VIEW_W } from './config.js';
import { formatClock, PHASE } from './match.js';
import { drawCrowd } from './crowd.js';

const MID_X = (PITCH.left + PITCH.right) / 2;
const MID_Y = (PITCH.top + PITCH.bottom) / 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Grass with mowing stripes.
  ctx.fillStyle = '#2e8b46';
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  const stripeW = (PITCH.right - PITCH.left) / 8;
  ctx.fillStyle = '#2a8140';
  for (let i = 0; i < 8; i += 2) {
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(MID_X, PITCH.top);
  ctx.lineTo(MID_X, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(MID_X, MID_Y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(MID_X, MID_Y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? PITCH.left : PITCH.right;
    const dir = side === -1 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), MID_Y - 120, 150, 240);
    ctx.strokeRect(Math.min(x0, x0 + dir * 62), MID_Y - 68, 62, 136);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, MID_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cx = side === -1 ? PITCH.left : PITCH.right;
    for (const cy of [PITCH.top, PITCH.bottom]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const x0 = side === -1 ? PITCH.left : PITCH.right;
    const gx = x0 + (side === -1 ? -GOAL.depth : 0);
    // Net box.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, MID_Y - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, MID_Y - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = MID_Y - GOAL.halfHeight + (i * GOAL.halfHeight * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 - 3, MID_Y - GOAL.halfHeight - 3, 6, 6);
    ctx.fillRect(x0 - 3, MID_Y + GOAL.halfHeight - 3, 6, 6);
    ctx.fillRect(x0 - 3, MID_Y - GOAL.halfHeight - 3, 6, GOAL.halfHeight * 2 + 6);
  }
}

function drawPlayer(ctx, p, isControlled) {
  const { x, y } = p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    // Direction arrow above the controlled player.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - PLAYER_R - 16);
    ctx.lineTo(x - 7, y - PLAYER_R - 6);
    ctx.lineTo(x + 7, y - PLAYER_R - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Kit.
  ctx.fillStyle = p.kit;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(p.dir) * (PLAYER_R - 2), y + Math.sin(p.dir) * (PLAYER_R - 2));
  ctx.stroke();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), x, y + 0.5);
  // Shot charge bar while winding up.
  if (p.charging) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - w / 2, y - PLAYER_R - 30, w, 7);
    ctx.fillStyle = p.charge > 0.66 ? '#ff5a3c' : '#ffd166';
    ctx.fillRect(x - w / 2 + 1, y - PLAYER_R - 29, (w - 2) * p.charge, 5);
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 160;
  // Ground shadow stays on the pitch; the ball rises above it.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + BALL_R - 2, BALL_R * (1 - lift / 400), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = ball.x;
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx, by, BALL_R * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon patches that spin as the ball rolls.
  ctx.fillStyle = '#222222';
  const a = ball.spin;
  ctx.beginPath();
  ctx.arc(bx + Math.cos(a) * 3.4, by + Math.sin(a) * 3.4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + Math.cos(a + 2.1) * 3.4, by + Math.sin(a + 2.1) * 3.4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx + Math.cos(a + 4.2) * 3.4, by + Math.sin(a + 4.2) * 3.4, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const w = 460;
  const h = 48;
  const x = (VIEW_W - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10,16,26,0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Team names and score.
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.azure.kit;
  ctx.fillText('AZURE', x + 132, y + h / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.azure}  -  ${match.score.crimson}`, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.crimson.kit;
  ctx.fillText('CRIMSON', x + w - 132, y + h / 2 + 1);
  // Clock on the right of the board.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatClock(match.clock), x + w + 58, y + h / 2 + 1);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('2:00 MATCH', x + w + 58, y + h - 4);
}

function drawStamina(ctx, controlled) {
  if (!controlled) return;
  const w = 190;
  const h = 12;
  const x = 24;
  const y = VIEW_H - 34;
  ctx.fillStyle = 'rgba(10,16,26,0.8)';
  roundRect(ctx, x - 8, y - 18, w + 16, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  #${controlled.num} ${controlled.name}`, x, y - 11);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = controlled.stamina < 25 ? '#ff5a3c' : '#37d67a';
  ctx.fillRect(x, y, (w * controlled.stamina) / 100, h);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('SHIFT sprint · Z pass · X shoot (hold) · Click shoot', x, y + 22);
}

function drawBanner(ctx, text, sub, color = '#ffd166') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 30);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 42);
  }
  ctx.restore();
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,14,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('COMET CUP', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Azure Comets  vs  Crimson Foxes  ·  5-a-side  ·  2:00 match', VIEW_W / 2, 330);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('WASD / Arrows — move     SHIFT — sprint     Z — pass     X — shoot (hold to charge)', VIEW_W / 2, 400);
  ctx.fillText('Click — shoot at that spot     First to lead when the whistle blows wins', VIEW_W / 2, 434);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', VIEW_W / 2, 510);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(8,14,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const a = match.score.azure;
  const c = match.score.crimson;
  const result = a > c ? 'AZURE WIN!' : c > a ? 'CRIMSON WIN!' : 'DRAW!';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${a}  -  ${c}`, VIEW_W / 2, 300);
  ctx.fillStyle = result === 'DRAW!' ? '#ffffff' : '#37d67a';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(result, VIEW_W / 2, 380);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    `Shots ${match.stats.shots}   ·   Passes ${match.stats.passes}   ·   Goals ${match.stats.goals}`,
    VIEW_W / 2,
    448,
  );
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R for a rematch', VIEW_W / 2, 520);
}

export function drawGame(ctx, state) {
  const { match, teams, ball, crowd, controlled } = state;
  ctx.fillStyle = '#0c1420';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPitch(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, crowd);
  // Dribble lead line: a faint pass lane from the carrier.
  if (ball.carrier) {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(ball.carrier.x, ball.carrier.y);
    ctx.lineTo(ball.carrier.x + Math.cos(ball.carrier.dir) * 46, ball.carrier.y + Math.sin(ball.carrier.dir) * 46);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of [...teams.azure, ...teams.crimson]) {
    drawPlayer(ctx, p, p === controlled && match.phase === PHASE.PLAYING);
  }
  drawBall(ctx, ball);
  drawScoreboard(ctx, match);
  if (match.phase === PHASE.PLAYING || match.phase === PHASE.KICKOFF || match.phase === PHASE.GOAL) {
    drawStamina(ctx, controlled);
  }
  if (match.flashTimer > 0 && match.flash) {
    ctx.fillStyle = 'rgba(10,16,26,0.8)';
    const w = 420;
    ctx.fillRect((VIEW_W - w) / 2, HUD_H + 6, w, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.flash, VIEW_W / 2, HUD_H + 19);
  }
  if (match.bannerTimer > 0 && match.banner) {
    if (match.phase === PHASE.GOAL) {
      const sub = match.scorer ? `#${match.scorer.num} ${match.scorer.name} scores!` : '';
      drawBanner(ctx, match.banner, sub);
    } else if (match.phase === PHASE.KICKOFF) {
      drawBanner(ctx, match.banner, 'Azure Comets vs Crimson Foxes', '#ffffff');
    }
  }
  if (match.phase === PHASE.TITLE) drawTitle(ctx);
  if (match.phase === PHASE.FULLTIME) drawFullTime(ctx, match);
}
