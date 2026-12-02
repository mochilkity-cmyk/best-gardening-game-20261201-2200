// Golden Hour Garden — every number the game plays by, in one place.
// Tuning lives here so a price, a schedule or a score is one edit, not a hunt.
export const VIEW = { width: 1280, height: 720 };

export const TOPBAR_H = 64;
export const GARDEN = { x: 36, y: 84, cols: 4, rows: 3, plotW: 208, plotH: 150, gap: 16 };
export const SIDEBAR = { x: 940, y: 84, w: 304, h: 496 };
export const BOTTOMBAR = { x: 36, y: 582, w: 880, h: 104 };

export const SEASON_DAYS = 10;
export const GOAL_COINS = 300;
export const START_COINS = 30;
export const START_SEEDS = { radish: 3, carrot: 2, sunflower: 1, tomato: 1, pumpkin: 1 };
export const RAIN_CHANCE = 0.25;
export const APHID_CHANCE = 0.3;

/**
 * One crop: what it costs, how many watered days it needs, what it sells
 * for, and the colours its stages are drawn in. The schedules are the
 * game's real choice: radish pays fast and small, pumpkin pays late and big.
 */
export const CROPS = {
  radish: {
    name: 'Radish', seedCost: 2, sell: 6, days: 1,
    leaf: '#3fae5a', fruit: '#e14b5a', stem: '#2f8f46',
    blurb: 'Ready tomorrow.',
  },
  carrot: {
    name: 'Carrot', seedCost: 4, sell: 13, days: 2,
    leaf: '#57b368', fruit: '#ef8b2c', stem: '#2f8f46',
    blurb: 'Two days, steady pay.',
  },
  sunflower: {
    name: 'Sunflower', seedCost: 5, sell: 15, days: 2,
    leaf: '#4da34f', fruit: '#f7c948', stem: '#3d8b40',
    blurb: 'Blooms bring bees.',
  },
  tomato: {
    name: 'Tomato', seedCost: 7, sell: 24, days: 3,
    leaf: '#3e9e4d', fruit: '#d9382b', stem: '#2c7a38',
    blurb: 'Three days, worth it.',
  },
  pumpkin: {
    name: 'Pumpkin', seedCost: 12, sell: 40, days: 4,
    leaf: '#4c9a45', fruit: '#e8821e', stem: '#3c7d36',
    blurb: 'Four days, big prize.',
  },
};
export const CROP_ORDER = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin'];

/** Fixed step the world advances in; the loop accumulates real time into these. */
export const STEP = 1 / 60;

/** What the world reports, as a bitmask, so the shell can ring a sound per event. */
export const EVENT = {
  NONE: 0,
  PLANT: 1,
  WATER: 2,
  HARVEST: 4,
  SELL: 8,
  DAY: 16,
  WIN: 32,
  LOSE: 64,
  PEST: 128,
  BEE: 256,
  DENIED: 512,
};

export const COLORS = {
  skyTop: '#bfe6f5',
  skyBottom: '#fdf3cf',
  grass: '#7cbf5e',
  grassDark: '#68ab4e',
  soil: '#7a5230',
  soilDark: '#5f3d22',
  soilWet: '#4e3018',
  soilWetDark: '#3c2412',
  plotEdge: '#4a2f1a',
  fence: '#a9804f',
  hud: '#fffaf0',
  hudPanel: '#fffdf6',
  hudInk: '#2e2418',
  hudDim: '#7a6a55',
  accent: '#e8821e',
  accentDark: '#b85f0e',
  good: '#2e7d32',
  bad: '#c62828',
  gold: '#f7c948',
  gardenerShirt: '#3f7fd0',
  gardenerSkin: '#f2c89b',
  gardenerHat: '#f7c948',
  can: '#4a90d9',
  canDark: '#2f6cb0',
  water: '#7cc4f0',
  bee: '#f7c948',
  aphid: '#2b2b2b',
};
