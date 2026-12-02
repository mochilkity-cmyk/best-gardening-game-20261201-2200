// Golden Hour Garden — state, rules and the day cycle. No DOM, no clock:
// every random draw comes from the world's seeded stream, in a fixed order,
// so the same seed and the same actions always play the same garden.
import {
  APHID_CHANCE, CROP_ORDER, CROPS, EVENT, GARDEN, GOAL_COINS, RAIN_CHANCE,
  SEASON_DAYS, START_COINS, START_SEEDS,
} from './config.js';
import { createRng } from './rng.js';

export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

/** Roll the season's weather up front: one seeded draw per day, in order. */
function rollWeather(rng) {
  const days = [];
  for (let d = 0; d < SEASON_DAYS; d += 1) {
    if (rng.chance(RAIN_CHANCE)) days.push('rain');
    else days.push(rng.chance(0.5) ? 'sunny' : 'cloud');
  }
  return days;
}

export function createWorld(seed) {
  const rng = createRng(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, growth: 0, moist: false, dryDays: 0, aphids: false, wilted: false });
  }
  const seeds = {};
  const basket = {};
  for (const id of CROP_ORDER) {
    seeds[id] = START_SEEDS[id] ?? 0;
    basket[id] = 0;
  }
  return {
    seed,
    rng,
    time: 0,
    day: 1,
    weather: rollWeather(rng),
    coins: START_COINS,
    goal: GOAL_COINS,
    seeds,
    basket,
    plots,
    selected: 'radish',
    cursor: { col: 0, row: 0 },
    phase: 'title', // title | play | summary | won | over
    summary: null,
    splash: 0,
    events: EVENT.NONE,
    toast: '',
    toastTime: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, earned: 0, shooed: 0 },
  };
}

export function startGame(world) {
  world.phase = 'play';
  world.day = 1;
  world.events |= EVENT.DAY;
}

/** A fresh plot is never a lie: crop null, soil dry, no pests. */
export function plotAt(world, col, row) {
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return null;
  return world.plots[row * GARDEN.cols + col];
}

export function isMature(plot) {
  return plot.crop !== null && !plot.wilted && plot.growth >= CROPS[plot.crop].days;
}

/** Growth stage 0..3 for the drawing: seed, sprout, growing, mature. */
export function growthStage(plot) {
  if (plot.crop === null || plot.wilted) return 0;
  const crop = CROPS[plot.crop];
  return Math.min(3, Math.floor((plot.growth / crop.days) * 4));
}

export function basketValue(world) {
  let total = 0;
  for (const id of CROP_ORDER) total += world.basket[id] * CROPS[id].sell;
  return total;
}

export function totalValue(world) {
  return world.coins + basketValue(world);
}

function say(world, text) {
  world.toast = text;
  world.toastTime = 2.4;
}

export function selectSeed(world, id) {
  if (!CROPS[id]) return;
  world.selected = id;
}

/** Buy one seed of a crop with coins. Seeds are the game's real economy. */
export function buySeed(world, id) {
  const crop = CROPS[id];
  if (!crop) return EVENT.DENIED;
  if (world.coins < crop.seedCost) {
    say(world, `Need ${crop.seedCost}c for ${crop.name} seeds — sell a harvest first.`);
    return EVENT.DENIED;
  }
  world.coins -= crop.seedCost;
  world.seeds[id] += 1;
  world.events |= EVENT.SELL;
  return EVENT.SELL;
}

export function plantAt(world, col, row, id) {
  const plot = plotAt(world, col, row);
  if (!plot || plot.crop !== null || plot.wilted) return EVENT.DENIED;
  if (world.seeds[id] <= 0) {
    say(world, `Out of ${CROPS[id].name} seeds — press B to buy one (${CROPS[id].seedCost}c).`);
    return EVENT.DENIED;
  }
  world.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  plot.moist = false;
  plot.dryDays = 0;
  plot.aphids = false;
  world.stats.planted += 1;
  world.events |= EVENT.PLANT;
  return EVENT.PLANT;
}

export function waterAt(world, col, row) {
  const plot = plotAt(world, col, row);
  if (!plot || plot.crop === null || plot.wilted) return EVENT.DENIED;
  if (plot.moist) {
    say(world, 'That bed is already watered.');
    return EVENT.DENIED;
  }
  plot.moist = true;
  plot.dryDays = 0;
  world.splash = 0.6;
  world.stats.watered += 1;
  world.events |= EVENT.WATER;
  return EVENT.WATER;
}

export function harvestAt(world, col, row) {
  const plot = plotAt(world, col, row);
  if (!plot || !isMature(plot)) return EVENT.DENIED;
  world.basket[plot.crop] += 1;
  world.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.moist = false;
  plot.dryDays = 0;
  plot.aphids = false;
  world.events |= EVENT.HARVEST;
  return EVENT.HARVEST;
}

