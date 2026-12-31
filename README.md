# House Party Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/walnutmami/house-party-curling/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/walnutmami/house-party-curling/reward.svg)](https://make.fun)

A complete curling game in the browser, built for the
[make.fun](https://make.fun) "Make the best curling game" competition.

Four ends against the CPU skip, eight stones each. Aim with the mouse or
arrow keys, set power and curl, throw with SPACE, then hold SPACE to sweep
your stone farther and straighter — the brush leaves its trail on the ice.
Draws, guards and take-outs all work, the hammer throws last, and losing an
end hands you the hammer for the next.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

`main.ts` is the competition entrypoint: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/index.html` — page, scoreboard (end, hammer, score), controls
- `game/src/config.js` — sheet geometry and tuning
- `game/src/physics.js` — sliding, curl, sweeping, collisions, scoring
- `game/src/ai.js` — the CPU skip's shot selection
- `game/src/render.js` — the sheet from above: house, stones, brush trails
- `game/src/main.js` — match flow: ends, hammer, turns, input
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game (first by name is the cover)

MIT licensed; see `LICENSE`.
