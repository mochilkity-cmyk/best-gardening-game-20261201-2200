// Golden Hour Garden — the staged scenes behind ?shot=title|play|harvest|festival.
// Each scene plays the real rules forward from a fresh world, steered by a
// small autopilot, so a screenshot is what a short game really looks like
// and the same seed always stages the same frame. The pilot is deliberately
// plain: fill every bed, water everything, sell the basket, repeat.
import { CROP_ORDER, CROPS, GARDEN } from './config.js';
import {
  buySeed, createWorld, endDay, harvestAt, isMature, moveCursor, plantAt,
  sellBasket, shooAt, startGame, waterAt,
} from './world.js';

/** Value per watered day, net of the seed: what the pilot plants first. */
function valuePerDay(id) {
  const crop = CROPS[id];
  return (crop.sell - crop.seedCost) / crop.days;
}
const BEST_FIRST = [...CROP_ORDER].sort((a, b) => valuePerDay(b) - valuePerDay(a));

function cursorTo(world, col, row) {
  moveCursor(world, col - world.cursor.col, row - world.cursor.row);
}

function shooAll(world) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const plot = world.plots[row * GARDEN.cols + col];
      if (plot.aphids) shooAt(world, col, row);
    }
  }
}

function harvestAll(world) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const plot = world.plots[row * GARDEN.cols + col];
      if (isMature(plot)) harvestAt(world, col, row);
    }
  }
}

/** Harvest every ripe bed except one crop, left standing for the camera. */
function harvestAllExcept(world, keepId) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const plot = world.plots[row * GARDEN.cols + col];
      if (isMature(plot) && plot.crop !== keepId) harvestAt(world, col, row);
    }
  }
}

function waterAll(world) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      waterAt(world, col, row);
    }
  }
}

/** Fill every empty bed with the best crop the purse allows right now. */
function plantAll(world) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const plot = world.plots[row * GARDEN.cols + col];
      if (plot.crop !== null || plot.wilted) continue;
      for (const id of BEST_FIRST) {
        if (world.seeds[id] <= 0 && world.coins < CROPS[id].seedCost) continue;
        if (world.seeds[id] <= 0) buySeed(world, id);
        plantAt(world, col, row, id);
        break;
      }
    }
  }
}

/** One full day of good gardening: tend, plant, water, sleep. */
function playDay(world, { sell = true } = {}) {
  shooAll(world);
  harvestAll(world);
  if (sell) sellBasket(world);
  plantAll(world);
  waterAll(world);
  endDay(world);
  if (world.phase === 'summary') world.phase = 'play';
}

/** Plant one named crop in every bed of a row, for the mixed-bed shots. */
function plantRow(world, row, id) {
  for (let col = 0; col < GARDEN.cols; col += 1) {
    if (world.seeds[id] <= 0) buySeed(world, id);
    plantAt(world, col, row, id);
  }
}

/** Play a whole season with the autopilot, for any seed. Returns the end state. */
export function playSeason(seed) {
  const world = createWorld(seed);
  startGame(world);
  for (let d = 0; d < 10 && world.phase === 'play'; d += 1) playDay(world);
  return { world, screen: world.phase === 'won' ? 'won' : world.phase };
}

/** A scene is a frozen moment: no stale toast, no splash mid-air. */
function finish(world, screen) {
  world.toast = '';
  world.toastTime = 0;
  world.splash = 0;
  return { world, screen };
}

/**
 * Stage a named scene and return the screen to draw. Seeds are fixed, so
 * the same scene always stages the same frame.
 */
export function stageShot(name) {
  if (name === 'play') {
    const world = createWorld(7);
    startGame(world);
    // A mixed garden on day 4: radish ripe, carrot close, tomato growing,
    // pumpkin still young — every stage on screen at once.
    plantRow(world, 0, 'radish');
    plantRow(world, 1, 'carrot');
    for (let col = 0; col < 2; col += 1) {
      if (world.seeds.tomato <= 0) buySeed(world, 'tomato');
      plantAt(world, col, 2, 'tomato');
    }
    for (let col = 2; col < 4; col += 1) {
      if (world.seeds.pumpkin <= 0) buySeed(world, 'pumpkin');
      plantAt(world, col, 2, 'pumpkin');
    }
    waterAll(world);
    endDay(world);
    world.phase = 'play';
    waterAll(world);
    endDay(world);
    world.phase = 'play';
    waterAll(world);
    endDay(world);
    world.phase = 'play';
    cursorTo(world, 2, 2);
    return finish(world, 'play');
  }
  if (name === 'harvest') {
    const world = createWorld(11);
    startGame(world);
    for (let d = 0; d < 6; d += 1) playDay(world, { sell: d < 4 });
    // Day 7: ripe pumpkins standing, basket full, nothing sold yet today.
    harvestAllExcept(world, 'pumpkin');
    cursorTo(world, 1, 1); // the gardener stands by a ripe pumpkin, can in hand
    return finish(world, 'play');
  }
  if (name === 'festival') {
    const { world, screen } = playSeason(13);
    return finish(world, screen);
  }
  // Title: a young garden drifts behind the title card.
  const world = createWorld(3);
  startGame(world);
  plantRow(world, 0, 'radish');
  plantRow(world, 1, 'sunflower');
  plantRow(world, 2, 'carrot');
  waterAll(world);
  endDay(world);
  world.day = 1; // the title card opens the season; the staged day was only the backdrop
  world.phase = 'title';
  cursorTo(world, 1, 1);
  return finish(world, 'title');
}
