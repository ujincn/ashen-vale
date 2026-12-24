// world.js — Ashen Vale, grown from a seed: four regions, the coast, the river, the railway, roads, trails, the
// eight named landmarks and every tree, rock and bush. Nothing here changes while the game runs; the game asks this
// module what is where, what the ground looks like and what blocks movement.
import { WORLD, REGIONS, SEA, RIVER, CRATER, LANDMARK_CLEARING, GRID_CELL, WORLD_SEED } from './constants.js';
import { mulberry32 } from './seeded-random.js';
import { fbm } from './noise.js';

// The river runs from the crater down to the sea; the railway runs from the quarry up to the observatory.
export const RIVER_PATH = [[2560, 1140], [2500, 1400], [2200, 1700], [1900, 1850], [1640, 2030], [1280, 2200], [880, 2320], [520, 2400], [420, 2420]];
export const RAIL_PATH = [[1340, 2620], [1400, 2300], [1470, 2080], [1500, 1700], [1520, 1300], [1800, 950], [2120, 640]];

// The eight landmarks. `bridge` has its position filled in from where the railway meets the river.
const LANDMARK_TABLE = [
  { id: 'lighthouse', name: 'Old Lighthouse', x: 560, y: 2520, region: 'coast', height: 150, icon: 'lighthouse', blurb: 'Its lamp still turns for ships that never come.' },
  { id: 'windmill', name: 'Windmill', x: 1230, y: 820, region: 'forest', height: 120, icon: 'windmill', blurb: 'The miller grinds flour and trades in countersigns.' },
  { id: 'observatory', name: 'Observatory Ruin', x: 2120, y: 640, region: 'ridge', height: 110, icon: 'observatory', blurb: 'A split dome, aimed at a sky full of ash.' },
  { id: 'colossus', name: 'The Colossus', x: 2140, y: 1440, region: 'vale', height: 170, icon: 'colossus', blurb: 'A stone keeper who watches the crater.' },
  { id: 'crater', name: 'Crater Lake', x: 2560, y: 1140, region: 'ridge', height: 0, icon: 'crater', blurb: 'Boiling water where the mountain tore itself open.' },
  { id: 'bridge', name: 'Railway Bridge', x: 1459, y: 2116, region: 'vale', height: 40, icon: 'bridge', blurb: 'The quarry road rides the old rail deck across the river.' },
  { id: 'quarry', name: 'Quarry', x: 1380, y: 2500, region: 'vale', height: 60, icon: 'quarry', clearing: 230, blurb: 'Terraced stone, a garage and a foreman with mail.' },
  { id: 'chapel', name: 'Vale Chapel', x: 1660, y: 1690, region: 'vale', height: 110, icon: 'chapel', blurb: 'A bell tower over the crossroads of the Vale.' },
];

// Places where pressing E does something. Quest objectives point at the first six; the rest are discoveries.
const INTERACTABLE_TABLE = [
  { id: 'quarry-letter', x: 1308, y: 2492, landmark: 'quarry', label: 'Quarry office' },
  { id: 'quarry-keys', x: 1492, y: 2536, landmark: 'quarry', label: 'Quarry garage' },
  { id: 'windmill-miller', x: 1262, y: 862, landmark: 'windmill', label: 'The miller' },
  { id: 'bridge-signal', x: 1532, y: 2068, landmark: 'bridge', label: 'Signal lamp' },
  { id: 'crater-reading', x: 2440, y: 1250, landmark: 'crater', label: 'Crater shore' },
  { id: 'colossus-keeper', x: 2160, y: 1546, landmark: 'colossus', label: 'The Keeper' },
  { id: 'chapel-bell', x: 1660, y: 1736, landmark: 'chapel', label: 'Chapel door' },
  { id: 'lighthouse-door', x: 560, y: 2548, landmark: 'lighthouse', label: 'Lighthouse door' },
  { id: 'observatory-scope', x: 2120, y: 684, landmark: 'observatory', label: 'Broken telescope' },
];

