// render.js — composes one frame: the ground layer, the sea's moving foam, the bridge deck, the route chevrons,
// everything that stands (y-sorted so nearer things overlap farther ones), the particles, then the night lighting
// (a darkness layer with headlights, lanterns, lamps and the lighthouse beam punched out of it), the dusk tint,
// the haze and finally the HUD, the big map and the journal.
import { TRUCK, CRATER } from './constants.js';
import { propsInRect, coastX } from './world.js';
import { drawTree, drawRock, drawBush, drawLandmarkPart, landmarkDrawables, drawBridgeDeck } from './render-props.js';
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

function lightSources(state, light, time) {
  const out = [];
  const { truck, player } = state;
  if (truck.lightsOn) {
    const fx = truck.x + Math.cos(truck.heading) * (TRUCK.length / 2);
    const fy = truck.y + Math.sin(truck.heading) * (TRUCK.length / 2);
    out.push({ type: 'cone', x: fx, y: fy, angle: truck.heading, range: TRUCK.headlightRange, half: TRUCK.headlightHalfAngle, strength: 1, warm: [255, 228, 150], glow: 0.16 });
    out.push({ type: 'circle', x: truck.x, y: truck.y, r: 70, strength: 0.9, warm: [255, 220, 150], glow: 0.08 });
  }
  if (player.mode === 'foot' && light.isNight) out.push({ type: 'circle', x: player.x, y: player.y - 16, r: 130, strength: 0.95, warm: [255, 214, 140], glow: 0.1 });
  if (light.isNight) {
    out.push({ type: 'circle', x: 560, y: 2520 - 164, r: 110, strength: 1, warm: [255, 240, 190], glow: 0.22 });
    const beam = time * 0.7;
    out.push({ type: 'cone', x: 560, y: 2520 - 164, angle: beam, range: 620, half: 0.09, strength: 0.85, warm: [255, 240, 190], glow: 0.14 });
    out.push({ type: 'cone', x: 560, y: 2520 - 164, angle: beam + Math.PI, range: 620, half: 0.09, strength: 0.85, warm: [255, 240, 190], glow: 0.14 });
    out.push({ type: 'circle', x: 1660 + 18, y: 1690 - 30, r: 90, strength: 0.8, warm: [150, 190, 255], glow: 0.16 });
    out.push({ type: 'circle', x: 1230, y: 820 - 61, r: 70, strength: 0.8, warm: [255, 214, 120], glow: 0.16 });
    out.push({ type: 'circle', x: 1318, y: 2450, r: 80, strength: 0.8, warm: [255, 214, 120], glow: 0.16 });
    out.push({ type: 'circle', x: 1511, y: 2566, r: 80, strength: 0.8, warm: [255, 214, 120], glow: 0.16 });
    out.push({ type: 'circle', x: 2120, y: 640 - 23, r: 70, strength: 0.7, warm: [180, 200, 255], glow: 0.14 });
    out.push({ type: 'circle', x: 2140, y: 1440 - 145, r: 70, strength: 0.7, warm: [255, 200, 120], glow: 0.14 });
  }
  if (state.quests.signalLit) out.push({ type: 'circle', x: 1532, y: 2068 - 59, r: 90, strength: 0.9, warm: [120, 255, 150], glow: 0.22 });
  out.push({ type: 'circle', x: CRATER.x, y: CRATER.y, r: 190, strength: 0.8, warm: [255, 140, 60], glow: light.isNight ? 0.34 : 0.2 });
  return out;
}

function drawLighting(ctx, state, view, light, time, cam) {
  const sources = lightSources(state, light, time);
  const z = cam.zoom;
  const toScreen = (x, y) => [ (x - cam.x) * z + view.w / 2, (y - cam.y) * z + view.h / 2 ];
  if (light.darkness >= 0.02) {
    if (!state.lightLayer) {
      state.lightLayer = document.createElement('canvas');
      state.lightLayer.width = view.w;
      state.lightLayer.height = view.h;
    }
    const layer = state.lightLayer;
    if (layer.width !== view.w || layer.height !== view.h) {
      layer.width = view.w;
      layer.height = view.h;
    }
    const l = layer.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, view.w, view.h);
    l.fillStyle = `rgba(8,12,34,${light.darkness})`;
    l.fillRect(0, 0, view.w, view.h);
    l.globalCompositeOperation = 'destination-out';
    for (const src of sources) {
      const [sx, sy] = toScreen(src.x, src.y);
      if (src.type === 'circle') {
        const r = src.r * z;
        if (sx < -r || sy < -r || sx > view.w + r || sy > view.h + r) continue;
        const g = l.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, `rgba(0,0,0,${src.strength})`);
        g.addColorStop(0.55, `rgba(0,0,0,${src.strength * 0.7})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = g;
        l.beginPath();
        l.arc(sx, sy, r, 0, Math.PI * 2);
        l.fill();
      } else {
        const range = src.range * z;
        const g = l.createRadialGradient(sx, sy, 0, sx, sy, range);
        g.addColorStop(0, `rgba(0,0,0,${src.strength})`);
        g.addColorStop(0.5, `rgba(0,0,0,${src.strength * 0.8})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        l.fillStyle = g;
        l.beginPath();
        l.moveTo(sx, sy);
        l.arc(sx, sy, range, src.angle - src.half, src.angle + src.half);
        l.closePath();
        l.fill();
      }
    }
    ctx.drawImage(layer, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const src of sources) {
    if (!src.glow) continue;
    const [sx, sy] = toScreen(src.x, src.y);
    ctx.globalAlpha = 1;
    if (src.type === 'circle') {
      const r = src.r * z;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, `rgba(${src.warm[0]},${src.warm[1]},${src.warm[2]},${src.glow})`);
      g.addColorStop(1, `rgba(${src.warm[0]},${src.warm[1]},${src.warm[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const range = src.range * z;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, range);
      g.addColorStop(0, `rgba(${src.warm[0]},${src.warm[1]},${src.warm[2]},${src.glow})`);
      g.addColorStop(1, `rgba(${src.warm[0]},${src.warm[1]},${src.warm[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, range, src.angle - src.half, src.angle + src.half);
      ctx.closePath();
      ctx.fill();
    }
  }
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
  ctx.translate(view.w / 2 - cam.x * z, view.h / 2 - cam.y * z);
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
  hud.drawBanner(ctx, state, view, centerX);
  if (state.mapOpen) hud.drawBigMap(ctx, state, view);
  if (state.journalOpen) hud.drawJournal(ctx, state, view, light);
}
