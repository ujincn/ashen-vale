// roadside-lamps.js — the oil lamps that line the Vale's roads: iron posts with a glass head, cold all day and
// lit from dusk to dawn, so a night drive reads by pools of amber and the road never disappears. Placement is a
// pure function of the roads (deterministic, beside the tarmac, never on the bridge or in the water); the night
// light they throw is returned for the darkness layer in render.js. Lamps are never solid: nothing collides.
import { isBlocked, isSea, isRiver, isOnBridge, nearestRoadDistance } from './world.js';

export const LAMP_SPACING = 240;
export const LAMP_OFFSET = 19;
export const LAMP_GLOW_THRESHOLD = 0.2;

/** Walk each road every LAMP_SPACING units (the first 130 in), alternating sides; keep a lamp only where it can
 * stand. Distance carries across the road's segments. */
export function buildLampPosts(world) {
  const lamps = [];
  const farFromOthers = (x, y) => lamps.every((l) => Math.hypot(l.x - x, l.y - y) > 90);
  for (const road of world.roads) {
    let nextAt = 130;
    for (let i = 0; i < road.points.length - 1; i++) {
      const [ax, ay] = road.points[i];
      const [bx, by] = road.points[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const nx = -(by - ay) / len;
      const ny = (bx - ax) / len;
      for (let d = nextAt; d <= len; d += LAMP_SPACING) {
        const side = lamps.length % 2 === 0 ? 1 : -1;
        const x = ax + ((bx - ax) * d) / len + nx * side * LAMP_OFFSET;
        const y = ay + ((by - ay) * d) / len + ny * side * LAMP_OFFSET;
        if (
          farFromOthers(x, y) &&
          !isBlocked(world, x, y, 'foot') &&
          !isSea(world, x, y) &&
          !isRiver(world, x, y) &&
          !isOnBridge(world, x, y) &&
          nearestRoadDistance(world, x, y) < 45
        ) {
          lamps.push({ id: `lamp-${lamps.length + 1}`, road: road.id, x, y });
        }
      }
      nextAt = (nextAt - len) % LAMP_SPACING;
    }
  }
  return lamps;
}

/** The standing drawables in view: pole, crossarm, glass head (world-space, y-sorted with everything else). */
export function lampDrawables(lamps, viewRect) {
  const items = [];
  for (const lamp of lamps) {
    if (lamp.x < viewRect.x0 - 30 || lamp.x > viewRect.x1 + 30 || lamp.y < viewRect.y0 - 60 || lamp.y > viewRect.y1 + 30) continue;
    items.push({ kind: 'lamp-post', x: lamp.x, y: lamp.y, ref: lamp });
  }
  return items;
}

/** What the lit lamps punch out of the night: a pool of warm light under every head, in view or not — render.js
 * culls by range. Cold roads stay dark until the lamplighter's threshold of dusk. */
export function lampLightSources(lamps, light) {
  if (light.darkness < LAMP_GLOW_THRESHOLD) return [];
  return lamps.map((l) => ({ type: 'circle', x: l.x, y: l.y - 40, r: 150, strength: 0.85, warm: [255, 214, 140], glow: 0.18 }));
}

/** The lamp itself: a slender iron post, a little door, a crossarm and the glass head. Lit glass glows amber. */
export function drawLampPost(ctx, item, light) {
  const { x, y } = item;
  ctx.fillStyle = 'rgba(18,24,18,0.24)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 1, 6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26221e';
  ctx.beginPath();
  ctx.ellipse(x, y, 4.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 1.8, y - 44, 3.6, 44);
  ctx.fillRect(x - 4, y - 46, 8, 3);
  ctx.fillRect(x - 5, y - 34, 10, 2);
  const lit = light.darkness >= LAMP_GLOW_THRESHOLD;
  ctx.fillStyle = '#2a2622';
  ctx.fillRect(x - 4.5, y - 53, 9, 8);
  ctx.fillStyle = lit ? '#ffd68a' : '#d8d2bc';
  ctx.fillRect(x - 3, y - 51.5, 6, 5);
  if (lit) {
    ctx.fillStyle = 'rgba(255,214,138,0.4)';
    ctx.beginPath();
    ctx.arc(x, y - 49, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2a2622';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 53);
  ctx.lineTo(x, y - 58);
  ctx.lineTo(x + 6, y - 53);
  ctx.closePath();
  ctx.fill();
}