// Twelve waystones stand a short detour off the roads and trails. A walker who reaches one awakens it; the
// journal, the compass, the tracker and the map keep count. Placed by hand.
const WAYSTONE_TABLE = [
  { id: 'gulls', name: 'Waystone of Gulls', x: 1080, y: 1420 },
  { id: 'pines', name: 'Waystone of Pines', x: 1480, y: 400 },
  { id: 'stars', name: 'Waystone of Stars', x: 2300, y: 520 },
  { id: 'rim', name: 'Waystone of the Rim', x: 2780, y: 1140 },
  { id: 'shadow', name: 'Waystone of the Shadow', x: 2320, y: 1640 },
  { id: 'ford', name: 'Waystone of the Ford', x: 1120, y: 1990 },
  { id: 'mill', name: 'Waystone of the Mill', x: 1040, y: 700 },
  { id: 'quarry', name: 'Waystone of the Quarry', x: 1240, y: 2680 },
  { id: 'dome', name: 'Waystone of the Dome', x: 2060, y: 980 },
  { id: 'meadow', name: 'Waystone of the Meadow', x: 1980, y: 1730 },
  { id: 'shore', name: 'Waystone of the Shore', x: 808, y: 2138 },
  { id: 'cairn', name: 'Waystone of the Cairn', x: 1760, y: 2200 },
];

// Solid bases nothing walks or drives through, sized with the landmarks' drawn scale. Circles are (x, y, r);
// rects run from (x, y) by (w, h).
const FOOTPRINT_TABLE = [
  { shape: 'circle', x: 560, y: 2520, r: 28 },
  { shape: 'circle', x: 1230, y: 820, r: 32 },
  { shape: 'circle', x: 2120, y: 640, r: 46 },
  { shape: 'rect', x: 2095, y: 1416, w: 90, h: 30 },
  { shape: 'rect', x: 1276, y: 2426, w: 64, h: 44 },
  { shape: 'rect', x: 1460, y: 2540, w: 66, h: 50 },
  { shape: 'circle', x: 1290, y: 2620, r: 50 },
  { shape: 'rect', x: 1408, y: 2648, w: 24, h: 24 },
  { shape: 'rect', x: 1621, y: 1662, w: 78, h: 40 },
  { shape: 'circle', x: 1532, y: 2064, r: 5 },
];

// ---- geometry helpers -------------------------------------------------------------------------------------------