export function shooAt(world, col, row) {
  const plot = plotAt(world, col, row);
  if (!plot || !plot.aphids) return EVENT.DENIED;
  plot.aphids = false;
  world.stats.shooed += 1;
  world.events |= EVENT.PEST;
  return EVENT.PEST;
}

export function clearAt(world, col, row) {
  const plot = plotAt(world, col, row);
  if (!plot || !plot.wilted) return EVENT.DENIED;
  plot.crop = null;
  plot.growth = 0;
  plot.moist = false;
  plot.dryDays = 0;
  plot.aphids = false;
  plot.wilted = false;
  say(world, 'Cleared the wilted bed — ready to plant again.');
  world.events |= EVENT.PLANT;
  return EVENT.PLANT;
}

/** One key, one job: the plot under the gardener tells us what it needs. */
export function actPlot(world) {
  const { col, row } = world.cursor;
  const plot = plotAt(world, col, row);
  if (!plot) return EVENT.DENIED;
  if (plot.wilted) return clearAt(world, col, row);
  if (plot.aphids) return shooAt(world, col, row);
  if (plot.crop !== null && isMature(plot)) return harvestAt(world, col, row);
  if (plot.crop !== null) return waterAt(world, col, row);
  return plantAt(world, col, row, world.selected);
}

export function moveCursor(world, dcol, drow) {
  const next = {
    col: Math.max(0, Math.min(GARDEN.cols - 1, world.cursor.col + dcol)),
    row: Math.max(0, Math.min(GARDEN.rows - 1, world.cursor.row + drow)),
  };
  const moved = next.col !== world.cursor.col || next.row !== world.cursor.row;
  world.cursor = next;
  return moved;
}

/** Sell everything in the harvest basket at the market stall. */
export function sellBasket(world) {
  const value = basketValue(world);
  if (value <= 0) {
    say(world, 'Basket is empty — harvest something ripe first.');
    return EVENT.DENIED;
  }
  world.coins += value;
  world.stats.sold += value;
  world.stats.earned += value;
  for (const id of CROP_ORDER) world.basket[id] = 0;
  world.events |= EVENT.SELL;
  return EVENT.SELL;
}

/** A mature sunflower's bee hurries the beds beside it by one growth. */
function beeBonus(world, index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  const neighbours = [
    [col - 1, row],
    [col + 1, row],
    [col, row - 1],
    [col, row + 1],
  ];
  for (const [c, r] of neighbours) {
    const near = plotAt(world, c, r);
    if (near && near.crop === 'sunflower' && isMature(near)) return true;
  }
  return false;
}

/**
 * Close the day: watered beds grow, dry beds thirst, aphids nibble, bees
 * help, and tomorrow's weather arrives. Returns the overnight report the
 * summary screen shows. When day 10 closes, the season ends for good.
 */
export function endDay(world) {
  if (world.phase !== 'play') return null;
  const report = { grew: 0, wilted: 0, eaten: 0, pests: 0, rained: false, day: world.day };
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.crop === null || plot.wilted) continue;
    if (plot.aphids) {
      plot.growth = Math.max(0, plot.growth - 1);
      report.eaten += 1;
    }
    if (plot.moist) {
      const crop = CROPS[plot.crop];
      const boost = beeBonus(world, i) ? 1 : 0;
      const before = plot.growth;
      plot.growth = Math.min(crop.days, plot.growth + 1 + boost);
      if (plot.growth > before) report.grew += 1;
      plot.moist = false;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        report.wilted += 1;
      }
    }
  }
  world.day += 1;
  if (world.day > SEASON_DAYS) {
    world.phase = totalValue(world) >= world.goal ? 'won' : 'over';
    world.events |= world.phase === 'won' ? EVENT.WIN : EVENT.LOSE;
    world.summary = { ...report, final: true };
    return world.summary;
  }
  // Tomorrow's weather: rain waters every planted bed for free.
  const tomorrow = world.weather[world.day - 1];
  if (tomorrow === 'rain') {
    report.rained = true;
    for (const plot of world.plots) {
      if (plot.crop !== null && !plot.wilted) {
        plot.moist = true;
        plot.dryDays = 0;
      }
    }
  }
  // Aphids arrive on one planted bed, some mornings.
  if (world.rng.chance(APHID_CHANCE)) {
    const candidates = world.plots.filter((p) => p.crop !== null && !p.wilted && !p.aphids);
    if (candidates.length > 0) {
      const victim = candidates[world.rng.int(candidates.length)];
      victim.aphids = true;
      report.pests = 1;
      world.events |= EVENT.PEST;
    }
  }
  world.phase = 'summary';
  world.summary = report;
  world.events |= EVENT.DAY;
  return report;
}

/** Advance the clock: splash fades, toasts expire. Pure time, no rules. */
export function stepWorld(world, dt) {
  world.time += dt;
  if (world.splash > 0) world.splash = Math.max(0, world.splash - dt);
  if (world.toastTime > 0) {
    world.toastTime -= dt;
    if (world.toastTime <= 0) world.toast = '';
  }
}
