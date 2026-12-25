// wildlife.js — the Vale's animals: herds of deer that graze the road verges and bolt when you come too close,
// and flocks of birds that peck beside the paths and take to the air in a startle. Every decision comes from a
// seeded generator (mulberry32) and the actors' positions — never Math.random — so the same seed shows the same
// wild life, and a screenshot pose can freeze it at exactly the right stride.
import { mulberry32 } from './random.js';
import { isBlocked, isSea, isRiver } from './world.js';

export const DEER_FLEE_RADIUS = 150;
export const DEER_FLEE_SPEED = 132;
export const FLOCK_STARTLE_RADIUS = 150;

// Four herds of three deer graze just off the roads and trails (inside the tree-free verge band); five flocks of
// birds peck by the chapel yard, the bridge bank, the coast verge, the pine clearing and the crater's east skirt.
const DEER_HERDS = [
  [{ x: 2318, y: 1402 }, { x: 2340, y: 1425 }, { x: 2296, y: 1421 }], // the ridge road, where the lights sweep
  [{ x: 1465, y: 1340 }, { x: 1430, y: 1352 }, { x: 1490, y: 1362 }], // the Mill Road's forest edge
  [{ x: 1076, y: 778 }, { x: 1076, y: 818 }, { x: 1092, y: 858 }], // the pine trail's edge, west of the windmill
  [{ x: 1040, y: 2020 }, { x: 1040, y: 2056 }, { x: 1040, y: 2092 }], // the Ford Trail's river meadow
];

const BIRD_ROOSTS = [
  { x: 1652, y: 1638 }, // the chapel yard
  { x: 1540, y: 2160 }, // the bank south of the railway bridge
  { x: 700, y: 2470 }, // the coast road verge
  { x: 1380, y: 560 }, // a clearing in the pine forest
  { x: 2560, y: 1420 }, // the crater's east skirt
];

export function createWildlife(world) {
  const rng = mulberry32((world.seed ^ 0x7774a3) >>> 0);
  const herds = DEER_HERDS.map((spots, h) => ({
    id: `herd-${h + 1}`,
    deer: spots.map((s, i) => ({
      kind: 'deer',
      id: `deer-${h + 1}-${i + 1}`,
      x: s.x,
      y: s.y,
      mode: 'graze',
      t: 0,
      heading: 0,
      speed: 0,
      armed: true,
      buck: i === 0,
      seed: rng(),
      drift: (rng() - 0.5) * 1.4,
    })),
  }));
  const flocks = BIRD_ROOSTS.map((r, f) => {
    const birds = [];
    for (let i = 0; i < 7; i++) {
      birds.push({
        ox: (rng() - 0.5) * 46,
        oy: (rng() - 0.5) * 30,
        phase: rng() * Math.PI * 2,
        stagger: rng() * 0.5,
        radius: 26 + rng() * 60,
        wheel: (rng() < 0.5 ? -1 : 1) * (0.45 + rng() * 0.35),
        alt: 80 + rng() * 60,
        size: 3.6 + rng() * 1.6,
      });
    }
    return { id: `flock-${f + 1}`, anchor: { x: r.x, y: r.y }, mode: 'perched', t: 0, drift: { x: 0, y: 0 }, birds };
  });
  return { herds, flocks };
}

// ---- behaviour -----------------------------------------------------------------------------------------------------

function nearestActor(actors, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const a of actors) {
    const d = Math.hypot(a.x - x, a.y - y);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return best ? { x: best.x, y: best.y, d: bestD } : null;
}

/** Turn a fleeing deer away from water and walls: probe ahead, rotate until the step is clear, or give up. */
export function steerClear(world, x, y, heading) {
  for (let i = 0; i < 9; i++) {
    const a = heading + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.4;
    const nx = x + Math.cos(a) * 26;
    const ny = y + Math.sin(a) * 26;
    if (!isBlocked(world, nx, ny, 'foot') && !isSea(world, nx, ny) && !isRiver(world, nx, ny)) return a;
  }
  return null;
}

