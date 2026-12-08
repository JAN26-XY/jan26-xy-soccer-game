# Comet Cup

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jan26-xy/jan26-xy-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jan26-xy/jan26-xy-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Comet Cup** is an original 5-a-side soccer game. Azure Comets vs Crimson
Foxes, two-minute matches on a striped pitch under the stands: pass, press,
shoot, and mind your stamina — sprint too much and your legs go.

## How to play

- **WASD / Arrows** — move (you control the Azure player nearest the ball)
- **SHIFT** — sprint (drains stamina; low stamina slows you down)
- **Z / J** — pass to the best teammate in your aim direction
- **X / K** — shoot; hold to charge power, release to strike (the ball rises)
- **Click** — shoot at that spot
- **ENTER** — kick off · **R** — rematch after full time

Goals bring a banner, confetti and a crowd on its feet. The keeper tracks
the ball and dives at shots; the two nearest Crimson players press the
carrier, and a tussle can win the ball back. First to lead when the whistle
blows wins.

`?shot=play|goal|pass|fulltime` jumps to a screenshot scene
(`?seed=` re-seeds the crowd).

## Run locally

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files (`game/`) — it also runs offline by opening
`game/index.html` in a desktop browser. No network requests, no external assets.
