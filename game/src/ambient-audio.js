// ambient-audio.js — the bed under the Vale's sounds: surf that swells on the shore and hushes inland, a rustle
// through the pines, a low moan off the volcanic ridge at night. Every voice is a seeded noise buffer through a
// filter — synthesised with WebAudio, no files, no network — and its level is a pure function of where you stand,
// so tests can pin the mix without an audio context. Safe in headless runs: nothing here starts on its own.
import { coastX, regionWeights } from './world.js';

export const AMBIENT = {
  surfReach: 560, // units inland over which the surf fades out
  surfGain: 0.16,
  rustleGain: 0.05,
  moanGain: 0.06,
};

/** Surf level 0..1: full on the sand and the shallows, gone a few hundred units inland. */
export function surfLevel(world, x, y) {
  const inland = x - coastX(world, y);
  if (inland <= 0) return 1;
  return Math.max(0, 1 - inland / AMBIENT.surfReach);
}

/** How loudly each wind voice plays here: the forest's rustle, the ridge's moan. */
export function windVoices(world, x, y) {
  const w = regionWeights(world, x, y);
  return { rustle: w.forest, moan: w.ridge };
}

/** A soft bed of shaped noise: seeded white noise (never Math.random) through one filter per voice. */
function bedNoise(ctx, master, seconds, seed, type, frequency, q) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  let state = seed >>> 0;
  for (let i = 0; i < data.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const white = (state / 4294967296) * 2 - 1;
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 2.6;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(master);
  source.start();
  return { source, filter, gain };
}

/** The three ambient voices, started only when a real audio context exists (a user gesture, never headless). */
export function createAmbientBed(ctx, master) {
  return {
    surf: bedNoise(ctx, master, 4, 0x51f3a2, 'lowpass', 420, 0.7),
    rustle: bedNoise(ctx, master, 4, 0x9e3779, 'bandpass', 2400, 0.4),
    moan: bedNoise(ctx, master, 4, 0x2b7e1c, 'lowpass', 180, 0.8),
    swellPhase: 0,
  };
}

/** Ease the bed toward the mix this place and hour ask for, with the surf breathing on a slow swell. */
export function updateAmbientBed(bed, world, x, y, isNight, dt, ctxTime = 0) {
  const surf = surfLevel(world, x, y);
  const voices = windVoices(world, x, y);
  const swell = 0.72 + 0.28 * Math.sin(ctxTime * 0.5 + bed.swellPhase);
  const k = Math.min(1, dt * 1.6);
  const ease = (node, target) => {
    node.gain.value += (target - node.gain.value) * k;
  };
  ease(bed.surf.gain, AMBIENT.surfGain * surf * swell);
  ease(bed.rustle.gain, AMBIENT.rustleGain * voices.rustle * (0.8 + 0.4 * swell));
  ease(bed.moan.gain, AMBIENT.moanGain * voices.moan * (isNight ? 1.5 : 1));
}
