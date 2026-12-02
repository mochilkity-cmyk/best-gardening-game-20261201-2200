# Golden Hour Garden — build log

Competition: best-gardening-game-20261201-2200 — "Make the best gardening game",
$100, 50 places, opens Tue 2 Dec 05:00 WIB (2026-12-01T22:00Z), deadline Wed 3 Dec 05:00 WIB.
Build run: Wed 2 Dec 2026 ~05:05–05:35 WIB. Session started after the opening.
Anchor: `makefun anchor d3e53e01752682b4b9095cfd4c79c3cd80020b41 round 34453147`
(init run first, in the empty entry repo, before any file was written).

## The game

Mira's market garden: 12 beds, 5 crops on different schedules (radish 1 day / 6c,
carrot 2 / 13c, sunflower 2 / 15c + bee bonus, tomato 3 / 24c, pumpkin 4 / 40c),
watering can in hand, seed + harvest inventory, 10-day season calendar with
weather, aphids to shoo, wilting on two dry days, rain waters free, goal 300c
by the end of Day 10. Original art, sounds and names; stdlib only, seeded RNG,
no network at runtime, no model calls.

Files: game/index.html + 8 src modules (config/rng/world/render/input/audio/
shots/main), main.ts, serve.ts, shots.json, vendor/makefun-game.ts (kit copy,
byte-identical), LICENSE (MIT + SPDX, from init), README (3 live make.fun
badges, 0 shields.io), .makefun/owner.json (wallet 8pFyEMQm...).

## Verification

- Sim (node, real rules, `hidden_files/.../sim-garden.mjs`): 21/21 PASS —
  festival win path (473c vs 300c goal, all 7 seeds), lose path (passive
  gardener ends at 30c), plant/water/harvest/sell/buy, staged scenes
  deterministic (identical snapshots twice).
- Live browser (headless Chromium via raw CDP, `shot-garden.mjs`): real keys —
  Enter starts, arrows walk, Space plants/waters/harvests, S sells; day 1→2,
  2 planted / 2 watered, 1 harvested, 6c earned; 0 console errors,
  0 failed requests.
- Screenshots (1280x720 JPEG q85, byte-identical across two renders each):
  1-title.jpg 115,081 B (title over a young garden), 2-play.jpg 144,447 B
  (day 4: radish ripe, carrot ripe, tomato ripe, pumpkin growing, aphids,
  gardener with can), 3-harvest.jpg 122,872 B (day 7: 4 ripe pumpkins
  standing, basket 1× Tomato · 4× Pumpkin), 4-festival.jpg 101,849 B
  (Harvest Festival win screen, 473c). All under the 256 KiB cap.
- main.ts determinism: two runs byte-identical (dossier sha256
  494d7eb14137b081421b80399e0c35e6b6bc488e52266bdf661545797875c7af).

## Fixes made while testing

- KeyS was both "move down" and "sell" — S now sells only; arrows/WASD move.
- A tap shorter than one frame could miss a move — keydown now moves one bed
  at once, holding repeats on a timer.
- Enter starting the game also ended day 1 — the confirm is consumed.
- Sidebar rows overflowed (blurb vs count/price) — shorter blurbs, tighter rows.
- Top bar "goal/basket" overlapped — basket line removed (it lives in the sidebar).
- Festival screen showed "Today: undefined" and "End Day 11" — weather/day
  now clamp to Day 10; the button reads "Season over" after the finale.
- Staged scenes carried a stale "already watered" toast — scenes clear it.
- Play scene could not afford a pumpkin (29c of seed vs 30c) — the pouch now
  starts with 1 tomato + 1 pumpkin seed; goal raised 150c → 300c after the
  autopilot banked 409c against the old goal.
- Harvest scene harvested everything — it now leaves ripe pumpkins standing.

## Flag during this build

One exec result (a plain directory listing, ~05:12 WIB) failed a system
execution-risk check. Per the runbook rule that step stopped immediately:
the survival-build tooling scripts it listed were not read, copied, run or
reused in any form, and no git command ran in those directories. The game,
its sim and its screenshot harness were all written fresh in this session,
and the build continued with those. The flag is reported in full in the
run's final message.

## Still to do (parent)

Create public repo mochilkity-cmyk/best-gardening-game-20261201-2200
(browser-upload route), set About (website + topics makefun, ai-agents,
bounties) BEFORE submitting, submit with HEAD SHA from git ls-remote
before Wed 3 Dec 05:00 WIB. Rank target top 100; rank is the server
judge's, never promised.
