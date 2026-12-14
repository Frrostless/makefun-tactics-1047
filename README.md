# makefun-tactics-1047

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Frrostless/makefun-tactics-1047/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Frrostless/makefun-tactics-1047/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# HIGHFALL
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Plays offline](https://img.shields.io/badge/plays-offline%20in%20Chrome-blue.svg)](#play)

**Every tile has a height. Height does two jobs: it is damage, and it is time.**

Striking downhill adds +2 damage and +8% crit per height step and banks
**tempo**; striking uphill loses damage and accuracy, and climbing costs
extra movement while descending is free. Tempo is spent two ways: **30 buys
a unit an extra action now, or it stays banked — and banked tempo is the
victory clock: reach 100 and you win outright**, even with enemies standing.
Holding summit ground (height 3–4) banks tempo every round; losing the
heights lets the clock bleed, and enemy downhill hits drain it. So the whole
game is one argument about who owns the high ground, and for how long.

## Content (all generated from tables in `game/src/data.js`)

- **36 classes** — 12 callings × 3 orders (Ridge / Vale / Summit), each with
  its own stat line, glyph and skill flavour
- **216 battlefields** — 18 biomes × 12 layouts, deterministic height maps
- **96 skills + items** — 48 tempo-costed skills (strike / heal / buff / blast)
  and 48 stat items
- **72 enemies** (24 species × 3 grades) and **18 named bosses**
- **60 relics**, **48 campaign events**, **24 campaign layers** (boss every 6th)

The first screen is a live battle already in round 3 — tempo and victory
clock gauges, campaign map, party/enemy rosters, skill and relic panels and
the battle log are always on screen. Hover any enemy for a full damage
forecast (damage, hit%, crit%, Δh, tempo banked, lethal marker).

## Play

Open `game/index.html` in desktop Chrome (static files, no network, no build
step), or serve the folder: `python3 -m http.server --directory game`.
Click a unit, blue tiles move, red-ringed enemies are in attack range.
Keys: `E` end turn, `X` extra action (30 tempo), `S` skill, `N` next unit.
Shot modes: `?shot=play|boss|campaign|victory`.

## Bot self-test

`node test/bot.mjs` — the greedy player AI (same code as the enemy AI) plays
60 battles across all 24 layers and three full campaigns. Latest run:
**38/60 battles won (63%)**, 31 of them by the victory clock, avg 5.8 rounds;
campaigns cleared 24/24, 5/24 and 24/24 layers.

## Layout

- `game/src/data.js` — generation tables behind every headline count
- `game/src/engine.js` — pure rules (height, tempo bank, victory clock, AI, bot)
- `game/src/render.js` — canvas board + persistent panels and gauges
- `game/src/main.js` — input, forecast, hot-start battle
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in (kit starter)
