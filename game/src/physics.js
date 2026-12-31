// Stone physics: sliding, curl, sweeping and elastic collisions.
import { FRICTION, HACK, HOUSE, SHEET, STOP_SPEED, STONE_RADIUS, SWEPT_FRICTION } from './config.js';

export function makeStone(owner, angle, speed, curl) {
  return {
    x: HACK.x, y: HACK.y,
    vx: Math.sin(angle) * speed,
    vy: -Math.cos(angle) * speed,
    curl, owner, moving: true, dead: false, trail: [],
  };
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}

// Advance every moving stone one frame. `sweeping` is true while the
// thrower's team brushes in front of the delivered stone: friction drops,
// the curl straightens, and a brush trail is laid on the ice.
export function stepStones(stones, delivered, sweeping) {
  let anyMoving = false;
  for (const s of stones) {
    if (!s.moving) continue;
    anyMoving = true;
    const brushed = sweeping && s === delivered;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 0.01) {
      // Curl bites harder as the stone slows; sweeping holds the line.
      const bend = s.curl * (1.6 - speed * 0.12) * (brushed ? 0.35 : 1);
      s.vx += bend * (-s.vy / speed) * 0.9;
      s.vy += bend * (s.vx / speed) * 0.1;
    }
    s.x += s.vx;
    s.y += s.vy;
    const keep = brushed ? SWEPT_FRICTION : FRICTION;
    s.vx *= keep;
    s.vy *= keep;
    if (brushed && speed > 0.4) {
      s.trail.push({ x: s.x + (s.vx / speed) * 26, y: s.y + (s.vy / speed) * 26, a: 0.55 });
      if (s.trail.length > 90) s.trail.shift();
    }
    if (Math.hypot(s.vx, s.vy) < STOP_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; }
    if (s.x < STONE_RADIUS || s.x > SHEET.width - STONE_RADIUS || s.y < 40) {
      s.moving = false;
      s.dead = true; // hogged or through the house: out of play
    }
  }
  collide(stones);
  for (const s of stones) for (const t of s.trail) t.a *= 0.985;
  return anyMoving || stones.some((s) => s.moving);
}

// Equal-mass elastic collisions: take-outs transfer momentum cleanly,
// guards nudge, and a stone can be promoted into the house.
function collide(stones) {
  const min = 2 * STONE_RADIUS;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.dead || b.dead) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d === 0 || d >= min) continue;
      dx /= d; dy /= d;
      const overlap = (min - d) / 2;
      a.x -= dx * overlap; a.y -= dy * overlap;
      b.x += dx * overlap; b.y += dy * overlap;
      const impulse = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
      if (impulse > 0) {
        a.vx -= impulse * dx; a.vy -= impulse * dy;
        b.vx += impulse * dx; b.vy += impulse * dy;
        a.moving = b.moving = true;
      }
    }
  }
}

// Points for the end so far: the team owning the closest stone scores one
// per stone inside the house that beats the opponent's best.
export function endScore(stones) {
  const live = stones.filter((s) => !s.dead).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!live.length || distanceToButton(live[0]) > HOUSE.outerRing) return { you: 0, cpu: 0 };
  const owner = live[0].owner;
  let points = 0;
  for (const s of live) {
    if (s.owner !== owner || distanceToButton(s) > HOUSE.outerRing) break;
    points++;
  }
  return owner === 'you' ? { you: points, cpu: 0 } : { you: 0, cpu: points };
}
