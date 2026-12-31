// Sheet geometry and tuning constants for House Party Curling.
// The sheet is drawn top-down: the house sits near the top, stones are
// delivered from the hack near the bottom, exactly as a skip sees it.
export const SHEET = { width: 620, height: 760 };
export const HOUSE = { x: 310, y: 170, outerRing: 122 };
export const HACK = { x: 310, y: 700 };
export const STONE_RADIUS = 17;
export const STONES_PER_END = 8;
export const TOTAL_ENDS = 4;
// Per-frame velocity retention. Sweeping raises it (less friction), which
// carries the stone farther and holds its line against the curl.
export const FRICTION = 0.988;
export const SWEPT_FRICTION = 0.9935;
export const STOP_SPEED = 0.06;
export const TEAMS = {
  you: { name: 'You', handle: '#e8b93c' },
  cpu: { name: 'CPU', handle: '#c53030' },
};
