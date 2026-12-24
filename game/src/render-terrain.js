// render-terrain.js — paints the whole ground once into an offscreen layer at half resolution: blended region
// tones with grain, the sea and sand, the river, the crater, roads, the railway, trails, the quarry terraces and
// the yards under the landmarks. The frame then draws the visible slice of this layer.
import { RIVER, CRATER, ROAD, RAIL, TRAIL } from './constants.js';
import { terrainColorAt } from './world.js';

const TERRAIN_SCALE = 0.5;

function rgb(c, a = 1) {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}

function strokePath(ctx, points, scale, color, width, dash = null) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * scale;
  ctx.setLineDash(dash ? dash.map((d) => d * scale) : []);
  ctx.beginPath();
  ctx.moveTo(points[0][0] * scale, points[0][1] * scale);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0] * scale, points[i][1] * scale);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Shift a polyline sideways by `offset` units, mitring at the vertices. */
function offsetPolyline(points, offset) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let nx = -(next[1] - prev[1]);
    let ny = next[0] - prev[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    out.push([points[i][0] + nx * offset, points[i][1] + ny * offset]);
  }
  return out;
}

function drawGroundCells(ctx, world, scale) {
  const cell = 8;
  for (let y = 0; y < world.height; y += cell) {
    for (let x = 0; x < world.width; x += cell) {
      const c = terrainColorAt(world, x + cell / 2, y + cell / 2);
      ctx.fillStyle = rgb(c);
      ctx.fillRect(x * scale, y * scale, cell * scale + 0.6, cell * scale + 0.6);
    }
  }
}

function drawRiver(ctx, world, scale) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  strokePath(ctx, world.river, scale, rgb(RIVER.bank), RIVER.width + 18);
  strokePath(ctx, world.river, scale, rgb(RIVER.water), RIVER.width);
  strokePath(ctx, world.river, scale, rgb(RIVER.waterLight, 0.45), RIVER.width * 0.3);
}

function drawCrater(ctx, scale) {
  const cx = CRATER.x * scale;
  const cy = CRATER.y * scale;
  const outer = (CRATER.radius + 44) * scale;
  const g = ctx.createRadialGradient(cx, cy, 3 * scale, cx, cy, outer);
  g.addColorStop(0, 'rgb(255,176,84)');
  g.addColorStop(0.22, 'rgb(128,206,194)');
  g.addColorStop(0.86, 'rgb(84,168,164)');
  g.addColorStop(0.93, 'rgb(70,56,52)');
  g.addColorStop(1, 'rgba(70,56,52,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  ctx.fill();
}

function drawRoads(ctx, world, scale) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of world.roads) strokePath(ctx, road.points, scale, rgb(ROAD.edge, 0.85), ROAD.width + 7);
  for (const road of world.roads) strokePath(ctx, road.points, scale, rgb(ROAD.color), ROAD.width);
  for (const road of world.roads) strokePath(ctx, road.points, scale, rgb(ROAD.center, 0.55), 2, [12, 16]);
}

function drawRailway(ctx, world, scale) {
  ctx.lineCap = 'butt';
  strokePath(ctx, world.rail, scale, rgb(RAIL.ballast), RAIL.width + 6);
  strokePath(ctx, world.rail, scale, rgb([118, 102, 88]), RAIL.width);
  const ties = [];
  for (let i = 0; i < world.rail.length - 1; i++) {
    const [ax, ay] = world.rail[i];
    const [bx, by] = world.rail[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let d = 6; d < len; d += 20) {
      const px = ax + ((bx - ax) * d) / len;
      const py = ay + ((by - ay) * d) / len;
      ties.push([px - nx * 9, py - ny * 9, px + nx * 9, py + ny * 9]);
    }
  }
  ctx.strokeStyle = rgb(RAIL.tie);
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  for (const [x0, y0, x1, y1] of ties) {
    ctx.moveTo(x0 * scale, y0 * scale);
    ctx.lineTo(x1 * scale, y1 * scale);
  }
  ctx.stroke();
  strokePath(ctx, offsetPolyline(world.rail, 4), scale, rgb(RAIL.steel), 2.4);
  strokePath(ctx, offsetPolyline(world.rail, -4), scale, rgb(RAIL.steel), 2.4);
}

function drawTrails(ctx, world, scale) {
  ctx.lineCap = 'round';
  for (const trail of world.trails) strokePath(ctx, trail.points, scale, rgb(TRAIL.color, 0.75), TRAIL.width, [9, 11]);
}

function drawQuarryTerraces(ctx, world, scale) {
  const { x, y, radii } = world.terraces;
  const tones = ['rgb(196,186,166)', 'rgb(170,158,140)', 'rgb(140,128,112)'];
  for (let i = 0; i < radii.length; i++) {
    ctx.fillStyle = tones[i];
    ctx.beginPath();
    ctx.arc(x * scale, y * scale, radii[i] * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,50,40,0.35)';
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgb(96,150,150)';
  ctx.beginPath();
  ctx.arc(x * scale, y * scale, 30 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawLandmarkYards(ctx, world, scale) {
  for (const landmark of world.landmarks) {
    if (landmark.id === 'crater' || landmark.id === 'bridge') continue;
    ctx.fillStyle = 'rgba(214,198,152,0.32)';
    ctx.beginPath();
    ctx.arc(landmark.x * scale, landmark.y * scale, 54 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Build the ground layer for a world. Deterministic: the same seed paints the same pixels. */
export function renderTerrainLayer(world) {
  const canvas = document.createElement('canvas');
  canvas.width = world.width * TERRAIN_SCALE;
  canvas.height = world.height * TERRAIN_SCALE;
  const ctx = canvas.getContext('2d');
  drawGroundCells(ctx, world, TERRAIN_SCALE);
  drawRiver(ctx, world, TERRAIN_SCALE);
  drawCrater(ctx, TERRAIN_SCALE);
  drawRoads(ctx, world, TERRAIN_SCALE);
  drawRailway(ctx, world, TERRAIN_SCALE);
  drawTrails(ctx, world, TERRAIN_SCALE);
  drawQuarryTerraces(ctx, world, TERRAIN_SCALE);
  drawLandmarkYards(ctx, world, TERRAIN_SCALE);
  return canvas;
}

export { TERRAIN_SCALE };
