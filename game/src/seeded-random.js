// seeded-random.js — deterministic randomness. Every draw that affects the world or play goes through here,
// never Math.random, so the same seed always grows the same Vale and the dossier runs stay byte-identical.

/** mulberry32: a tiny 32-bit PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable hash of an integer lattice point and a seed, as a float in [0, 1). */
export function hashInt(x, y, seed) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** A float in [a, b). */
export function between(rng, a, b) {
  return a + (b - a) * rng();
}

/** A random element of an array. */
export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}