function updateDeer(deer, world, actors, dt) {
  const near = nearestActor(actors, deer.x, deer.y);
  if (!deer.armed && near.d > DEER_FLEE_RADIUS + 60) deer.armed = true;
  switch (deer.mode) {
    case 'graze':
      if (deer.armed && near.d < DEER_FLEE_RADIUS) {
        deer.mode = 'alert';
        deer.t = 0;
        deer.alertHold = 0.25 + deer.seed * 0.35;
        deer.heading = Math.atan2(deer.y - near.y, deer.x - near.x);
      }
      break;
    case 'alert':
      // A beat with the head up, always facing the danger, then the bolt.
      deer.t += dt;
      deer.heading = Math.atan2(deer.y - near.y, deer.x - near.x);
      if (deer.t >= deer.alertHold) {
        deer.mode = 'flee';
        deer.t = 0;
        deer.fleeHold = 2.6 + deer.seed * 0.8;
        deer.heading += deer.drift;
      }
      break;
    case 'flee': {
      deer.t += dt;
      let speed = DEER_FLEE_SPEED * Math.min(1, deer.t / 0.45);
      const left = deer.fleeHold - deer.t;
      if (left < 0.9) speed *= Math.max(0, left / 0.9);
      deer.speed = speed;
      if (deer.speed > 4) {
        const heading = steerClear(world, deer.x, deer.y, deer.heading);
        if (heading === null) {
          deer.speed = 0;
          deer.mode = 'settle';
          deer.t = 0;
        } else {
          deer.heading = heading;
          deer.x += Math.cos(heading) * deer.speed * dt;
          deer.y += Math.sin(heading) * deer.speed * dt;
        }
      }
      if (deer.t >= deer.fleeHold) {
        deer.mode = 'settle';
        deer.t = 0;
      }
      break;
    }
    case 'settle':
      deer.t += dt;
      if (deer.t > 1.6) {
        deer.mode = 'graze';
        deer.armed = false;
      }
      break;
    default:
      deer.mode = 'graze';
  }
}

/** A flushed flock keeps circling above its roost for the rest of the day: centre drifts away from you, the
 * birds ride slow wheels around it, each on its own radius, altitude and phase. */
function updateFlock(flock, actors, dt) {
  if (flock.mode === 'perched') {
    for (const a of actors) {
      if (Math.hypot(a.x - flock.anchor.x, a.y - flock.anchor.y) < FLOCK_STARTLE_RADIUS) {
        flock.mode = 'alarmed';
        flock.t = 0;
        flock.drift = { x: (flock.anchor.x - a.x) * 0.3, y: (flock.anchor.y - a.y) * 0.3 };
        break;
      }
    }
    return;
  }
  flock.t += dt;
}

/** Advance the Vale's wild life one fixed step. `actors` are the positions that scare it (the walker, the pickup). */
export function updateWildlife(wildlife, world, actors, dt) {
  for (const herd of wildlife.herds) for (const deer of herd.deer) updateDeer(deer, world, actors, dt);
  for (const flock of wildlife.flocks) updateFlock(flock, actors, dt);
}

// ---- drawables -----------------------------------------------------------------------------------------------------

/** Ground items for the frame's y-sort: every deer in view, and perched birds one by one. */
export function wildlifeGroundItems(wildlife, viewRect) {
  const items = [];
  const inView = (x, y, pad) => x > viewRect.x0 - pad && x < viewRect.x1 + pad && y > viewRect.y0 - pad && y < viewRect.y1 + pad;
  for (const herd of wildlife.herds) {
    for (const deer of herd.deer) {
      if (inView(deer.x, deer.y, 60)) items.push({ kind: 'deer', x: deer.x, y: deer.y, ref: deer });
    }
  }
  for (const flock of wildlife.flocks) {
    if (flock.mode !== 'perched' || !inView(flock.anchor.x, flock.anchor.y, 90)) continue;
    flock.birds.forEach((b, i) => items.push({ kind: 'perched-bird', x: flock.anchor.x + b.ox, y: flock.anchor.y + b.oy, flock, index: i }));
  }
  return items;
}

/** Where one bird of an alarmed flock rides right now, and how high: perched until its stagger has passed. */
export function birdSpot(flock, bird, now) {
  const t = flock.t - bird.stagger;
  if (t <= 0) return { x: flock.anchor.x + bird.ox, y: flock.anchor.y + bird.oy, alt: 0 };
  const k = Math.min(1, flock.t / 3);
  const cx = flock.anchor.x + flock.drift.x * k;
  const cy = flock.anchor.y + flock.drift.y * k;
  const angle = bird.phase + t * bird.wheel;
  const radius = bird.radius * Math.min(1, t / 2.5);
  const alt = bird.alt * Math.min(1, t / 2) + 10 * Math.sin(now * 0.8 + bird.phase);
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius, alt: Math.max(0, alt) };
}

// ---- drawing -------------------------------------------------------------------------------------------------------

