// House Party Curling: four ends against the CPU skip. The team without
// the hammer throws first each round, so the hammer keeps last-stone
// advantage; the team that loses an end takes the hammer for the next.
import { HACK, HOUSE, STONES_PER_END, TOTAL_ENDS } from './config.js';
import { endScore, makeStone, stepStones } from './physics.js';
import { planCpuShot } from './ai.js';
import { drawSheet } from './render.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const state = {
  stones: [], aim: { x: HOUSE.x, y: 120 }, aiming: true,
  turn: 'you', hammer: 'cpu', end: 1,
  thrown: { you: 0, cpu: 0 }, match: { you: 0, cpu: 0 },
  delivered: null, sweeping: false, cpuSweeps: false,
  throwing: false, over: false, betweenEnds: false,
};

function message(text) { $('msg').textContent = text; }

// The scoreboard always shows the end, who holds the hammer, the match
// score and the points currently counting in this end.
function updateBoard() {
  const counting = endScore(state.stones);
  $('endLabel').textContent = `End ${state.end} of ${TOTAL_ENDS}`;
  $('hammerLabel').textContent = state.hammer === 'you' ? '🔨 Hammer: You' : '🔨 Hammer: CPU';
  $('youScore').textContent = state.match.you;
  $('cpuScore').textContent = state.match.cpu;
  $('counting').textContent =
    counting.you ? `Counting: You +${counting.you}` :
    counting.cpu ? `Counting: CPU +${counting.cpu}` : 'Counting: —';
}

function firstThrower() { return state.hammer === 'you' ? 'cpu' : 'you'; }

function startEnd() {
  state.stones = [];
  state.thrown = { you: 0, cpu: 0 };
  state.delivered = null;
  state.betweenEnds = false;
  state.turn = firstThrower();
  updateBoard();
  beginTurn();
}

function newMatch() {
  state.match = { you: 0, cpu: 0 };
  state.end = 1;
  state.hammer = 'cpu'; // CPU holds hammer in the first end; you throw first
  state.over = false;
  $('newGame').textContent = 'New match';
  startEnd();
}

function beginTurn() {
  state.throwing = false;
  state.sweeping = false;
  updateBoard();
  draw();
  if (state.turn === 'you') {
    state.aiming = true;
    $('turnTitle').textContent = `Your throw (${state.thrown.you + 1} of ${STONES_PER_END})`;
    $('throwBtn').disabled = false;
    $('throwBtn').textContent = '🥌 Throw stone';
    message(state.thrown.you >= STONES_PER_END - 1
      ? 'Last stone of the end — make it count. Hold SPACE while it slides to sweep.'
      : 'Aim with the mouse or arrow keys, set power and curl, then throw. ' +
        'Hold SPACE (or the mouse button) while your stone slides to sweep it farther and straighter.');
    draw();
  } else {
    state.aiming = false;
    $('turnTitle').textContent = 'CPU is thinking…';
    $('throwBtn').disabled = true;
    message('Watch the red stone — it draws to the button, guards its counter, or takes yours out.');
    setTimeout(cpuThrow, 850);
  }
}

function launch(owner, angle, speed, curl) {
  const stone = makeStone(owner, angle, speed, curl);
  state.stones.push(stone);
  state.delivered = stone;
  state.thrown[owner]++;
  state.throwing = true;
  state.aiming = false;
  $('throwBtn').disabled = true;
  $('throwBtn').textContent = '🧹 Hold SPACE to sweep!';
  requestAnimationFrame(step);
}

function step() {
  const sweeping = state.delivered && state.delivered.owner === 'you'
    ? state.sweeping
    : state.cpuSweeps;
  const moving = stepStones(state.stones, state.delivered, sweeping);
  state.stones = state.stones.filter((s) => !s.dead);
  draw(sweeping);
  if (moving) requestAnimationFrame(step);
  else endThrow();
}

function endThrow() {
  state.throwing = false;
  state.sweeping = false;
  state.cpuSweeps = false;
  updateBoard();
  if (state.thrown.you >= STONES_PER_END && state.thrown.cpu >= STONES_PER_END) {
    return finishEnd();
  }
  state.turn = state.turn === 'you' ? 'cpu' : 'you';
  beginTurn();
}

function finishEnd() {
  const scored = endScore(state.stones);
  state.match.you += scored.you;
  state.match.cpu += scored.cpu;
  // Loser of the end takes the hammer; a blank end keeps it where it is.
  if (scored.you > 0) state.hammer = 'cpu';
  else if (scored.cpu > 0) state.hammer = 'you';
  updateBoard();
  draw();
  if (state.end >= TOTAL_ENDS) return finishMatch();
  state.betweenEnds = true;
  $('turnTitle').textContent = `End ${state.end} complete`;
  message(
    (scored.you ? `You take ${scored.you}. ` : scored.cpu ? `CPU takes ${scored.cpu}. ` : 'Blank end. ') +
    `Match score You ${state.match.you} – ${state.match.cpu} CPU. ` +
    `${state.hammer === 'you' ? 'You hold' : 'CPU holds'} the hammer in end ${state.end + 1}.`);
  $('throwBtn').disabled = false;
  $('throwBtn').textContent = `▶ Start end ${state.end + 1}`;
}

function finishMatch() {
  state.over = true;
  state.aiming = false;
  $('turnTitle').textContent = 'Final score';
  $('throwBtn').disabled = true;
  message(state.match.you > state.match.cpu
    ? `🏆 You win the match ${state.match.you}–${state.match.cpu}! The button is yours.`
    : state.match.cpu > state.match.you
      ? `CPU wins the match ${state.match.cpu}–${state.match.you}. The ice is cruel — run it back.`
      : `A drawn match, ${state.match.you}–${state.match.cpu}. Honours even.`);
  draw();
}

