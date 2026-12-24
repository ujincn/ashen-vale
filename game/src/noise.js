// noise.js — seeded value noise and fractal Brownian motion, used for coastlines, forest density, region
// boundaries and terrain grain. Pure functions of (x, y, seed): no state, fully repeatable.
import { hashInt } from './seeded-random.js';

function smooth(t) {
  return t * t * (3 - 2 * t);
}

/** Bilinear value noise on the integer lattice, in [0, 1). */
export function valueNoise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = hashInt(x0, y0, seed);
  const b = hashInt(x0 + 1, y0, seed);
  const c = hashInt(x0, y0 + 1, seed);
  const d = hashInt(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * fx;
  const bottom = c + (d - c) * fx;
  return top + (bottom - top) * fy;
}

/** Fractal Brownian motion: octaves of value noise, each twice the frequency and half the amplitude, in [0, 1). */
export function fbm(x, y, seed, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 101);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}
