// particles.js — dust, sparks, embers, steam, smoke, fireflies and foam: a small pooled particle system with the
// ambient emitters that keep the Vale alive (crater steam and embers, chimney smoke, night fireflies, surf foam).
import { mulberry32 } from './random.js';
import { CRATER } from './constants.js';
import { coastX, regionWeights } from './world.js';

export function createParticles(seed) {
  return { list: [], rng: mulberry32((seed ^ 0x2545f491) >>> 0) };
}

function add(particles, p) {
  if (particles.list.length > 900) particles.list.shift();
  particles.list.push(p);
}

/**
 * Spawn particles of a kind at (x, y). count, spread and speed vary per kind; all randomness is seeded.
 */
export function emit(particles, kind, x, y, options = {}) {
  const rng = particles.rng;
  const count = options.count ?? 1;
  for (let i = 0; i < count; i++) {
    const angle = options.angle !== undefined ? options.angle + (rng() - 0.5) * (options.spread ?? 1) : rng() * Math.PI * 2;
    const speed = (options.speed ?? 20) * (0.5 + rng());
    const base = { kind, x: x + (rng() - 0.5) * (options.jitter ?? 4), y: y + (rng() - 0.5) * (options.jitter ?? 4), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, seed: rng() };
    switch (kind) {
      case 'dust':
        add(particles, { ...base, life: 0.5 + rng() * 0.3, size: 4 + rng() * 4 });
        break;
      case 'truck-dust':
        add(particles, { ...base, life: 0.8 + rng() * 0.5, size: 12 + rng() * 10 });
        break;
      case 'spark':
        add(particles, { ...base, life: 1 + rng() * 0.6, size: 2 + rng() * 2, gravity: 120 });
        break;
      case 'ember':
        add(particles, { ...base, life: 2 + rng() * 1.5, size: 1.5 + rng() * 1.5, sway: rng() * 6 });
        break;
      case 'steam':
        add(particles, { ...base, life: 2.5 + rng() * 1.5, size: 6 + rng() * 8 });
        break;
      case 'firefly':
        add(particles, { ...base, life: 3 + rng() * 3, size: 1.2 + rng() * 1, sway: rng() * 6 });
        break;
      case 'foam':
        add(particles, { ...base, life: 1 + rng() * 0.8, size: 2 + rng() * 2 });
        break;
      case 'splash':
        add(particles, { ...base, life: 0.35 + rng() * 0.2, size: 2 + rng() * 2, gravity: 200 });
        break;
      case 'smoke':
        add(particles, { ...base, life: 2 + rng() * 1.4, size: 4 + rng() * 4 });
        break;
      default:
        add(particles, { ...base, life: 1, size: 3 });
    }
  }
}

export function updateParticles(particles, dt, time) {
  const list = particles.list;
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) {
      list.splice(i, 1);
      continue;
    }
    if (p.kind === 'ember' || p.kind === 'firefly') {
      p.vx += Math.sin(time * 3 + p.seed * 9) * (p.sway ?? 4) * dt * 6;
      p.vy += Math.cos(time * 2 + p.seed * 7) * (p.sway ?? 4) * dt * 4;
      if (p.kind === 'ember') p.vy -= 18 * dt;
    } else if (p.kind === 'steam' || p.kind === 'smoke') {
      p.vy -= 10 * dt;
      p.vx *= 1 - dt;
    } else if (p.gravity) {
      p.vy += p.gravity * dt;
    } else {
      p.vx *= 1 - dt * 1.5;
      p.vy *= 1 - dt * 1.5;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

/**
 * Ambient emitters, only inside the camera's view: steam and embers off the crater, smoke from the chimneys,
 * fireflies in the forest at night, foam along the shore. `view` is { x0, y0, x1, y1 } in world units.
 */
// Chimneys that smoke all day: the chapel's nave, the quarry office's stove and the garage vent.
const VENTS = [[1687, 1587, 5], [1290, 2397, 3.5], [1468, 2522, 2.5]];

export function updateAmbient(particles, world, view, light, time, dt) {
  const rng = particles.rng;
  const inView = (x, y, pad) => x > view.x0 - pad && x < view.x1 + pad && y > view.y0 - pad && y < view.y1 + pad;
  for (const [x, y, rate] of VENTS) {
    if (inView(x, y, 80) && rng() < dt * rate) emit(particles, 'smoke', x, y, { speed: 3, jitter: 2 });
  }
  if (inView(CRATER.x, CRATER.y, 260)) {
    if (rng() < dt * 9) {
      const a = rng() * Math.PI * 2;
      const r = rng() * (CRATER.radius - 30);
      emit(particles, 'steam', CRATER.x + Math.cos(a) * r, CRATER.y + Math.sin(a) * r, { speed: 4, jitter: 10 });
    }
    if (rng() < dt * 6) {
      const a = rng() * Math.PI * 2;
      const r = rng() * (CRATER.radius - 50);
      emit(particles, 'ember', CRATER.x + Math.cos(a) * r, CRATER.y + Math.sin(a) * r, { speed: 26, jitter: 8 });
    }
  }
  // The Sulfur Springs breathe a thinner steam all day.
  if (inView(2718, 1556, 170) && rng() < dt * 4) {
    const [px, py, pr] = world.pools[Math.floor(rng() * world.pools.length)];
    emit(particles, 'steam', px, py, { speed: 3, jitter: pr });
  }
  if (light.isNight && rng() < dt * 14) {
    const x = view.x0 + rng() * (view.x1 - view.x0);
    const y = view.y0 + rng() * (view.y1 - view.y0);
    if (regionWeights(world, x, y).forest > 0.5) emit(particles, 'firefly', x, y, { speed: 6, jitter: 20 });
  }
  if (view.x0 < 700 && rng() < dt * 18) {
    const y = view.y0 + rng() * (view.y1 - view.y0);
    const edge = coastX(world, y);
    if (edge > view.x0 - 40) emit(particles, 'foam', edge - 6 + rng() * 18, y, { speed: 8, jitter: 6 });
  }
}

function rgba(r, g, b, a) {
  return `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`;
}

/** Draw every particle in world space; glows (embers, fireflies) brighten the night. */
export function drawParticles(ctx, particles, light) {
  for (const p of particles.list) {
    const t = p.age / p.life;
    const fade = 1 - t;
    switch (p.kind) {
      case 'dust':
        ctx.fillStyle = rgba(196, 176, 136, 0.55 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + t), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'truck-dust':
        ctx.fillStyle = rgba(240, 232, 212, 0.66 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + t), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'spark':
        ctx.fillStyle = rgba(255, 190 + 50 * fade, 80, fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'ember':
        ctx.fillStyle = rgba(255, 120 + 100 * fade, 40, 0.5 + 0.5 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'steam':
        ctx.fillStyle = rgba(236, 236, 230, 0.26 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + t), 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'firefly': {
        const blink = 0.5 + 0.5 * Math.sin(p.age * 7 + p.seed * 10);
        ctx.fillStyle = rgba(214, 255, 120, (0.3 + 0.7 * blink) * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'foam':
        ctx.fillStyle = rgba(230, 244, 240, 0.7 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'splash':
        ctx.fillStyle = rgba(200, 230, 240, 0.8 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'smoke':
        ctx.fillStyle = rgba(222, 218, 212, 0.32 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + t * 2.2), 0, Math.PI * 2);
        ctx.fill();
        break;
      default:
        break;
    }
  }
}