function cpuThrow() {
  if (state.over || state.turn !== 'cpu') return;
  const shot = planCpuShot(state.stones);
  state.cpuSweeps = shot.sweep;
  launch('cpu', shot.angle, shot.speed, shot.curl);
}

function playerThrow() {
  if (state.betweenEnds) {
    state.end++;
    startEnd();
    return;
  }
  if (state.throwing || state.over || state.turn !== 'you') return;
  const angle = Math.atan2(state.aim.x - HACK.x, HACK.y - state.aim.y);
  const speed = 4.2 + (Number($('power').value) / 100) * 7.4;
  launch('you', angle, speed, Number($('curl').value) / 100 * 0.028);
}

function draw(sweeping = state.sweeping) {
  drawSheet(ctx, { ...state, sweeping });
}

// ---- input: mouse aim, sliders, keyboard aim/throw/sweep ----
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  state.aim.x = (e.clientX - r.left) * canvas.width / r.width;
  state.aim.y = (e.clientY - r.top) * canvas.height / r.height;
  if (state.aiming) draw();
});
canvas.addEventListener('mousedown', () => { if (state.throwing) state.sweeping = true; });
window.addEventListener('mouseup', () => { state.sweeping = false; });
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const t = e.touches[0], r = canvas.getBoundingClientRect();
  state.aim.x = (t.clientX - r.left) * canvas.width / r.width;
  state.aim.y = (t.clientY - r.top) * canvas.height / r.height;
  if (state.aiming) draw();
}, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.throwing) state.sweeping = true;
    else if (!e.repeat) playerThrow();
  }
  if (!state.aiming) return;
  const nudge = e.shiftKey ? 14 : 5;
  if (e.key === 'ArrowLeft') state.aim.x -= nudge;
  if (e.key === 'ArrowRight') state.aim.x += nudge;
  if (e.key === 'ArrowUp') $('power').value = Math.min(100, Number($('power').value) + 2);
  if (e.key === 'ArrowDown') $('power').value = Math.max(20, Number($('power').value) - 2);
  if (e.key === 'a' || e.key === 'A') $('curl').value = Math.max(-100, Number($('curl').value) - 5);
  if (e.key === 'd' || e.key === 'D') $('curl').value = Math.min(100, Number($('curl').value) + 5);
  draw();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') state.sweeping = false;
});

$('throwBtn').addEventListener('click', playerThrow);
$('newGame').addEventListener('click', newMatch);

// ---- screenshot scenes (?shot=cover|play|end): real game states, set up
// deterministically so the maker can photograph the game itself. ----
function setupShot(kind) {
  newMatch();
  const place = (owner, x, y, trail = false) => {
    const s = makeStone(owner, 0, 0, 0);
    s.x = x; s.y = y; s.moving = false;
    if (trail) {
      for (let i = 0; i < 26; i++) {
        s.trail.push({ x: x + Math.sin(i / 4) * 9, y: y + 34 + i * 11, a: 0.5 - i * 0.012 });
      }
    }
    state.stones.push(s);
    state.thrown[owner]++;
    return s;
  };
  if (kind === 'play') {
    // Mid-delivery: the player's stone is sliding, sweepers at work,
    // brush trail polished into the ice behind it.
    state.end = 2;
    state.match = { you: 2, cpu: 2 };
    state.hammer = 'cpu';
    place('cpu', 300, 156);
    place('you', 344, 204);
    place('cpu', 268, 196);
    const sliding = place('you', 296, 470, true);
    sliding.vx = 0.4; sliding.vy = -3.2; sliding.moving = true;
    state.delivered = sliding;
    state.sweeping = true;
    state.throwing = true;
    state.aiming = false;
    state.turn = 'you';
    $('turnTitle').textContent = 'Sweep! Sweep!';
    message('Your draw is curling toward the button — hold SPACE to sweep it ' +
      'farther and hold its line past the guard.');
    $('throwBtn').disabled = true;
    $('throwBtn').textContent = '🧹 Sweeping…';
    updateBoard();
    draw(true);
  } else if (kind === 'cover') {
    state.end = 3;
    state.match = { you: 4, cpu: 3 };
    state.hammer = 'you';
    place('cpu', 292, 148);
    place('you', 338, 196);
    place('cpu', 356, 128);
    place('you', 272, 214, true); // guard with its brush trail still on the ice
    place('cpu', 310, 292);
    place('you', 318, 164);
    state.turn = 'you';
    state.aim = { x: 318, y: 164 };
    beginTurn();
    $('turnTitle').textContent = 'End 3 — your throw, hammer in hand';
    message('CPU sits shot. Take it out, or draw around the guard to the button. ' +
      'Hold SPACE while your stone slides to sweep.');
    updateBoard();
    draw();
  } else if (kind === 'end') {
    state.end = TOTAL_ENDS;
    state.match = { you: 6, cpu: 5 };
    state.hammer = 'cpu';
    place('you', 306, 166);
    place('cpu', 336, 190);
    place('you', 284, 196);
    place('cpu', 352, 142);
    place('you', 322, 138);
    place('cpu', 268, 158);
    state.thrown = { you: STONES_PER_END, cpu: STONES_PER_END };
    state.turn = 'you';
    state.aiming = false;
    $('turnTitle').textContent = 'Final end — counting stones';
    message('Yellow owns the closest two stones. You take the end and the match 8–5.');
    updateBoard();
    draw();
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else newMatch();
