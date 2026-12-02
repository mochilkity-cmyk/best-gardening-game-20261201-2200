// Golden Hour Garden — everything drawn, from one canvas context.
// Every position comes from the world or config, never the clock, except
// the bee's orbit and the splash, which read world.time — so a staged
// scene draws the same frame every time it is staged.
import {
  BOTTOMBAR, COLORS, CROP_ORDER, CROPS, GARDEN, SEASON_DAYS, SIDEBAR,
  TOPBAR_H, VIEW,
} from './config.js';
import { basketValue, growthStage, isMature, plotAt, totalValue } from './world.js';

/** Pixel rect of one garden bed. Shared by the drawing and the mouse. */
export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gap),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

/** Pixel rect of one seed row in the sidebar. */
export function seedRowRect(i) {
  return { x: SIDEBAR.x + 8, y: SIDEBAR.y + 132 + i * 50, w: SIDEBAR.w - 16, h: 48 };
}

export const SELL_RECT = { x: SIDEBAR.x + 8, y: SIDEBAR.y + 432, w: SIDEBAR.w - 16, h: 44 };
export const END_DAY_RECT = { x: BOTTOMBAR.x + BOTTOMBAR.w - 190, y: BOTTOMBAR.y + 28, w: 170, h: 48 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function weatherIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sunny') {
    ctx.strokeStyle = '#e8821e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (s * 0.62), Math.sin(a) * (s * 0.62));
      ctx.lineTo(Math.cos(a) * (s * 0.85), Math.sin(a) * (s * 0.85));
      ctx.stroke();
    }
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = kind === 'rain' ? '#8fa8bf' : '#cfd8dc';
    ctx.beginPath();
    ctx.arc(-s * 0.3, s * 0.1, s * 0.32, 0, Math.PI * 2);
    ctx.arc(s * 0.05, -s * 0.15, s * 0.38, 0, Math.PI * 2);
    ctx.arc(s * 0.38, s * 0.12, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'rain') {
      ctx.strokeStyle = '#4a90d9';
      ctx.lineWidth = 2;
      for (const dx of [-0.3, 0.05, 0.38]) {
        ctx.beginPath();
        ctx.moveTo(dx * s, s * 0.45);
        ctx.lineTo((dx - 0.12) * s, s * 0.75);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** One crop at one stage, drawn as simple shapes with its own silhouette. */
function drawCrop(ctx, id, stage, cx, baseY, size) {
  const crop = CROPS[id];
  const s = size;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.strokeStyle = crop.stem;
  ctx.fillStyle = crop.leaf;
  ctx.lineWidth = 3;
  if (stage === 0) {
    // Two seed leaves, just broken ground.
    ctx.beginPath();
    ctx.ellipse(-s * 0.12, -s * 0.06, s * 0.14, s * 0.06, -0.5, 0, Math.PI * 2);
    ctx.ellipse(s * 0.12, -s * 0.06, s * 0.14, s * 0.06, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (id === 'sunflower') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * (stage === 1 ? 0.5 : 0.95));
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 0.16, -s * 0.3, s * 0.2, s * 0.09, -0.6, 0, Math.PI * 2);
    ctx.ellipse(s * 0.16, -s * 0.45, s * 0.2, s * 0.09, 0.6, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 2) {
      ctx.fillStyle = '#8a9a5b';
      ctx.beginPath();
      ctx.arc(0, -s * 1.0, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * s * 0.3, -s * 1.0 + Math.sin(a) * s * 0.3, s * 0.13, s * 0.07, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, -s * 1.0, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (id === 'pumpkin') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.25, s * 0.55, -s * 0.1);
    ctx.stroke();
    for (const [lx, ly, lr] of [[-0.25, -0.12, 0.5], [0.1, -0.2, -0.4], [0.35, -0.05, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(lx * s, ly * s, s * 0.2, s * 0.1, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.arc(s * 0.55, -s * 0.14, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(s * 0.42, -s * 0.16, s * 0.42, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c25e0e';
      ctx.lineWidth = 2;
      for (const off of [-0.2, 0, 0.2]) {
        ctx.beginPath();
        ctx.ellipse(s * (0.42 + off), -s * 0.16, s * 0.08, s * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  if (id === 'tomato') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.7);
    ctx.stroke();
    for (const [lx, ly, lr] of [[-0.2, -0.3, 0.6], [0.2, -0.5, -0.6], [-0.12, -0.6, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(lx * s, ly * s, s * 0.2, s * 0.09, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = '#8a9a5b';
      for (const [fx, fy] of [[-0.18, -0.45], [0.16, -0.62]]) {
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, s * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (const [fx, fy] of [[-0.2, -0.42], [0.18, -0.6], [0.02, -0.28]]) {
        ctx.beginPath();
        ctx.arc(fx * s, fy * s, s * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  // Radish and carrot: leafy tops with the root showing at maturity.
  const leaves = stage === 1 ? 2 : 4;
  for (let i = 0; i < leaves; i += 1) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.45;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * s * 0.22, -s * 0.28 + Math.sin(a) * s * 0.22, s * 0.13, s * 0.06, a, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, -s * 0.05, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -s * 0.02, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.09, -s * 0.1, s * 0.08, s * 0.05, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBee(ctx, x, y, t) {
  const bx = x + Math.cos(t * 2.2) * 14;
  const by = y + Math.sin(t * 3.1) * 8 - 26;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = COLORS.bee;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.lineTo(-2, 4);
  ctx.moveTo(2, -4);
  ctx.lineTo(2, 4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-1, -6, 4, 2.5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlot(ctx, world, col, row) {
  const plot = plotAt(world, col, row);
  const r = plotRect(col, row);
  const selected = world.cursor.col === col && world.cursor.row === row;
  ctx.save();
  // Soil: wet beds are dark and glossy, dry beds pale and cracked.
  ctx.fillStyle = plot.moist ? COLORS.soilWet : COLORS.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = plot.moist ? COLORS.soilWetDark : COLORS.soilDark;
  for (let i = 0; i < 3; i += 1) {
    const fy = r.y + 34 + i * 42;
    ctx.fillRect(r.x + 14, fy, r.w - 28, 5);
  }
  if (plot.crop !== null && !plot.wilted) {
    const stage = growthStage(plot);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 34;
    if (isMature(plot)) {
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawCrop(ctx, plot.crop, stage, cx, baseY, 52);
    if (plot.crop === 'sunflower' && isMature(plot)) drawBee(ctx, cx, baseY, world.time + col);
    if (!plot.moist) {
      text(ctx, 'thirsty', r.x + r.w - 10, r.y + 22, 13, '#ffd9a0', 'right', true);
    }
  }
  if (plot.wilted) {
    ctx.strokeStyle = '#8d7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r.x + r.w / 2 - 14, r.y + r.h - 40);
    ctx.lineTo(r.x + r.w / 2 + 6, r.y + r.h - 78);
    ctx.moveTo(r.x + r.w / 2 + 12, r.y + r.h - 40);
    ctx.lineTo(r.x + r.w / 2 - 4, r.y + r.h - 70);
    ctx.stroke();
    text(ctx, 'wilted — press Space to clear', r.x + r.w / 2, r.y + r.h - 12, 13, '#e8dcc8', 'center', true);
  }
  if (plot.aphids) {
    ctx.fillStyle = COLORS.aphid;
    for (let i = 0; i < 5; i += 1) {
      const ax = r.x + 30 + i * 34 + Math.sin(world.time * 3 + i) * 3;
      const ay = r.y + 26 + (i % 2) * 10;
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'aphids! press Space to shoo', r.x + r.w / 2, r.y + r.h - 12, 13, '#ffd2d2', 'center', true);
  }
  if (selected && world.phase === 'play') {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 4;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
  ctx.restore();
}

/** Mira, the gardener, standing at the cursor bed with her watering can. */
function drawGardener(ctx, world) {
  const r = plotRect(world.cursor.col, world.cursor.row);
  const x = r.x + 26;
  const y = r.y + r.h - 6;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs, apron, shirt.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-11, -26, 8, 26);
  ctx.fillRect(3, -26, 8, 26);
  ctx.fillStyle = COLORS.gardenerShirt;
  roundRect(ctx, -15, -58, 30, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#f3e2c7';
  roundRect(ctx, -12, -52, 24, 30, 6);
  ctx.fill();
  // Arm + the watering can, held out over the bed.
  ctx.strokeStyle = COLORS.gardenerSkin;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -48);
  ctx.lineTo(30, -34);
  ctx.stroke();
  ctx.fillStyle = COLORS.can;
  roundRect(ctx, 26, -46, 30, 20, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.canDark;
  ctx.fillRect(52, -42, 14, 6);
  ctx.beginPath();
  ctx.moveTo(66, -40);
  ctx.lineTo(80, -30);
  ctx.lineTo(80, -24);
  ctx.lineTo(66, -32);
  ctx.closePath();
  ctx.fill();
  // Water drops while the can is tipped.
  if (world.splash > 0) {
    ctx.fillStyle = COLORS.water;
    for (let i = 0; i < 6; i += 1) {
      const dx = 78 + i * 5;
      const dy = -22 + i * 9 + Math.sin(world.time * 9 + i) * 2;
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Head + straw hat.
  ctx.fillStyle = COLORS.gardenerSkin;
  ctx.beginPath();
  ctx.arc(0, -68, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.gardenerHat;
  ctx.beginPath();
  ctx.ellipse(0, -76, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -78, 11, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, 0, VIEW.width, TOPBAR_H);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(0, TOPBAR_H - 3, VIEW.width, 3);
  text(ctx, 'Golden Hour Garden', 20, 40, 26, COLORS.hudInk, 'left', true);
  text(ctx, `Day ${Math.min(world.day, SEASON_DAYS)} / ${SEASON_DAYS}  ·  Spring`, 330, 40, 18, COLORS.hudDim);
  // The season's calendar: ten days, each with its weather, today in gold.
  const calX = 640;
  const todayIdx = Math.min(world.day, SEASON_DAYS) - 1;
  for (let d = 0; d < SEASON_DAYS; d += 1) {
    const x = calX + d * 40;
    const today = d === todayIdx;
    const past = d < todayIdx;
    ctx.fillStyle = today ? '#fff3d6' : '#ffffff';
    ctx.strokeStyle = today ? COLORS.accent : '#d8cbb6';
    ctx.lineWidth = today ? 3 : 1;
    roundRect(ctx, x, 12, 34, 40, 8);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = past ? 0.45 : 1;
    weatherIcon(ctx, world.weather[d], x + 17, 26, 11);
    text(ctx, `${d + 1}`, x + 17, 48, 11, COLORS.hudInk, 'center', true);
    ctx.globalAlpha = 1;
  }
  text(ctx, 'Season', calX - 8, 40, 14, COLORS.hudDim, 'right', true);
  // Coins and the goal, top right.
  text(ctx, `🪙 ${world.coins}c`, 1080, 30, 20, COLORS.hudInk, 'left', true);
  text(ctx, `goal ${world.goal}c`, 1080, 52, 14, COLORS.hudDim, 'left');
}

function drawSidebar(ctx, world) {
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#e0d4bd';
  ctx.lineWidth = 1;
  roundRect(ctx, SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 14);
  ctx.stroke();
  text(ctx, 'Seed pouch', SIDEBAR.x + 16, SIDEBAR.y + 28, 18, COLORS.hudInk, 'left', true);
  text(ctx, '1–5 select · B buys 1', SIDEBAR.x + SIDEBAR.w - 16, SIDEBAR.y + 28, 13, COLORS.hudDim, 'right');
  const today = world.weather[Math.min(world.day, SEASON_DAYS) - 1];
  text(ctx, `Today: ${today}${today === 'rain' ? ' — free watering!' : ''}`, SIDEBAR.x + 16, SIDEBAR.y + 54, 14, today === 'rain' ? '#2f6cb0' : COLORS.hudDim);
  text(ctx, `Goal: ${totalValue(world)}c / ${world.goal}c by Day ${SEASON_DAYS}`, SIDEBAR.x + 16, SIDEBAR.y + 76, 14, totalValue(world) >= world.goal ? COLORS.good : COLORS.hudInk, 'left', true);
  // Seed rows.
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const r = seedRowRect(i);
    const selected = world.selected === id;
    ctx.fillStyle = selected ? '#fff3d6' : '#ffffff';
    ctx.strokeStyle = selected ? COLORS.accent : '#e0d4bd';
    ctx.lineWidth = selected ? 2 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.stroke();
    drawCrop(ctx, id, 3, r.x + 26, r.y + 40, 26);
    text(ctx, crop.name, r.x + 52, r.y + 20, 16, COLORS.hudInk, 'left', true);
    text(ctx, crop.blurb, r.x + 52, r.y + 38, 11, COLORS.hudDim);
    text(ctx, `x${world.seeds[id]}`, r.x + r.w - 8, r.y + 20, 16, COLORS.hudInk, 'right', true);
    text(ctx, `${crop.seedCost}c · sells ${crop.sell}c`, r.x + r.w - 8, r.y + 38, 11, COLORS.hudDim, 'right');
  });
  // Harvest basket + sell.
  const basketY = SIDEBAR.y + 404;
  text(ctx, 'Harvest basket', SIDEBAR.x + 16, basketY - 14, 16, COLORS.hudInk, 'left', true);
  const held = CROP_ORDER.filter((id) => world.basket[id] > 0);
  text(
    ctx,
    held.length === 0 ? 'empty — harvest ripe beds' : held.map((id) => `${world.basket[id]}× ${CROPS[id].name}`).join(' · '),
    SIDEBAR.x + 16, basketY + 8, 13, COLORS.hudDim,
  );
  ctx.fillStyle = basketValue(world) > 0 ? COLORS.accent : '#c9bda6';
  roundRect(ctx, SELL_RECT.x, SELL_RECT.y, SELL_RECT.w, SELL_RECT.h, 10);
  ctx.fill();
  text(ctx, `Sell basket — ${basketValue(world)}c  (S)`, SELL_RECT.x + SELL_RECT.w / 2, SELL_RECT.y + 30, 17, '#ffffff', 'center', true);
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = COLORS.hud;
  roundRect(ctx, BOTTOMBAR.x, BOTTOMBAR.y, BOTTOMBAR.w, BOTTOMBAR.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#e0d4bd';
  ctx.lineWidth = 1;
  roundRect(ctx, BOTTOMBAR.x, BOTTOMBAR.y, BOTTOMBAR.w, BOTTOMBAR.h, 14);
  ctx.stroke();
  const crop = CROPS[world.selected];
  text(ctx, `Holding: ${crop.name} seeds (x${world.seeds[world.selected]}) — ${crop.days}-day crop, sells ${crop.sell}c`, BOTTOMBAR.x + 18, BOTTOMBAR.y + 30, 15, COLORS.hudInk);
  text(
    ctx,
    'Arrows / WASD move · Space plant / water / harvest · 1–5 seeds · B buy · S sell · Enter end day',
    BOTTOMBAR.x + 18, BOTTOMBAR.y + 58, 13, COLORS.hudDim,
  );
  text(ctx, 'P pause · M sound · R restart — watered beds grow overnight; dry beds wilt after two dry days.', BOTTOMBAR.x + 18, BOTTOMBAR.y + 84, 13, COLORS.hudDim);
  const over = world.phase === 'won' || world.phase === 'over';
  ctx.fillStyle = over ? '#c9bda6' : COLORS.good;
  roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 10);
  ctx.fill();
  text(ctx, over ? 'Season over' : `End Day ${world.day} ⏎`, END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 31, 17, '#ffffff', 'center', true);
}

function drawGarden(ctx, world) {
  // Sky, sun, grass and the fence behind the beds.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyBottom);
  sky.addColorStop(0.56, COLORS.grass);
  sky.addColorStop(1, COLORS.grassDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.arc(1180, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy] of [[180, 110], [520, 80], [860, 120]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy + 4, 18, 0, Math.PI * 2);
    ctx.arc(cx - 24, cy + 5, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.fence;
  ctx.fillRect(GARDEN.x - 12, GARDEN.y - 14, (GARDEN.plotW + GARDEN.gap) * GARDEN.cols - GARDEN.gap + 24, 8);
  for (let c = 0; c <= GARDEN.cols; c += 1) {
    const x = GARDEN.x - 12 + c * (GARDEN.plotW + GARDEN.gap);
    ctx.fillRect(x, GARDEN.y - 14, 8, 12);
  }
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) drawPlot(ctx, world, col, row);
  }
  drawGardener(ctx, world);
  if (world.toast) {
    ctx.fillStyle = 'rgba(46,36,24,0.88)';
    const w = ctx.measureText(world.toast).width + 28;
    roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 30, w, 26, 13);
    ctx.fill();
    text(ctx, world.toast, VIEW.width / 2, VIEW.height - 11, 15, '#fffaf0', 'center');
  }
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(20, 30, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function panel(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  return { x, y, w, h };
}

function drawTitle(ctx, world) {
  dim(ctx);
  const p = panel(ctx, 760, 430);
  text(ctx, '🌻 Golden Hour Garden 🌻', p.x + p.w / 2, p.y + 74, 40, COLORS.hudInk, 'center', true);
  text(ctx, 'Mira’s market garden — ten spring days to a harvest festival.', p.x + p.w / 2, p.y + 112, 18, COLORS.hudDim, 'center');
  text(ctx, `Plant, water and harvest across 12 beds. Sell the basket, buy more`, p.x + p.w / 2, p.y + 158, 17, COLORS.hudInk, 'center');
  text(ctx, `seed, and reach ${world.goal} coins by the end of Day ${SEASON_DAYS}.`, p.x + p.w / 2, p.y + 184, 17, COLORS.hudInk, 'center');
  text(ctx, 'Radishes pay tomorrow · pumpkins pay in four days · sunflowers bring bees', p.x + p.w / 2, p.y + 224, 15, COLORS.hudDim, 'center');
  text(ctx, 'Rain waters every bed for free · aphids nibble — shoo them off', p.x + p.w / 2, p.y + 248, 15, COLORS.hudDim, 'center');
  text(ctx, 'Arrows move · Space plant / water / harvest · 1–5 seeds · B buy · S sell', p.x + p.w / 2, p.y + 292, 15, COLORS.hudInk, 'center', true);
  text(ctx, 'Press Enter to start the season', p.x + p.w / 2, p.y + 348, 22, COLORS.accentDark, 'center', true);
  text(ctx, 'An original game — no network, no accounts, just a garden.', p.x + p.w / 2, p.y + 392, 13, COLORS.hudDim, 'center');
}

function drawSummary(ctx, world) {
  dim(ctx);
  const r = world.summary;
  const p = panel(ctx, 620, 380);
  text(ctx, `Day ${r.day} ends — the garden sleeps`, p.x + p.w / 2, p.y + 62, 28, COLORS.hudInk, 'center', true);
  const lines = [
    `${r.grew} bed${r.grew === 1 ? '' : 's'} grew a stage overnight`,
    r.eaten > 0 ? `Aphids nibbled ${r.eaten} crop${r.eaten === 1 ? '' : 's'} — shoo them with Space` : 'No aphids touched the beds',
    r.wilted > 0 ? `${r.wilted} bed${r.wilted === 1 ? '' : 's'} wilted from thirst — clear with Space` : 'Nothing wilted',
    r.rained ? 'Rain is coming — every bed wakes watered' : `Tomorrow: ${world.weather[world.day - 1]} — water what you plant`,
  ];
  lines.forEach((line, i) => text(ctx, line, p.x + p.w / 2, p.y + 122 + i * 34, 17, COLORS.hudInk, 'center'));
  text(ctx, `Coins ${world.coins}c · basket ${basketValue(world)}c · ${totalValue(world)}c / ${world.goal}c`, p.x + p.w / 2, p.y + 282, 17, COLORS.hudInk, 'center', true);
  text(ctx, `Press Enter — Day ${world.day} of ${SEASON_DAYS}`, p.x + p.w / 2, p.y + 332, 20, COLORS.accentDark, 'center', true);
}

function drawEnd(ctx, world, won) {
  dim(ctx);
  const p = panel(ctx, 700, 420);
  if (won) {
    text(ctx, '🎉 Harvest Festival! 🎉', p.x + p.w / 2, p.y + 76, 38, COLORS.hudInk, 'center', true);
    text(ctx, `Mira's garden raised ${totalValue(world)} coins — the festival is on!`, p.x + p.w / 2, p.y + 120, 18, COLORS.hudInk, 'center');
  } else {
    text(ctx, 'Season Over', p.x + p.w / 2, p.y + 76, 38, COLORS.hudInk, 'center', true);
    text(ctx, `The garden raised ${totalValue(world)} coins — ${world.goal - totalValue(world)} short of the festival.`, p.x + p.w / 2, p.y + 120, 18, COLORS.hudInk, 'center');
  }
  const s = world.stats;
  const lines = [
    `${s.planted} seeds planted · ${s.watered} beds watered · ${s.harvested} crops harvested`,
    `${s.shooed} aphid${s.shooed === 1 ? '' : 's'} shooed · ${s.earned} coins earned at market`,
    won ? 'The beds are full, the basket is heavy, spring was kind.' : 'Tip: pumpkins pay most per bed — plant them early, water daily.',
  ];
  lines.forEach((line, i) => text(ctx, line, p.x + p.w / 2, p.y + 176 + i * 34, 17, COLORS.hudInk, 'center'));
  text(ctx, 'Press R to plant a new season', p.x + p.w / 2, p.y + 330, 20, COLORS.accentDark, 'center', true);
  text(ctx, 'Golden Hour Garden — an original game', p.x + p.w / 2, p.y + 372, 13, COLORS.hudDim, 'center');
}

/** Draw the whole screen for the world's current phase. */
export function render(ctx, world, screen) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawGarden(ctx, world);
  drawTopBar(ctx, world);
  drawSidebar(ctx, world);
  drawBottomBar(ctx, world);
  if (screen === 'title' || world.phase === 'title') drawTitle(ctx, world);
  else if (screen === 'summary' || world.phase === 'summary') drawSummary(ctx, world);
  else if (screen === 'won' || world.phase === 'won') drawEnd(ctx, world, true);
  else if (screen === 'over' || world.phase === 'over') drawEnd(ctx, world, false);
}