function shadowEllipse(ctx, x, y, rx, ry, alpha) {
  ctx.fillStyle = `rgba(18,24,18,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A deer: tawny coat, cream rump, the buck crowned. Grazing it noses the grass; fleeing it stretches into a gallop. */
export function drawDeer(ctx, deer, time) {
  const { x, y } = deer;
  const fleeing = deer.mode === 'flee' && deer.speed > 4;
  const alert = deer.mode === 'alert';
  const bob = deer.mode === 'graze' ? Math.sin(time * 2.2 + deer.seed * 9) * 1.4 : 0;
  const stretch = fleeing ? 1.18 : 1;
  shadowEllipse(ctx, x + 6, y + 1, 15 * stretch, 5, 0.26);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.cos(deer.heading) < 0 ? -1 : 1, 1);
  // Legs: gathered when calm, split wide in the gallop.
  ctx.strokeStyle = '#6e5136';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  const stride = fleeing ? 7 : 1.5;
  const swing = fleeing ? Math.sin(time * 14 + deer.seed * 7) * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(-8, -12);
  ctx.lineTo(-8 - stride + swing, 0);
  ctx.moveTo(-4, -12);
  ctx.lineTo(-4 + stride - swing, 0);
  ctx.moveTo(6, -12);
  ctx.lineTo(6 - stride - swing, 0);
  ctx.moveTo(10, -12);
  ctx.lineTo(10 + stride + swing, 0);
  ctx.stroke();
  // Body and haunch.
  ctx.fillStyle = '#a2713f';
  ctx.beginPath();
  ctx.ellipse(0, -17, 12 * stretch, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c49a';
  ctx.beginPath();
  ctx.ellipse(-9 * stretch, -15, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5c30';
  ctx.beginPath();
  ctx.ellipse(9 * stretch, -16, 5.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head: down to the grass, up in alarm.
  const neck = alert || fleeing ? -26 : -20 + bob;
  const headY = alert || fleeing ? -28 : -14 + bob;
  ctx.strokeStyle = '#a2713f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10 * stretch, -19);
  ctx.lineTo(15 * stretch, neck);
  ctx.stroke();
  ctx.fillStyle = '#96683a';
  ctx.beginPath();
  ctx.ellipse(17 * stretch, headY, 4.2, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath();
  ctx.arc(19.5 * stretch, headY - 1, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c49a';
  ctx.beginPath();
  ctx.ellipse(13 * stretch, neck + 3, 2.4, 3.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (deer.buck) {
    ctx.strokeStyle = '#6a5232';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15 * stretch, headY - 2);
    ctx.lineTo(13 * stretch, headY - 8);
    ctx.moveTo(13 * stretch, headY - 6);
    ctx.lineTo(10.5 * stretch, headY - 9);
    ctx.moveTo(17 * stretch, headY - 3);
    ctx.lineTo(19 * stretch, headY - 9);
    ctx.moveTo(18.4 * stretch, headY - 7);
    ctx.lineTo(20.6 * stretch, headY - 10);
    ctx.stroke();
  }
  if (fleeing) {
    ctx.fillStyle = '#f2e8d0';
    ctx.beginPath();
    ctx.ellipse(-12 * stretch, -18, 2.4, 3.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A perched bird: a fist-sized silhouette that pecks at the dirt. */
export function drawPerchedBird(ctx, item, time) {
  const { x, y } = item;
  const b = item.flock.birds[item.index];
  const peck = Math.max(0, Math.sin(time * 2.6 + b.phase)) * 2.4;
  shadowEllipse(ctx, x + 1.5, y, 2.6, 1.1, 0.2);
  ctx.fillStyle = '#2e2a24';
  ctx.beginPath();
  ctx.ellipse(x, y - 2.2, 2.8, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, y - 4.2 + peck, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 0.5, y - 0.5);
  ctx.lineTo(x - 0.5, y);
  ctx.moveTo(x + 1, y - 0.5);
  ctx.lineTo(x + 1, y);
  ctx.stroke();
}

/** Alarmed flocks ride above everything: a soft shadow on the ground and the birds themselves in the air. */
export function drawFlyingWildlife(ctx, wildlife, viewRect, time) {
  const inView = (x, y) => x > viewRect.x0 - 140 && x < viewRect.x1 + 140 && y > viewRect.y0 - 160 && y < viewRect.y1 + 140;
  for (const flock of wildlife.flocks) {
    if (flock.mode !== 'alarmed') continue;
    // The shadow each bird throws on the ground, small and faint while it climbs.
    ctx.fillStyle = 'rgba(18,24,18,0.16)';
    for (const b of flock.birds) {
      const spot = birdSpot(flock, b, time);
      if (!inView(spot.x, spot.y)) continue;
      const k = 1 - Math.min(1, spot.alt / 160);
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, 3.2 + 2 * k, 1.6 + k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of flock.birds) {
      const spot = birdSpot(flock, b, time);
      if (!inView(spot.x, spot.y)) continue;
      const flap = Math.sin(time * 11 + b.phase) * 2.4;
      const s = b.size;
      ctx.strokeStyle = 'rgba(38,34,28,0.9)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(spot.x - s, spot.y - spot.alt + flap);
      ctx.quadraticCurveTo(spot.x, spot.y - spot.alt - 1.4, spot.x + s, spot.y - spot.alt + flap);
      ctx.stroke();
    }
  }
}
