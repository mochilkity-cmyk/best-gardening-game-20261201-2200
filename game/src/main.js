// Golden Hour Garden — the shell: loop, screens, wiring, shot staging.
// The world owns the rules; this file owns the frame. A staged screenshot
// (?shot=title|play|harvest|festival) freezes the staged world and draws it,
// so the frame a screenshot takes is the frame the rules staged.
import { STEP, VIEW } from './config.js';
import { bindInput, clickToAction, createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, playEvents, setMuted } from './audio.js';
import {
  actPlot, buySeed, createWorld, endDay, moveCursor, selectSeed, sellBasket,
  startGame, stepWorld,
} from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 20261202) || 20261202;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const input = createInput();
let world;
let screen;
let paused = false;

if (shotName) {
  const staged = stageShot(shotName);
  world = staged.world;
  screen = staged.screen;
} else {
  world = createWorld(seed);
  screen = 'title';
}

// Held arrows walk the gardener: one bed per press, then a steady repeat.
const held = new Set();
const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
let moveTimer = 0;
window.addEventListener('keydown', (event) => {
  if (MOVE_KEYS[event.code]) {
    // A tap moves one bed at once, so a quick press is never lost between
    // frames; holding the key keeps walking on the repeat timer.
    if (!event.repeat && !held.has(event.code) && screen === 'play' && !paused) {
      moveCursor(world, MOVE_KEYS[event.code][0], MOVE_KEYS[event.code][1]);
      moveTimer = 0.16;
    }
    held.add(event.code);
  }
});
window.addEventListener('keyup', (event) => {
  held.delete(event.code);
});

function moveHeld(dt) {
  if (held.size === 0 || screen !== 'play' || paused) {
    moveTimer = 0;
    return;
  }
  moveTimer -= dt;
  if (moveTimer > 0) return;
  let dx = 0;
  let dy = 0;
  for (const code of held) {
    dx += MOVE_KEYS[code][0];
    dy += MOVE_KEYS[code][1];
  }
  if (dx !== 0 || dy !== 0) {
    moveCursor(world, Math.sign(dx), Math.sign(dy));
    moveTimer = 0.16;
  }
}

/** Drain one frame's worth of discrete input into world actions. */
function drainInput() {
  if (input.select) {
    selectSeed(world, input.select);
    input.select = null;
  }
  if (input.mouse.clicked) {
    const action = clickToAction(input, input.mouse.x, input.mouse.y);
    input.mouse.clicked = false;
    if (action.moveTo) {
      moveCursor(world, action.moveTo.col - world.cursor.col, action.moveTo.row - world.cursor.row);
      if (action.act && screen === 'play') actPlot(world);
    } else if (action.select) {
      selectSeed(world, action.select);
    } else if (action.sell && screen === 'play') {
      sellBasket(world);
    } else if (action.endDay && screen === 'play') {
      endDay(world);
    }
  }
  if (input.buy && screen === 'play') buySeed(world, world.selected);
  if (input.act && screen === 'play') actPlot(world);
  if (input.sell && screen === 'play') sellBasket(world);
  if (input.pause && screen === 'play') paused = !paused;
  if (input.mute) setMuted(!isMuted());
  if (input.restart) {
    world = createWorld(seed);
    screen = 'title';
    paused = false;
    startGame(world);
    screen = 'play';
  }
  if (input.confirm) {
    if (screen === 'title') {
      startGame(world);
      screen = 'play';
      input.confirm = false; // the same Enter must not also end day 1
    } else if (screen === 'summary') {
      world.phase = 'play';
      screen = 'play';
      input.confirm = false;
    }
  }
  if ((input.endDay || input.confirm) && screen === 'play' && !paused) {
    endDay(world);
  }
  if (world.phase === 'summary') screen = 'summary';
  if (world.phase === 'won') screen = 'won';
  if (world.phase === 'over') screen = 'over';
  input.act = false;
  input.endDay = false;
  input.sell = false;
  input.buy = false;
  input.pause = false;
  input.mute = false;
  input.restart = false;
  input.confirm = false;
}

bindInput(canvas, input, () => {});

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (!paused) {
        moveHeld(STEP);
        drainInput();
        stepWorld(world, STEP);
        if (world.events !== 0) {
          playEvents(world.events);
          world.events = 0;
        }
      }
    }
  }
  render(ctx, world, screen);
  if (paused && screen === 'play') {
    ctx.fillStyle = 'rgba(20, 30, 18, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fffaf0';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — press P to keep gardening', VIEW.width / 2, VIEW.height / 2);
  }
  if (!window.__gardenReady) {
    window.__gardenReady = true;
    window.__garden = { world, get screen() { return screen; }, seed };
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
