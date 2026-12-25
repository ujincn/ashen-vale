// audio.js — every sound in the Vale is synthesised with WebAudio at run time: no audio files. Footsteps, the
// pickup's engine and horn, the bell, the wind at night, the chimes when a task completes; the region's ambient
// bed (surf, forest rustle, ridge moan) lives in ambient-audio.js and hangs off this module.
import { createAmbientBed, updateAmbientBed } from './ambient-audio.js';

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    engine: null,
    wind: null,
    ambient: null,
    hum: null,
    ready: false,
    stepSide: 0,
  };
  return audio;
}

function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  let seed = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) {
    // Seeded white noise (never Math.random), shaped into a soft rumble.
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const white = (seed / 4294967296) * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** Start the context on the first gesture; safe to call repeatedly. */
export function initAudio(audio) {
  if (audio.ready) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  audio.ctx = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(ctx.destination);

  const engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 42;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 220;
  const engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc.connect(engineFilter).connect(engineGain).connect(audio.master);
  engineOsc.start();
  audio.engine = { osc: engineOsc, gain: engineGain, filter: engineFilter };

  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuffer(ctx, 3);
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 500;
  windFilter.Q.value = 0.6;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;
  wind.connect(windFilter).connect(windGain).connect(audio.master);
  wind.start();
  audio.wind = { gain: windGain, filter: windFilter };
  // The region's ambient bed; if a context can't be built the game stays silent, never broken.
  try {
    audio.ambient = createAmbientBed(ctx, audio.master);
  } catch {
    audio.ambient = null;
  }
  audio.ready = true;
}

function tone(audio, freq, start, duration, type = 'triangle', volume = 0.25, slide = 0) {
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(audio.master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function thump(audio, start, freq, duration, volume) {
  const ctx = audio.ctx;
  const buffer = noiseBuffer(ctx, duration + 0.05);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  src.connect(filter).connect(gain).connect(audio.master);
  src.start(start);
}

/** Play a named sound: step, splash, door, pickup, objective, quest, bell, horn, click, skid, crash, waystone. */
export function playSound(audio, name) {
  if (!audio.ready) return;
  const ctx = audio.ctx;
  if (ctx.state === 'suspended') ctx.resume();
  const now = ctx.currentTime + 0.01;
  switch (name) {
    case 'step':
      thump(audio, now, audio.stepSide ? 900 : 700, 0.08, 0.12);
      audio.stepSide ^= 1;
      break;
    case 'splash':
      thump(audio, now, 2400, 0.18, 0.14);
      break;
    case 'door':
      tone(audio, 140, now, 0.18, 'square', 0.12, -40);
      thump(audio, now, 400, 0.12, 0.18);
      break;
    case 'pickup':
      tone(audio, 660, now, 0.12, 'triangle', 0.2);
      tone(audio, 990, now + 0.1, 0.18, 'triangle', 0.2);
      break;
    case 'objective':
      tone(audio, 523, now, 0.14, 'triangle', 0.22);
      tone(audio, 784, now + 0.12, 0.22, 'triangle', 0.22);
      break;
    case 'quest':
      [523, 659, 784, 1046].forEach((f, i) => tone(audio, f, now + i * 0.11, 0.3, 'triangle', 0.22));
      break;
    case 'all':
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(audio, f, now + i * 0.1, 0.5, 'triangle', 0.2));
      break;
    case 'bell':
      tone(audio, 440, now, 1.8, 'sine', 0.3);
      tone(audio, 880, now, 1.2, 'sine', 0.12);
      tone(audio, 1320, now, 0.6, 'sine', 0.05);
      break;
    case 'horn':
      tone(audio, 311, now, 0.45, 'sawtooth', 0.12);
      tone(audio, 392, now, 0.45, 'sawtooth', 0.12);
      break;
    case 'click':
      tone(audio, 1200, now, 0.05, 'square', 0.06);
      break;
    case 'skid':
      thump(audio, now, 1800, 0.25, 0.1);
      break;
    case 'crash':
      thump(audio, now, 220, 0.4, 0.45);
      tone(audio, 90, now, 0.25, 'square', 0.14, -50);
      break;
    case 'waystone':
      [880, 1174, 1568].forEach((f, i) => tone(audio, f, now + i * 0.09, 0.45, 'sine', 0.18));
      break;
    case 'engine-start':
      thump(audio, now, 300, 0.3, 0.3);
      tone(audio, 60, now, 0.5, 'sawtooth', 0.1, 40);
      break;
    default:
      break;
  }
}

/** Continuous beds: engine pitch and volume from the truck, wind from the hour, the ambient mix from where you
 * stand. Takes the whole state so the ambient bed can follow the walker across regions. */
export function updateAudio(audio, state, light, dt) {
  if (!audio.ready) return;
  const truck = state.truck;
  const engine = audio.engine;
  const targetGain = truck.occupied ? 0.08 + 0.1 * Math.min(1, Math.abs(truck.speed) / 300) : 0;
  engine.gain.gain.value += (targetGain - engine.gain.gain.value) * Math.min(1, dt * 8);
  engine.osc.frequency.value = 38 + Math.abs(truck.speed) * 0.22 + (truck.throttle ? 6 : 0);
  engine.filter.frequency.value = 200 + Math.abs(truck.speed) * 1.4;
  const windTarget = light.isNight ? 0.07 + 0.03 * Math.sin(audio.ctx.currentTime * 0.7) : 0.015;
  audio.wind.gain.gain.value += (windTarget - audio.wind.gain.gain.value) * Math.min(1, dt * 2);
  audio.wind.filter.frequency.value = 420 + 160 * Math.sin(audio.ctx.currentTime * 0.3);
  if (audio.ambient) {
    updateAmbientBed(audio.ambient, state.world, state.player.x, state.player.y, light.isNight, dt, audio.ctx.currentTime);
  }
}
