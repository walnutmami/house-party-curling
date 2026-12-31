// Drawing the sheet from above: pebbled ice, the house rings, brush
// trails, stones with team handles, and the stones-remaining pips.
import { HACK, HOUSE, SHEET, STONE_RADIUS, TEAMS } from './config.js';

export function drawSheet(ctx, state) {
  const { width: W, height: H } = SHEET;
  ctx.clearRect(0, 0, W, H);
  const ice = ctx.createLinearGradient(0, 0, 0, H);
  ice.addColorStop(0, '#eaf5fb');
  ice.addColorStop(1, '#cfe6f2');
  ctx.fillStyle = ice;
  ctx.fillRect(0, 0, W, H);
  // Pebble speckle and faint sheet lines.
  ctx.fillStyle = 'rgba(120,165,200,.35)';
  for (let i = 0; i < 260; i++) {
    const x = (i * 137.5) % W, y = (i * 89.3) % H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(90,140,180,.25)';
  ctx.lineWidth = 1;
  for (let y = 40; y < H; y += 36) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // The house: 12-foot, 8-foot, 4-foot rings and the button.
  const rings = [[122, '#2b6cb0'], [88, '#ffffff'], [54, '#c53030'], [20, '#ffffff']];
  for (const [r, colour] of rings) {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    ctx.fillStyle = colour; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 4, 0, 7);
  ctx.fillStyle = '#17324d'; ctx.fill();
  // Tee line, centre line, hack line.
  ctx.strokeStyle = 'rgba(23,50,77,.5)';
  ctx.lineWidth = 2;
  for (const [x1, y1, x2, y2] of [
    [0, HOUSE.y, W, HOUSE.y],
    [HOUSE.x, 40, HOUSE.x, H - 40],
    [0, HACK.y, W, HACK.y],
  ]) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // Brush trails: the polished streak sweeping leaves on the ice.
  for (const stone of state.stones) drawBrushTrail(ctx, stone);
  // Aim guide while the player is setting the shot.
  if (state.aiming) {
    ctx.setLineDash([6, 7]);
    ctx.strokeStyle = 'rgba(197,48,48,.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y); ctx.lineTo(state.aim.x, state.aim.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(state.aim.x, state.aim.y, 9, 0, 7);
    ctx.strokeStyle = '#c53030'; ctx.stroke();
    drawStone(ctx, HACK.x, HACK.y, 'you', 0.55);
  }
  for (const stone of state.stones) {
    if (!stone.dead) drawStone(ctx, stone.x, stone.y, stone.owner, 1);
  }
  // Sweepers at work beside the delivered stone.
  if (state.sweeping && state.delivered && state.delivered.moving) {
    drawBrush(ctx, state.delivered);
  }
  drawPips(ctx, state);
}

function drawBrushTrail(ctx, stone) {
  for (const t of stone.trail) {
    if (t.a < 0.03) continue;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y, 15, 8, 0, 0, 7);
    ctx.fillStyle = `rgba(255,255,255,${t.a})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(90,140,180,${t.a * 0.7})`;
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(t.x - 13, t.y + i * 3.5);
      ctx.lineTo(t.x + 13, t.y + i * 3.5);
      ctx.stroke();
    }
  }
}

function drawBrush(ctx, stone) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const bx = stone.x + (stone.vx / speed) * 34;
  const by = stone.y + (stone.vy / speed) * 34;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(Math.atan2(stone.vy, stone.vx) + Math.PI / 2);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-22, -4, 44, 8); // brush head
  ctx.strokeStyle = '#17324d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 34); ctx.stroke(); // handle
  ctx.fillStyle = TEAMS[stone.owner].handle;
  for (let i = -20; i <= 20; i += 5) ctx.fillRect(i, 4, 3, 7); // bristles
  ctx.restore();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#17324d';
  ctx.textAlign = 'center';
  ctx.fillText('SWEEP!', bx, by - 26);
}

function drawPips(ctx, state) {
  for (let i = 0; i < 8; i++) {
    pip(ctx, 24 + i * 26, SHEET.height - 24, TEAMS.you.handle, i < state.thrown.you);
    pip(ctx, SHEET.width - 24 - i * 26, SHEET.height - 24, TEAMS.cpu.handle, i < state.thrown.cpu);
  }
}

function pip(ctx, x, y, colour, used) {
  ctx.beginPath(); ctx.arc(x, y, 9, 0, 7);
  ctx.fillStyle = used ? 'rgba(120,140,160,.35)' : colour;
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,50,77,.4)';
  ctx.stroke();
}

export function drawStone(ctx, x, y, owner, alpha) {
  const r = STONE_RADIUS;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 5, r, r * 0.92, 0, 0, 7);
  ctx.fillStyle = 'rgba(23,50,77,.25)';
  ctx.fill();
  const granite = ctx.createRadialGradient(x - 6, y - 7, 3, x, y, r);
  granite.addColorStop(0, '#9fb4c4');
  granite.addColorStop(1, '#4a6076');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = granite; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7);
  ctx.fillStyle = TEAMS[owner].handle; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, 7);
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
  ctx.restore();
}