function segmentIntersection(p, p2, q, q2) {
  const rx = p2[0] - p[0];
  const ry = p2[1] - p[1];
  const sx = q2[0] - q[0];
  const sy = q2[1] - q[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((q[0] - p[0]) * sy - (q[1] - p[1]) * sx) / den;
  const u = ((q[0] - p[0]) * ry - (q[1] - p[1]) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [p[0] + t * rx, p[1] + t * ry];
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

/** Distance from a point to the nearest point of a polyline. */
export function distToPolyline(points, x, y) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const d = segmentDistance(x, y, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

function findBridge() {
  for (let i = 0; i < RAIL_PATH.length - 1; i++) {
    for (let j = 0; j < RIVER_PATH.length - 1; j++) {
      const hit = segmentIntersection(RAIL_PATH[i], RAIL_PATH[i + 1], RIVER_PATH[j], RIVER_PATH[j + 1]);
      if (hit) {
        const angle = Math.atan2(RAIL_PATH[i + 1][1] - RAIL_PATH[i][1], RAIL_PATH[i + 1][0] - RAIL_PATH[i][0]);
        return { x: hit[0], y: hit[1], angle, length: 156, width: 58 };
      }
    }
  }
  return { x: 1459, y: 2116, angle: -1.26, length: 156, width: 58 };
}

// Roads end a little short of each landmark's base so the pickup can reach every one of them.
function buildRoads(bridge) {
  return [
    { id: 'quarry-road', name: 'Quarry Road', points: [[1380, 2500], [bridge.x, bridge.y], [1660, 1750]] },
    { id: 'mill-road', name: 'Mill Road', points: [[1660, 1750], [1560, 1720], [1420, 1250], [1290, 900]] },
    { id: 'ridge-road', name: 'Ridge Road', points: [[1660, 1750], [1740, 1720], [1900, 1560], [2140, 1508], [2240, 1500], [2400, 1340], [2440, 1250]] },
    { id: 'dome-road', name: 'Dome Road', points: [[2140, 1508], [2230, 1480], [2210, 1100], [2120, 716]] },
    { id: 'coast-road', name: 'Coast Road', points: [[1380, 2500], [1000, 2570], [624, 2530]] },
  ];
}

const TRAILS = [
  { id: 'pine-trail', name: 'Pine Trail', points: [[1230, 820], [1600, 580], [2120, 640]] },
  { id: 'ford-trail', name: 'Ford Trail', points: [[1660, 1690], [1400, 1900], [1000, 2100], [700, 2300], [560, 2520]] },
];

// ---- regions and water -------------------------------------------------------------------------------------------

export function coastX(world, y) {
  return SEA.edge + (fbm(3.7, y / 340, world.seed + 11) - 0.5) * 2 * SEA.wobble;
}

/** How much each region weighs at a point; the four add up to 1 and blend smoothly along noise-wobbled borders. */
export function regionWeights(world, x, y) {
  const wx = x + (fbm(x / 520, y / 520, world.seed + 31) - 0.5) * 260;
  const wy = y + (fbm(x / 520 + 7, y / 520 + 3, world.seed + 37) - 0.5) * 260;
  const out = {};
  let sum = 0;
  for (const region of REGIONS) {
    const d = Math.hypot(wx - region.cx, wy - region.cy);
    const w = 1 / Math.pow(d + 160, 3);
    out[region.id] = w;
    sum += w;
  }
  for (const id in out) out[id] /= sum;
  return out;
}

export function regionAt(world, x, y) {
  const w = regionWeights(world, x, y);
  let best = REGIONS[0].id;
  for (const region of REGIONS) if (w[region.id] > w[best]) best = region.id;
  return best;
}

export function isSea(world, x, y) {
  return x < coastX(world, y);
}

export function isCraterWater(world, x, y) {
  return Math.hypot(x - CRATER.x, y - CRATER.y) < CRATER.radius - 2;
}

export function isRiver(world, x, y) {
  return distToPolyline(world.river, x, y) < RIVER.width / 2;
}

export function isOnBridge(world, x, y) {
  const b = world.bridge;
  const dx = x - b.x;
  const dy = y - b.y;
  const along = dx * Math.cos(b.angle) + dy * Math.sin(b.angle);
  const across = -dx * Math.sin(b.angle) + dy * Math.cos(b.angle);
  return Math.abs(along) < b.length / 2 && Math.abs(across) < b.width / 2 - 4;
}

// ---- elevation ---------------------------------------------------------------------------------------------------

/** Height above the sea in metres: rolling hills that climb from the coast, the volcano's cone around the crater,
 * a gorge along the river and the crater's own bowl. Purely a function of position and seed. */
export function heightAt(world, x, y) {
  const d = Math.hypot(x - CRATER.x, y - CRATER.y);
  let h = 14 + fbm(x / 880, y / 880, world.seed + 41) * 74 + fbm(x / 230, y / 230, world.seed + 43) * 24;
  const inland = Math.min(1, Math.max(0, (x - coastX(world, y) - SEA.sandWidth) / 560));
  h *= inland * inland * (3 - 2 * inland);
  const cone = Math.max(0, 1 - Math.max(0, d - CRATER.radius) / 820);
  h += cone * cone * 170;
  const valley = Math.min(1, distToPolyline(world.river, x, y) / 190);
  h *= 0.62 + 0.38 * valley * valley;
  return d < CRATER.radius ? -12 * (1 - d / CRATER.radius) : h;
}

export const HEIGHT_STEP = 16;

/** The height field sampled on a coarse grid, for the hillshaded ground layer and the elevation readout. */
export function buildHeightGrid(world) {
  const n = world.width / HEIGHT_STEP + 1;
  const data = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) data[j * n + i] = heightAt(world, i * HEIGHT_STEP, j * HEIGHT_STEP);
  return { n, data };
}

/** Height in metres at any point: a bilinear read of the grid. */
export function elevationAt(world, x, y) {
  const { n, data } = world.heights;
  const fx = Math.min(Math.max(x / HEIGHT_STEP, 0), n - 1.001);
  const fy = Math.min(Math.max(y / HEIGHT_STEP, 0), n - 1.001);
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const tx = fx - i;
  const ty = fy - j;
  const a = data[j * n + i];
  const b = data[j * n + i + 1];
  const c = data[(j + 1) * n + i];
  const d = data[(j + 1) * n + i + 1];
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

/** Where the river can be forded on foot: anywhere except under the bridge deck (that is dry). */
export function isWading(world, x, y) {
  return isRiver(world, x, y) && !isOnBridge(world, x, y);
}

// ---- density and colour -----------------------------------------------------------------------------------------

/** How forested a point is, 0..1: dense in the Pine Forest with clearings, scattered trees elsewhere. */
export function forestDensity(world, x, y, weights) {
  const w = weights ?? regionWeights(world, x, y);
  const core = fbm(x / 360, y / 360, world.seed + 7);
  const scatter = fbm(x / 230, y / 230, world.seed + 13);
  return w.forest * (0.2 + 1.4 * core) + 0.12 * scatter * (w.vale + w.coast + w.ridge * 0.3);
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/** The ground colour at a point: sea with depth, sand, blended region tones, lava rock, forest floor, crater rim. */
export function terrainColorAt(world, x, y) {
  const cx = coastX(world, y);
  if (x < cx) {
    const depth = Math.min(1, (cx - x) / SEA.depth);
    const n = (fbm(x / 90, y / 90, world.seed + 21) - 0.5) * 18;
    return [
      clamp255(SEA.shallow[0] + (SEA.deep[0] - SEA.shallow[0]) * depth + n),
      clamp255(SEA.shallow[1] + (SEA.deep[1] - SEA.shallow[1]) * depth + n),
      clamp255(SEA.shallow[2] + (SEA.deep[2] - SEA.shallow[2]) * depth + n * 0.6),
    ];
  }
  const w = regionWeights(world, x, y);
  let r = 0;
  let g = 0;
  let b = 0;
  for (const region of REGIONS) {
    const wt = w[region.id];
    r += region.ground[0] * wt;
    g += region.ground[1] * wt;
    b += region.ground[2] * wt;
  }
  if (x < cx + SEA.sandWidth) {
    const t = 1 - (x - cx) / SEA.sandWidth;
    const s = t * t * (3 - 2 * t);
    r += (SEA.sand[0] - r) * s;
    g += (SEA.sand[1] - g) * s;
    b += (SEA.sand[2] - b) * s;
  }
  const lava = fbm(x / 72, y / 72, world.seed + 5);
  if (w.ridge > 0.5 && lava > 0.57) {
    const k = Math.min(1, (lava - 0.57) * 7) * Math.min(1, (w.ridge - 0.5) * 4);
    r += (78 - r) * k;
    g += (60 - g) * k;
    b += (56 - b) * k;
  }
  const density = forestDensity(world, x, y, w);
  if (density > 0.35) {
    const k = Math.min(0.3, (density - 0.35) * 0.7);
    r *= 1 - k;
    g *= 1 - k * 0.5;
    b *= 1 - k;
  }
  const dc = Math.hypot(x - CRATER.x, y - CRATER.y);
  if (dc > CRATER.radius && dc < CRATER.radius + 70) {
    const k = 1 - (dc - CRATER.radius) / 70;
    r += (CRATER.rim[0] - r) * k;
    g += (CRATER.rim[1] - g) * k;
    b += (CRATER.rim[2] - b) * k;
  }
  const grain = (fbm(x / 20, y / 20, world.seed + 9) - 0.5) * 20;
  return [clamp255(r + grain), clamp255(g + grain), clamp255(b + grain)];
}

// ---- props -------------------------------------------------------------------------------------------------------

function inFootprint(f, x, y, pad) {
  if (f.shape === 'circle') return Math.hypot(x - f.x, y - f.y) < f.r + pad;
  return x > f.x - pad && x < f.x + f.w + pad && y > f.y - pad && y < f.y + f.h + pad;
}

/** Distance to the nearest road centre (and trail centre when asked). */
export function nearestRoadDistance(world, x, y, includeTrails = false) {
  let best = Infinity;
  for (const road of world.roads) best = Math.min(best, distToPolyline(road.points, x, y));
  if (includeTrails) for (const trail of world.trails) best = Math.min(best, distToPolyline(trail.points, x, y));
  return best;
}

function canPlaceProp(world, x, y, roadClearance) {
  if (x < coastX(world, y) + SEA.sandWidth) return false;
  if (Math.hypot(x - CRATER.x, y - CRATER.y) < CRATER.radius + 36) return false;
  if (distToPolyline(world.river, x, y) < RIVER.width / 2 + 26) return false;
  if (distToPolyline(world.rail, x, y) < 24) return false;
  if (nearestRoadDistance(world, x, y, true) < roadClearance) return false;
  for (const l of world.landmarks) {
    if (Math.hypot(x - l.x, y - l.y) < (l.clearing ?? LANDMARK_CLEARING)) return false;
  }
  for (const f of world.footprints) if (inFootprint(f, x, y, 16)) return false;
  for (const s of world.waystones) if (Math.hypot(x - s.x, y - s.y) < 46) return false;
  return true;
}

function scatterProps(world) {
  const rng = mulberry32((world.seed ^ 0x5bd1e995) >>> 0);
  const W = world.width;
  const H = world.height;
  // Solid props keep this far apart, so however dense the forest looks a walker can always pass between trunks.
  const GAP = 42;
  const trunks = new Map();
  const crowded = (x, y) => {
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const bucket = trunks.get(`${Math.floor(x / GAP) + i},${Math.floor(y / GAP) + j}`);
        if (bucket) for (const p of bucket) if (Math.hypot(p.x - x, p.y - y) < GAP) return true;
      }
    }
    return false;
  };
  const plant = (prop) => {
    const key = `${Math.floor(prop.x / GAP)},${Math.floor(prop.y / GAP)}`;
    const bucket = trunks.get(key);
    if (bucket) bucket.push(prop);
    else trunks.set(key, [prop]);
  };
  // Pines own the forest, golden aspens light the Vale, burnt snags stand on the ridge, oaks take the rest.
  for (let i = 0; i < 36000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const density = forestDensity(world, x, y);
    if (rng() > density) continue;
    if (!canPlaceProp(world, x, y, 40)) continue;
    const w = regionWeights(world, x, y);
    const type = w.ridge > 0.5 && rng() < 0.5 ? 'snag' : w.forest > 0.45 || rng() < 0.25 ? 'pine' : w.vale > 0.5 && rng() < 0.45 ? 'aspen' : 'oak';
    if (crowded(x, y)) {
      // Undergrowth between the trunks: seen, never in the way.
      if (rng() < 0.45 && canPlaceProp(world, x, y, 16)) {
        world.trees.push({ kind: 'sapling', x, y, r: 6 + rng() * 4, type, variant: Math.floor(rng() * 4) });
      }
      continue;
    }
    const r = type === 'pine' ? 16 + rng() * 10 : type === 'snag' ? 10 + rng() * 6 : 16 + rng() * 8;
    const tree = { kind: 'tree', x, y, r, type, variant: Math.floor(rng() * 4) };
    world.trees.push(tree);
    plant(tree);
  }
  for (let i = 0; i < 3200; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const w = regionWeights(world, x, y);
    const p = w.ridge * 0.5 + w.coast * 0.16 + 0.03;
    if (rng() > p) continue;
    const r = 5 + rng() * 9;
    if (!canPlaceProp(world, x, y, 42) || (r >= 7 && crowded(x, y))) continue;
    const rock = { kind: 'rock', x, y, r, variant: Math.floor(rng() * 5), moss: rng() < 0.3 };
    world.rocks.push(rock);
    if (rock.r >= 7) plant(rock);
  }
  for (let i = 0; i < 4200; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const w = regionWeights(world, x, y);
    const p = w.forest * 0.22 + w.vale * 0.1 + w.coast * 0.12 + w.ridge * 0.04;
    if (rng() > p) continue;
    if (!canPlaceProp(world, x, y, 14)) continue;
    world.bushes.push({ kind: 'bush', x, y, r: 5 + rng() * 5, variant: Math.floor(rng() * 3) });
  }
  world.props = [...world.trees, ...world.rocks, ...world.bushes];
  const grid = new Map();
  for (const prop of world.props) {
    const key = `${Math.floor(prop.x / GRID_CELL)},${Math.floor(prop.y / GRID_CELL)}`;
    const bucket = grid.get(key);
    if (bucket) bucket.push(prop);
    else grid.set(key, [prop]);
  }
  world.grid = grid;
}

function cellKey(cx, cy) {
  return `${cx},${cy}`;
}

/** Every prop whose base lies within `radius` of a point. */
export function propsNear(world, x, y, radius) {
  const out = [];
  const cx0 = Math.floor((x - radius) / GRID_CELL);
  const cy0 = Math.floor((y - radius) / GRID_CELL);
  const cx1 = Math.floor((x + radius) / GRID_CELL);
  const cy1 = Math.floor((y + radius) / GRID_CELL);
  for (let cx = cx0; cx <= cx1; cx++) {
    for (let cy = cy0; cy <= cy1; cy++) {
      const bucket = world.grid.get(cellKey(cx, cy));
      if (!bucket) continue;
      for (const prop of bucket) if (Math.hypot(prop.x - x, prop.y - y) <= radius) out.push(prop);
    }
  }
  return out;
}

/** Every prop whose base lies inside a world-space rectangle (used to cull the frame). */
export function propsInRect(world, x0, y0, x1, y1) {
  const out = [];
  const cx0 = Math.floor(x0 / GRID_CELL);
  const cy0 = Math.floor(y0 / GRID_CELL);
  const cx1 = Math.floor(x1 / GRID_CELL);
  const cy1 = Math.floor(y1 / GRID_CELL);
  for (let cx = cx0; cx <= cx1; cx++) {
    for (let cy = cy0; cy <= cy1; cy++) {
      const bucket = world.grid.get(cellKey(cx, cy));
      if (!bucket) continue;
      for (const prop of bucket) if (prop.x >= x0 && prop.x <= x1 && prop.y >= y0 && prop.y <= y1) out.push(prop);
    }
  }
  return out;
}

// ---- collision ---------------------------------------------------------------------------------------------------

/** True when a body of `mode` ('foot' or 'truck') centred at (x, y) cannot stand there. */
export function isBlocked(world, x, y, mode) {
  const margin = 14;
  if (x < margin || y < margin || x > world.width - margin || y > world.height - margin) return true;
  if (isSea(world, x, y)) return true;
  if (isCraterWater(world, x, y)) return true;
  if (mode === 'truck' && isRiver(world, x, y) && !isOnBridge(world, x, y)) return true;
  const pad = mode === 'truck' ? 16 : 6;
  for (const f of world.footprints) if (inFootprint(f, x, y, pad)) return true;
  const bodyRadius = mode === 'truck' ? 22 : 10;
  const reach = mode === 'truck' ? 44 : 28;
  for (const prop of propsNear(world, x, y, reach)) {
    if (prop.kind !== 'tree' && prop.kind !== 'rock') continue;
    const solid = prop.kind === 'rock' ? (prop.r >= 7 ? prop.r : 0) : Math.min(9, Math.max(6, prop.r * 0.45));
    if (solid <= 0) continue;
    const rr = solid + bodyRadius;
    const dx = prop.x - x;
    const dy = prop.y - y;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}

// ---- the world ---------------------------------------------------------------------------------------------------

export function buildWorld(seed = WORLD_SEED) {
  const bridge = findBridge();
  const landmarks = LANDMARK_TABLE.map((l) => (l.id === 'bridge' ? { ...l, x: bridge.x, y: bridge.y } : { ...l }));
  const world = {
    seed,
    width: WORLD.width,
    height: WORLD.height,
    landmarks,
    interactables: INTERACTABLE_TABLE.map((i) => ({ ...i })),
    footprints: FOOTPRINT_TABLE,
    roads: buildRoads(bridge),
    trails: TRAILS,
    river: RIVER_PATH,
    rail: RAIL_PATH,
    bridge,
    terraces: { x: 1290, y: 2620, radii: [120, 86, 52] },
    waystones: WAYSTONE_TABLE.map((s) => ({ ...s })),
    heights: null,
    trees: [],
    rocks: [],
    bushes: [],
    props: [],
    grid: new Map(),
  };
  world.heights = buildHeightGrid(world);
  scatterProps(world);
  return world;
}

export function landmarkById(world, id) {
  return world.landmarks.find((l) => l.id === id) ?? null;
}

export function interactableById(world, id) {
  return world.interactables.find((i) => i.id === id) ?? null;
}
