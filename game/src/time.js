// time.js — the Vale's clock. A deterministic day/night cycle: the hour advances with game time only, and
// lightParams turns an hour into the darkness, tint and phase every render and vehicle module needs.
import { CLOCK } from './constants.js';

// Hour → darkness, piecewise linear. Night bottoms out at 0.8; the day is clear; dusk and dawn ramp.
const DARKNESS_CURVE = [[0, 0.8], [4.5, 0.8], [7, 0], [18, 0], [20.5, 0.7], [22, 0.8], [24, 0.8]];

export function createTime(hour = CLOCK.startHour) {
  return { hour, day: 1, elapsed: 0 };
}

export function advanceTime(time, dt) {
  time.elapsed += dt;
  time.hour += dt * CLOCK.hoursPerSecond;
  while (time.hour >= 24) {
    time.hour -= 24;
    time.day += 1;
  }
}

export function setHour(time, hour) {
  time.hour = ((hour % 24) + 24) % 24;
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function piecewise(points, h) {
  for (let i = 0; i < points.length - 1; i++) {
    const [h0, v0] = points[i];
    const [h1, v1] = points[i + 1];
    if (h >= h0 && h <= h1) return h1 === h0 ? v1 : v0 + ((h - h0) / (h1 - h0)) * (v1 - v0);
  }
  return points[points.length - 1][1];
}

function bell(x, centre, width) {
  const d = (x - centre) / width;
  return Math.exp(-d * d);
}

/** What the hour does to the light: darkness 0..0.8, a screen tint, the phase name and the next change. */
export function lightParams(hour) {
  const darkness = piecewise(DARKNESS_CURVE, hour);
  const dusk = bell(hour, 18.6, 1.3);
  const dawn = bell(hour, 6, 1.1);
  const tint = {
    r: 255 * dusk + 210 * dawn,
    g: 128 * dusk + 150 * dawn,
    b: 48 * dusk + 170 * dawn,
    a: 0.22 * Math.max(dusk, dawn),
  };
  let phase = 'day';
  if (darkness > 0.6) phase = 'night';
  else if (darkness > 0.04) phase = hour > 12 ? 'dusk' : 'dawn';
  const isNight = darkness > 0.3;
  let nextLabel;
  let nextHours;
  if (hour < 4.5) {
    nextLabel = 'dawn';
    nextHours = 5.5 - hour;
  } else if (hour < 7) {
    nextLabel = 'sunrise';
    nextHours = 7 - hour;
  } else if (hour < 18) {
    nextLabel = 'dusk';
    nextHours = 18 - hour;
  } else if (hour < 20.5) {
    nextLabel = 'nightfall';
    nextHours = 20.5 - hour;
  } else {
    nextLabel = 'dawn';
    nextHours = 24 - hour + 5.5;
  }
  return { darkness, tint, phase, isNight, label: clockLabel(hour), nextLabel, nextHours };
}
