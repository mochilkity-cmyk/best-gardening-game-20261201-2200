// Golden Hour Garden — keyboard and mouse, normalised to one input.
// Keys are edge-triggered actions; held arrows repeat through the shell's
// own timer, so a held key walks the gardener bed by bed.
import { END_DAY_RECT, SELL_RECT, plotRect, seedRowRect } from './render.js';
import { CROP_ORDER, GARDEN, SIDEBAR } from './config.js';

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    act: false, endDay: false, sell: false, buy: false, pause: false,
    mute: false, restart: false, confirm: false,
    select: null, // a crop id the player picked this frame, or null
    mouse: { x: -1, y: -1, clicked: false },
  };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Translate a click into the action its target means. */
export function clickToAction(input, x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      if (inside(plotRect(col, row), x, y)) return { moveTo: { col, row }, act: true };
    }
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(seedRowRect(i), x, y)) return { select: CROP_ORDER[i] };
  }
  if (inside(SELL_RECT, x, y)) return { sell: true };
  if (inside(END_DAY_RECT, x, y)) return { endDay: true };
  if (x >= SIDEBAR.x && x <= SIDEBAR.x + SIDEBAR.w) return { none: true };
  return { none: true };
}

const KEY_ACTIONS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'act',
  Enter: 'confirm',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
  KeyB: 'buy',
  // S sells the basket; down on WASD is the Down arrow alone.
  KeyS: 'sell',
};

/**
 * Wire the canvas's listeners. `onKey` receives the fresh input each time a
 * key goes down; the shell drains the flags once a frame.
 */
export function bindInput(canvas, input, onKey) {
  const scale = () => {
    const rect = canvas.getBoundingClientRect();
    return { x: canvas.width / rect.width, y: canvas.height / rect.height };
  };
  canvas.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= CROP_ORDER.length) input.select = CROP_ORDER[n - 1];
    }
    const action = KEY_ACTIONS[code];
    if (action) input[action] = true;
    if (code === 'Enter') input.confirm = true;
    if (code === 'Space') input.act = true;
    onKey(input);
  });
  canvas.addEventListener('click', (event) => {
    const s = scale();
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * s.x;
    const y = (event.clientY - rect.top) * s.y;
    input.mouse.x = x;
    input.mouse.y = y;
    input.mouse.clicked = true;
    onKey(input);
  });
  canvas.setAttribute('tabindex', '0');
  canvas.focus();
}
