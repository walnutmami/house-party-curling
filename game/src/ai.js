// The CPU skip: draws to the button, guards a counter, or takes out the
// player's best stone when it is sitting shot.
import { FRICTION, HACK, HOUSE } from './config.js';
import { distanceToButton } from './physics.js';

export function planCpuShot(stones, random = Math.random) {
  const yours = stones.filter((s) => s.owner === 'you' && !s.dead)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const theirs = stones.filter((s) => s.owner === 'cpu' && !s.dead)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  let tx = HOUSE.x + (random() * 46 - 23);
  let ty = HOUSE.y + (random() * 46 - 23);
  let takeout = false;
  if (yours.length && distanceToButton(yours[0]) < 95 && random() < 0.65) {
    tx = yours[0].x; ty = yours[0].y; takeout = true;
  } else if (theirs.length && distanceToButton(theirs[0]) < 60 && random() < 0.5) {
    // Guard the shot stone: stop short of the house, on the centre line.
    tx = HOUSE.x + (random() * 30 - 15);
    ty = HOUSE.y + HOUSE.outerRing + 55;
  }
  const angle = Math.atan2(tx - HACK.x, HACK.y - ty) + (random() * 0.012 - 0.006);
  const distance = Math.hypot(tx - HACK.x, HACK.y - ty);
  // Friction decays geometrically, so launch speed ~ distance * (1 - keep).
  let speed = distance * (1 - FRICTION) * 1.02;
  if (takeout) speed *= 1.22; // hit weight: drive through the stone
  return {
    angle,
    speed: Math.min(speed, 11.4),
    curl: (random() * 2 - 1) * 0.012,
    sweep: random() < 0.55,
  };
}
