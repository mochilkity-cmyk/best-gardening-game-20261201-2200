# Golden Hour Garden — a gardening game

[![best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/mochilkity-cmyk/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/mochilkity-cmyk/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

You are **Mira**, and spring has given you twelve beds, a watering can,
and ten days. Plant, water and harvest your way to **300 coins** before
the season ends — and the Harvest Festival is yours.

**Golden Hour Garden** is a complete gardening game that runs offline in a
desktop browser from static files. Every crop pays on its own schedule:
radishes are ready tomorrow, pumpkins take four days and pay for the wait,
and sunflowers bring bees that hurry the beds beside them.

## How to play

| Key | Action |
| --- | --- |
| Arrows / WASD | Walk the gardener between beds |
| Space / mouse click | Plant · water · harvest — the bed tells you what it needs |
| 1–5 | Pick a seed (radish, carrot, sunflower, tomato, pumpkin) |
| B | Buy one seed of the picked crop |
| S / Sell button | Sell the whole harvest basket at market |
| Enter | End the day (or start the season) |
| P | Pause · M — sound on/off · R — restart |

**The season:** ten days on the calendar at the top, each with its own
weather. Rain waters every bed for free; sunny days mean thirsty soil.
A bed left dry for two days wilts — clear it with Space and plant again.
Aphids sometimes arrive in the morning and nibble a crop until you shoo
them off. Watered beds grow overnight, and a mature sunflower's bee gives
its neighbours a free growth step.

**The choice:** radishes turn coins over fast, pumpkins pay most per bed,
and every coin spent on seed is a coin not banked toward the festival.
Reach 300 coins by the end of Day 10 and the garden throws a party.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network at runtime: every file the game loads lives
under `game/`. The screenshots in `screenshots/` are real renders of the
game's own code in a browser — each one staged by playing the real rules
forward from a fixed seed (see `shots.json` and `game/src/shots.js`).

## Files

- `game/index.html` — the page; `game/src/main.js` — loop, screens, wiring
- `game/src/world.js` — state, planting, watering, the day cycle, pests, bees
- `game/src/render.js` — everything drawn: beds, crops, gardener, calendar, HUD
- `game/src/config.js` — every tuned number in one place
- `game/src/rng.js` — seeded randoms, so one seed always plays one garden
- `game/src/input.js`, `audio.js` — keyboard/mouse, synth sound (WebAudio)
- `game/src/shots.js` — the autopilot that stages the screenshot scenes
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
