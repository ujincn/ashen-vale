// render.js — composes one frame: the ground layer, the sea's moving foam, the bridge deck, the route chevrons,
// everything that stands (y-sorted so nearer things overlap farther ones), the particles, then the night lighting
// (a darkness layer with headlights, lanterns, lamps and the lighthouse beam punched out of it), the dusk tint,
// the haze and finally the HUD, the big map and the journal.
import { TRUCK, CRATER, LANDMARK_SCALE } from './constants.js';
import { propsInRect, coastX } from './world.js';
import { drawTree, drawSapling, drawRock, drawBush, drawLandmarkPart, landmarkDrawables, drawBridgeDeck } from './render-props.js';
import { drawPlayer, drawTruck, drawNpc } from './render-actors.js';
import { drawParticles } from './particles.js';
import { currentObjective } from './quests.js';
import * as hud from './render-hud.js';

function drawSeaAnimation(ctx, state, viewRect, time) {
  const world = state.world;
  if (viewRect.x0 > 700) return;
  const y0 = Math.max(0, viewRect.y0 - 20);
  const y1 = Math.min(world.height, viewRect.y1 + 20);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = `rgba(222,240,236,${0.55 - pass * 0.17})`;
    ctx.beginPath();
    let started = false;
    for (let y = y0; y <= y1; y += 10) {
      const x = coastX(world, y) + 8 - pass * 26 + Math.sin(time * 1.4 + y / 36 + pass * 2) * 7;
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function dispatch(ctx, item, state, light, time) {
  switch (item.kind) {
    case 'tree':
      drawTree(ctx, item, time);
      break;
    case 'sapling':
      drawSapling(ctx, item, time);
      break;
    case 'rock':
      drawRock(ctx, item);
      break;
    case 'bush':
      drawBush(ctx, item);
      break;
    case 'npc':
      drawNpc(ctx, item, light, time, item.active);
      break;
    case 'player':
      drawPlayer(ctx, item, light);
      break;
    case 'truck':
      drawTruck(ctx, item, light);
      break;
    default:
      drawLandmarkPart(ctx, item, state, light, time);
  }
}

function gather(state, viewRect) {
  const items = propsInRect(state.world, viewRect.x0 - 40, viewRect.y0 - 40, viewRect.x1 + 40, viewRect.y1 + 40);
  const parts = landmarkDrawables(state.world, viewRect);
  const objective = currentObjective(state.quests);
  for (const npc of state.npcs) {
    if (npc.x < viewRect.x0 - 40 || npc.x > viewRect.x1 + 40 || npc.y < viewRect.y0 - 40 || npc.y > viewRect.y1 + 40) continue;
    npc.active = !!objective && objective.interact === npc.interact;
    parts.push(npc);
  }
  if (state.player.mode === 'truck') {
    state.truck.kind = 'truck';
    parts.push(state.truck);
  } else {
    state.player.kind = 'player';
    parts.push(state.player);
    state.truck.kind = 'truck';
    if (state.truck.x > viewRect.x0 - 80 && state.truck.x < viewRect.x1 + 80 && state.truck.y > viewRect.y0 - 80 && state.truck.y < viewRect.y1 + 80) parts.push(state.truck);
  }
  const all = items.concat(parts);
  all.sort((a, b) => a.y - b.y);
  return all;
}

// ---- lighting -----------------------------------------------------------------------------------------------------

// The lamps that burn all night: each landmark's window or lamp, at its drawn (scaled) height.
const NIGHT_LAMPS = [
  ['lighthouse', 560, 2520, 0, -164, 110, 1, [255, 240, 190], 0.22],
  ['chapel', 1660, 1690, 18, -30, 90, 0.8, [150, 190, 255], 0.16],
  ['windmill', 1230, 820, 0, -61, 70, 0.8, [255, 214, 120], 0.16],
  ['office', 1308, 2474, 15, -23, 80, 0.8, [255, 214, 120], 0.16],
  ['garage', 1493, 2592, 21, -23, 80, 0.8, [255, 214, 120], 0.16],
  ['observatory', 2120, 640, 0, -23, 70, 0.7, [180, 200, 255], 0.14],
  ['colossus', 2140, 1440, 0, -150, 50, 0.6, [255, 200, 120], 0.12],
];

function lightSources(state, light, time) {
  const out = [];
  const { truck, player } = state;
  if (truck.lightsOn) {
    out.push({ ...headlight, x: truck.x + Math.cos(truck.heading) * (TRUCK.length / 2), y: truck.y + Math.sin(truck.heading) * (TRUCK.length / 2), angle: truck.heading });
    out.push({ type: 'circle', x: truck.x, y: truck.y, r: 70, strength: 0.9, warm: [255, 220, 150], glow: 0.08 });
  }
  if (player.mode === 'foot' && light.isNight) out.push({ type: 'circle', x: player.x, y: player.y - 16, r: 130, strength: 0.95, warm: [255, 214, 140], glow: 0.1 });
  if (light.isNight) {
    const [id, lx, ly] = NIGHT_LAMPS[0];
    const lampY = ly - 164 * LANDMARK_SCALE[id];
    out.push({ type: 'circle', x: lx, y: lampY, r: 110, strength: 1, warm: [255, 240, 190], glow: 0.22 });
    // The lighthouse's beam turns whether anyone watches or not.
    for (const turn of [0, Math.PI]) out.push({ ...headlight, x: lx, y: lampY, angle: time * 0.7 + turn, range: 760, half: 0.065, strength: 0.85, warm: [255, 240, 190], glow: 0.26 });
    for (const [id, x, y, dx, dy, r, strength, warm, glow] of NIGHT_LAMPS.slice(1)) {
      const k = LANDMARK_SCALE[id];
      out.push({ type: 'circle', x: x + dx * k, y: y + dy * k, r, strength, warm, glow });
    }
    for (const s of state.world.waystones) {
      if (state.waystones.has(s.id)) out.push({ type: 'circle', x: s.x, y: s.y - 20, r: 64, strength: 0.7, warm: [120, 240, 220], glow: 0.2 });
    }
  }
  if (state.quests.signalLit) out.push({ type: 'circle', x: 1532, y: 2068 - 59 * LANDMARK_SCALE.signal, r: 90, strength: 0.9, warm: [120, 255, 150], glow: 0.22 });
  out.push({ type: 'circle', x: CRATER.x, y: CRATER.y, r: 190, strength: 0.8, warm: [255, 140, 60], glow: light.isNight ? 0.34 : 0.2 });
  return out;
}

const headlight = { type: 'cone', range: TRUCK.headlightRange, half: TRUCK.headlightHalfAngle, strength: 1, warm: [255, 228, 150], glow: 0.16 };

function lightPath(c, sx, sy, src, range) {
  c.beginPath();
  if (src.type === 'circle') c.arc(sx, sy, range, 0, Math.PI * 2);
  else {
    c.moveTo(sx, sy);
    c.arc(sx, sy, range, src.angle - src.half, src.angle + src.half);
    c.closePath();
  }
}

/** Paint every light source once with `paint(ctx, source, x, y, range)`, skipping the ones off screen. */
function eachLight(view, cam, sources, paint) {
  const z = cam.zoom;
  for (const src of sources) {
    const sx = (src.x - cam.x) * z + view.w / 2;
    const sy = (src.y - cam.y) * z + view.h / 2;
    const range = (src.range ?? src.r) * z;
    if (sx < -range || sy < -range || sx > view.w + range || sy > view.h + range) continue;
    paint(src, sx, sy, range);
  }
}

function drawLighting(ctx, state, view, light, time, cam) {
  const sources = lightSources(state, light, time);
  if (light.darkness >= 0.02) {
    if (!state.lightLayer) state.lightLayer = document.createElement('canvas');
    const layer = state.lightLayer;
    if (layer.width !== view.w || layer.height !== view.h) {
      layer.width = view.w;
      layer.height = view.h;
    }
    const l = layer.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, view.w, view.h);
    l.fillStyle = `rgba(8,12,34,${light.darkness.toFixed(3)})`;
    l.fillRect(0, 0, view.w, view.h);
    l.globalCompositeOperation = 'destination-out';
    eachLight(view, cam, sources, (src, sx, sy, range) => {
      const g = l.createRadialGradient(sx, sy, 0, sx, sy, range);
      g.addColorStop(0, `rgba(0,0,0,${src.strength})`);
      g.addColorStop(0.55, `rgba(0,0,0,${(src.strength * 0.75).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = g;
      lightPath(l, sx, sy, src, range);
      l.fill();
    });
    ctx.drawImage(layer, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  eachLight(view, cam, sources, (src, sx, sy, range) => {
    if (!src.glow) return;
    const [r, g, b] = src.warm;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, range);
    grad.addColorStop(0, `rgba(${r},${g},${b},${src.glow})`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    lightPath(ctx, sx, sy, src, range);
    ctx.fill();
  });
  ctx.restore();
}

// ---- the frame ----------------------------------------------------------------------------------------------------

export function renderFrame(ctx, state, view, light, time) {
  const cam = state.camera;
  const z = cam.zoom;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1d4a56';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  // A hit shakes the world for a moment; only the world, never the HUD.
  const shake = state.shake > 0.3 ? state.shake : 0;
  ctx.translate(view.w / 2 - cam.x * z + Math.sin(time * 91) * shake, view.h / 2 - cam.y * z + Math.cos(time * 67) * shake);
  ctx.scale(z, z);
  const viewRect = { x0: cam.x - view.w / 2 / z, y0: cam.y - view.h / 2 / z, x1: cam.x + view.w / 2 / z, y1: cam.y + view.h / 2 / z };
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(state.terrain, 0, 0, state.terrain.width, state.terrain.height, 0, 0, state.world.width, state.world.height);
  drawSeaAnimation(ctx, state, viewRect, time);
  const b = state.world.bridge;
  if (b.x > viewRect.x0 - 200 && b.x < viewRect.x1 + 200 && b.y > viewRect.y0 - 200 && b.y < viewRect.y1 + 200) drawBridgeDeck(ctx, state.world);
  hud.drawRouteChevrons(ctx, state);
  const items = gather(state, viewRect);
  for (const item of items) dispatch(ctx, item, state, light, time);
  drawParticles(ctx, state.particles, light);
  ctx.restore();
  // Distance haze: the far (upper) ground pales a little, the near ground settles.
  const clear = 1 - light.darkness / 0.8;
  const haze = ctx.createLinearGradient(0, 0, 0, view.h);
  haze.addColorStop(0, `rgba(236,228,206,${(0.13 * clear).toFixed(3)})`);
  haze.addColorStop(0.5, 'rgba(236,228,206,0)');
  haze.addColorStop(1, `rgba(20,16,12,${(0.12 * clear).toFixed(3)})`);
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, view.w, view.h);
  drawLighting(ctx, state, view, light, time, cam);
  if (light.tint.a > 0.01) {
    ctx.fillStyle = `rgba(${light.tint.r | 0},${light.tint.g | 0},${light.tint.b | 0},${light.tint.a.toFixed(3)})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  hud.drawVignette(ctx, view, light);
  if (!state.journalOpen) hud.drawQuestTracker(ctx, state, view);
  hud.drawMinimap(ctx, state, view);
  hud.drawClockPanel(ctx, state, view, light);
  const centerX = hud.hudCenterX(state, view);
  hud.drawPrompt(ctx, state, view, centerX);
  if (!state.mapOpen) hud.drawControlsHint(ctx, view);
  hud.drawObjectiveArrow(ctx, state, view);
  hud.drawCompass(ctx, state, view);
  hud.drawToast(ctx, state, view);
  hud.drawBanner(ctx, state, view, centerX);
  hud.drawDialogue(ctx, state, view, centerX);
  if (state.mapOpen) hud.drawBigMap(ctx, state, view);
  if (state.journalOpen) hud.drawJournal(ctx, state, view, light);
}
