// render-hud.js — what the player reads: the quest tracker (with region, landmarks, waystones and elevation), the
// compass strip, the minimap, the clock and mode panel, the interaction prompt, the controls hint, the off-screen
// objective arrow, the route chevrons on the ground, the big map (parchment, relief, landmarks, waystones, route,
// waypoint), the journal, the discovery and region toasts, the dialogue panel, the completion banner and the haze.
import { COLORS, FONT, REGIONS, WAYSTONE } from './constants.js';
import { regionAt, elevationAt } from './world.js';
import { trackerText, currentQuest, currentObjective, isChainComplete, QUESTS, OBJECTIVES, TASK_COUNT } from './quests.js';
import { objectivePosition } from './quest-data.js';
import { bearingLabel } from './map.js';
import { truckKmh } from './vehicles.js';
import { mulberry32 } from './random.js';
import { drawMinimapWaystones } from './minimap-markers.js';

export const METERS_PER_UNIT = 0.5;
const MAP_SIZE = 520;
const MAP_PANEL = { w: 760, h: 620 };
const MINIMAP = 176;

export function distanceLabel(units) {
  const m = units * METERS_PER_UNIT;
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

// ---- drawing helpers ---------------------------------------------------------------------------------------------

export function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = COLORS.panel;
  rrect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function label(ctx, str, x, y, size, color, opts = {}) {
  ctx.font = `${opts.weight ?? '400'} ${size}px ${opts.font ?? FONT.ui}`;
  ctx.fillStyle = color;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.spacing !== undefined) ctx.letterSpacing = `${opts.spacing}px`;
  // A halo of parchment behind map lettering keeps it readable over any ground.
  if (opts.halo) {
    ctx.strokeStyle = opts.halo;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillText(str, x, y);
  ctx.letterSpacing = '0px';
}

function setFont(ctx, size, weight = '400', font = FONT.ui) {
  ctx.font = `${weight} ${size}px ${font}`;
}

/** A filled disc with an optional outline. */
function disc(ctx, x, y, r, fill, stroke = null, width = 1.2) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

/** A filled polygon. */
function tri(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function wrap(ctx, str, maxW) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function keycap(ctx, k, x, y) {
  ctx.fillStyle = COLORS.keycap;
  rrect(ctx, x, y, 24, 24, 5);
  ctx.fill();
  label(ctx, k, x + 12, y + 17.5, 14, '#2a2420', { weight: '700', align: 'center' });
  return 24;
}

/** A landmark glyph, drawn with paths so it reads at any size. */
export function drawIcon(ctx, kind, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, s * 0.22);
  ctx.lineCap = 'round';
  switch (kind) {
    case 'lighthouse':
      ctx.beginPath();
      ctx.moveTo(x - s * 0.5, y + s * 0.8);
      ctx.lineTo(x - s * 0.3, y - s * 0.5);
      ctx.lineTo(x + s * 0.3, y - s * 0.5);
      ctx.lineTo(x + s * 0.5, y + s * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y - s * 0.75, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'windmill':
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'observatory':
      ctx.beginPath();
      ctx.arc(x, y + s * 0.3, s * 0.8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - s, y + s * 0.3, s * 2, s * 0.35);
      break;
    case 'colossus':
      ctx.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 1.1);
      ctx.beginPath();
      ctx.arc(x, y - s * 0.6, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + s * 0.45, y - s * 0.9, s * 0.18, s * 1.7);
      break;
    case 'crater':
      ctx.beginPath();
      ctx.arc(x, y, s * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'bridge':
      ctx.beginPath();
      ctx.arc(x, y + s * 0.3, s, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.fillRect(x - s, y + s * 0.3, s * 0.22, s * 0.6);
      ctx.fillRect(x + s * 0.78, y + s * 0.3, s * 0.22, s * 0.6);
      break;
    case 'quarry':
      ctx.fillRect(x - s, y, s * 2, s * 0.5);
      ctx.fillRect(x - s * 0.6, y - s * 0.45, s * 1.2, s * 0.45);
      ctx.fillRect(x - s * 0.25, y - s * 0.85, s * 0.5, s * 0.4);
      break;
    case 'chapel':
      ctx.fillRect(x - s * 0.6, y - s * 0.1, s * 1.2, s * 0.9);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.7, y - s * 0.1);
      ctx.lineTo(x, y - s * 0.8);
      ctx.lineTo(x + s * 0.7, y - s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - s * 0.08, y - s * 1.25, s * 0.16, s * 0.5);
      ctx.fillRect(x - s * 0.3, y - s * 1.1, s * 0.6, s * 0.16);
      break;
    case 'pier':
      ctx.fillRect(x - s * 1.2, y + s * 0.3, s * 1.4, s * 0.3);
      for (const dx of [-1.1, -0.6, -0.1]) ctx.fillRect(x + dx * s, y + s * 0.3, s * 0.16, s * 0.6);
      ctx.beginPath();
      ctx.moveTo(x + s * 0.3, y + s * 0.1);
      ctx.lineTo(x + s * 1.2, y + s * 0.1);
      ctx.lineTo(x + s, y + s * 0.5);
      ctx.lineTo(x + s * 0.5, y + s * 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    case 'lookout':
      ctx.beginPath();
      ctx.moveTo(x - s * 0.7, y + s * 0.9);
      ctx.lineTo(x - s * 0.3, y - s * 0.3);
      ctx.moveTo(x + s * 0.7, y + s * 0.9);
      ctx.lineTo(x + s * 0.3, y - s * 0.3);
      ctx.stroke();
      ctx.fillRect(x - s * 0.8, y - s * 0.45, s * 1.6, s * 0.22);
      ctx.fillRect(x - s * 0.5, y - s, s, s * 0.55);
      break;
    case 'springs':
      ctx.beginPath();
      ctx.arc(x - s * 0.45, y + s * 0.35, s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + s * 0.5, y + s * 0.3, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - s * 0.8, y - s * 0.5, s * 0.18, s * 0.9);
      ctx.fillRect(x + s * 0.62, y - s * 0.5, s * 0.18, s * 0.9);
      ctx.fillRect(x - s, y - s * 0.68, s * 2, s * 0.2);
      break;
    case 'farm':
      ctx.beginPath();
      ctx.moveTo(x - s, y + s * 0.8);
      ctx.lineTo(x - s, y - s * 0.1);
      ctx.lineTo(x, y - s * 0.8);
      ctx.lineTo(x + s, y - s * 0.1);
      ctx.lineTo(x + s, y + s * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'vista':
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.quadraticCurveTo(x, y - s * 0.9, x + s, y);
      ctx.quadraticCurveTo(x, y + s * 0.9, x - s, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(x, y, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
  }
}

/** Where the HUD centres things when a panel covers part of the screen. */
export function hudCenterX(state, view) {
  if (state.mapOpen) return (view.w - MAP_PANEL.w - 32) / 2;
  if (state.journalOpen) return (32 + 560 + view.w) / 2;
  return view.w / 2;
}

// ---- compass, toasts, dialogue ------------------------------------------------------------------------------------

const COMPASS_POINTS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export const COMPASS_HALF = Math.PI * 0.42;

/** Where a bearing sits on a heading-up compass: −1 at its left edge, 1 at its right, null when outside it. */
export function compassOffset(bearing, heading) {
  const off = Math.atan2(Math.sin(bearing - heading), Math.cos(bearing - heading));
  return Math.abs(off) <= COMPASS_HALF ? off / COMPASS_HALF : null;
}

/** The strip along the top: the eight points about the way you face, every landmark and sleeping waystone in
 * view of it, and the gold diamond of the current target. */
export function drawCompass(ctx, state, view) {
  if (state.mapOpen || state.journalOpen) return;
  const w = 352;
  const h = 48;
  const cx = view.w / 2 + 30;
  const x0 = cx - w / 2;
  const y0 = 10;
  const heading = state.player.mode === 'truck' ? state.truck.heading : state.player.heading;
  const px = state.player.x;
  const py = state.player.y;
  panel(ctx, x0, y0, w, h, 15);
  for (let i = 0; i < 16; i++) {
    const at = compassOffset((i * Math.PI) / 8, heading);
    if (at === null) continue;
    const x = cx + at * (w / 2 - 16);
    const major = i % 2 === 0;
    ctx.fillStyle = major ? COLORS.text : 'rgba(244,234,212,0.45)';
    ctx.fillRect(x - 0.75, y0 + 18, major ? 1.5 : 1, major ? 6 : 4);
    if (major) label(ctx, COMPASS_POINTS[i / 2], x, y0 + 14, 12, i === 12 ? COLORS.accent : COLORS.text, { weight: '700', align: 'center' });
  }
  const marks = [];
  for (const l of state.world.landmarks) {
    const known = state.discovered.has(l.id);
    if (known || Math.hypot(l.x - px, l.y - py) < 760) marks.push({ angle: Math.atan2(l.y - py, l.x - px), icon: l.icon, known });
  }
  for (const s of state.world.waystones) {
    if (!state.waystones.has(s.id)) marks.push({ angle: Math.atan2(s.y - py, s.x - px), dot: true });
  }
  if (state.vistasOpen) for (const v of state.world.vistas) if (!state.vistas.has(v.id)) marks.push({ angle: Math.atan2(v.y - py, v.x - px), vista: true });
  for (const m of marks) {
    const at = compassOffset(m.angle, heading);
    if (at === null) continue;
    const x = cx + at * (w / 2 - 16);
    if (m.dot) {
      ctx.fillStyle = COLORS.waystone;
      ctx.beginPath();
      ctx.moveTo(x, y0 + 28);
      ctx.lineTo(x + 3.5, y0 + 33);
      ctx.lineTo(x, y0 + 38);
      ctx.lineTo(x - 3.5, y0 + 33);
      ctx.fill();
    } else if (m.vista) drawIcon(ctx, 'vista', x, y0 + 33, 4.5, COLORS.vista);
    else if (m.known) drawIcon(ctx, m.icon, x, y0 + 33, 4.5, COLORS.text);
    else label(ctx, '?', x, y0 + 38, 13, COLORS.locked, { weight: '700', align: 'center' });
  }
  const target = currentTarget(state);
  if (target) {
    const at = compassOffset(Math.atan2(target.y - py, target.x - px), heading);
    if (at !== null) {
      const x = cx + at * (w / 2 - 16);
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(x, y0 + 25);
      ctx.lineTo(x + 5.5, y0 + 33);
      ctx.lineTo(x, y0 + 41);
      ctx.lineTo(x - 5.5, y0 + 33);
      ctx.fill();
      ctx.strokeStyle = '#3a2a12';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(cx - 5, y0 - 1);
  ctx.lineTo(cx + 5, y0 - 1);
  ctx.lineTo(cx, y0 + 6);
  ctx.fill();
  const degrees = Math.round(((heading * 180) / Math.PI + 90 + 360) % 360);
  label(ctx, `${bearingLabel(Math.cos(heading), Math.sin(heading))} ${degrees}°`, x0 + w + 12, y0 + 28, 13, COLORS.accent, { weight: '700' });
}

/** A toast under the compass: a discovery, a waystone awakened, or the region you have just walked into. */
export function drawToast(ctx, state, view) {
  const t = state.toast;
  if (!t || state.mapOpen || state.journalOpen || state.toastTime > 4.6) return;
  const time = state.toastTime;
  const alpha = time < 0.3 ? time / 0.3 : time > 3.9 ? 1 - (time - 3.9) / 0.7 : 1;
  const cx = view.w / 2 + 30;
  // Below the compass, and lower still while the completion banner holds the same band.
  const y = state.banner && state.bannerTime < 4.6 ? 232 : 84;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.fillStyle = 'rgba(24,20,16,0.6)';
  rrect(ctx, cx - 220, y - 20, 440, t.sub ? 96 : 74, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  label(ctx, t.eyebrow, cx, y, 12, COLORS.accent, { weight: '700', align: 'center', spacing: 3 });
  label(ctx, t.title, cx, y + 30, 26, COLORS.text, { weight: '700', align: 'center', font: FONT.map });
  ctx.strokeStyle = 'rgba(255,213,140,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 110, y + 41);
  ctx.lineTo(cx + 110, y + 41);
  ctx.stroke();
  if (t.sub) label(ctx, t.sub, cx, y + 61, 13, COLORS.dim, { align: 'center' });
  ctx.restore();
}

/** Who spoke and what they said, above the interaction prompt. */
export function drawDialogue(ctx, state, view, centerX) {
  const d = state.dialogue;
  if (!d || state.mapOpen || state.dialogueTime > 7) return;
  setFont(ctx, 15);
  const lines = wrap(ctx, d.text, 556).slice(0, 2);
  const w = 600;
  const h = (d.who ? 46 : 22) + lines.length * 20;
  const x = centerX - w / 2;
  // Above the interaction prompt, or above the controls hint when no prompt is showing.
  const y = view.h - 24 - (state.prompt && !state.journalOpen ? 58 : 46) - h;
  panel(ctx, x, y, w, h, 12);
  lines.forEach((l, i) => label(ctx, l, x + 20, y + (d.who ? 44 : 24) + i * 20, 15, COLORS.text));
  if (d.who) label(ctx, d.who, x + 20, y + 23, 12, COLORS.accent, { weight: '700', spacing: 2 });
}

// ---- tracker, clock, prompt --------------------------------------------------------------------------------------

function currentTarget(state) {
  if (state.waypoint) return { x: state.waypoint.x, y: state.waypoint.y, label: 'Waypoint' };
  const quest = currentQuest(state.quests);
  if (!quest) return null;
  const objective = currentObjective(state.quests);
  const pos = objectivePosition(state.world, objective);
  return { x: pos.x, y: pos.y, label: pos.label };
}

function nearestLandmarkName(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const l of world.landmarks) {
    const d = Math.hypot(l.x - x, l.y - y);
    if (d < bestD) {
      bestD = d;
      best = l;
    }
  }
  return best ? best.name : '';
}

export function drawQuestTracker(ctx, state, view) {
  const t = trackerText(state.quests);
  const target = currentTarget(state);
  const x = 24;
  const y = 24;
  const w = 416;
  setFont(ctx, 14);
  const lines = wrap(ctx, t.objective, w - 32);
  const h = 58 + lines.length * 18 + 26;
  panel(ctx, x, y, w, h);
  if (isChainComplete(state.quests)) label(ctx, 'ALL TASKS COMPLETE', x + 16, y + 24, 12, COLORS.done, { weight: '700', spacing: 2 });
  else label(ctx, `TASK ${t.index} / ${TASK_COUNT}`, x + 16, y + 24, 12, COLORS.accent, { weight: '700', spacing: 2 });
  label(ctx, t.title, x + 16, y + 48, 20, COLORS.text, { weight: '700' });
  lines.forEach((l, i) => label(ctx, l, x + 16, y + 70 + i * 18, 14, COLORS.dim));
  if (target) {
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    const d = Math.hypot(dx, dy);
    const hint = state.needsFord ? (state.player.mode === 'truck' ? ' · ford on foot: leave the pickup' : ' · ford the river') : '';
    label(ctx, `▸ ${bearingLabel(dx, dy)} · ${distanceLabel(d)}${hint}`, x + 16, y + h - 12, 13, COLORS.accent, { weight: '600' });
    const near = nearestLandmarkName(state.world, state.player.x, state.player.y);
    label(ctx, near, x + w - 16, y + h - 12, 12, COLORS.dim, { align: 'right' });
  }
  let nextY = y + h + 8;
  if (state.waypoint) {
    panel(ctx, x, nextY, w, 44);
    label(ctx, 'WAYPOINT', x + 16, nextY + 18, 11, COLORS.accent, { weight: '700', spacing: 2 });
    const name = nearestLandmarkName(state.world, state.waypoint.x, state.waypoint.y);
    label(ctx, `${name} · ${distanceLabel(Math.hypot(state.waypoint.x - state.player.x, state.waypoint.y - state.player.y))} · Esc clears`, x + 16, nextY + 35, 13, COLORS.text);
    nextY += 52;
  }
  const found = state.discovered.size;
  panel(ctx, x, nextY, w, 30);
  const region = REGIONS.find((r) => r.id === regionAt(state.world, state.player.x, state.player.y));
  const elev = Math.round(elevationAt(state.world, state.player.x, state.player.y));
  const vistas = state.vistasOpen ? ` · ${state.vistas.size}/${state.world.vistas.length} vistas` : '';
  label(ctx, `${region.name.toUpperCase()} · ${found}/${state.world.landmarks.length} landmarks · ${state.waystones.size}/${WAYSTONE.total} waystones${vistas} · ${elev} m`, x + 16, nextY + 20, 11, COLORS.dim, { weight: '600' });
}

export function drawClockPanel(ctx, state, view, light) {
  if (state.journalOpen) return;
  const w = 260;
  const h = 96;
  const x = 24;
  const y = view.h - 24 - h;
  panel(ctx, x, y, w, h);
  label(ctx, light.label, x + 16, y + 38, 28, COLORS.text, { weight: '700' });
  const next = light.nextHours;
  const nh = Math.floor(next);
  const nm = Math.round((next - nh) * 60);
  label(ctx, `Day ${state.time.day} · ${light.phase === 'day' || light.phase === 'dusk' ? light.nextLabel : light.nextLabel} in ${nh ? `${nh}h ` : ''}${nm}m`, x + 16, y + 58, 12, COLORS.dim);
  const driving = state.player.mode === 'truck';
  if (driving) {
    const kmh = truckKmh(state.truck);
    label(ctx, `PICKUP · ${kmh} km/h`, x + 16, y + 82, 14, COLORS.text, { weight: '700' });
    // The speed bar sits at the end of the time row, clear of the speed and lights line.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rrect(ctx, x + 176, y + 50, 68, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = COLORS.accent;
    rrect(ctx, x + 176, y + 50, Math.min(68, (kmh / 135) * 68), 7, 3.5);
    ctx.fill();
    label(ctx, state.truck.lightsOn ? 'lights on' : 'lights off', x + w - 16, y + 82, 12, COLORS.dim, { align: 'right' });
  } else {
    label(ctx, 'ON FOOT · Shift to run', x + 16, y + 82, 14, COLORS.text, { weight: '700' });
    if (state.player.wading) label(ctx, 'wading', x + w - 16, y + 82, 12, '#9fd4e0', { align: 'right' });
  }
}

export function drawPrompt(ctx, state, view, centerX) {
  if (!state.prompt || state.mapOpen || state.journalOpen) return;
  const text = state.prompt.label;
  setFont(ctx, 16, '600');
  const tw = ctx.measureText(text).width;
  const w = tw + 56;
  const x = centerX - w / 2;
  const y = view.h - 24 - 44;
  panel(ctx, x, y, w, 44, 22);
  keycap(ctx, 'E', x + 10, y + 10);
  label(ctx, text, x + 44, y + 29, 16, COLORS.text, { weight: '600' });
}

export function drawControlsHint(ctx, view) {
  const lines = ['WASD / arrows move · Shift run · E interact', 'M map · Tab journal · L lights · H horn · Esc close'];
  lines.forEach((l, i) => label(ctx, l, view.w - 24, view.h - 44 + i * 18, 12, 'rgba(244,234,212,0.55)', { align: 'right' }));
}

export function drawObjectiveArrow(ctx, state, view) {
  const target = currentTarget(state);
  if (!target || state.mapOpen || state.journalOpen) return;
  const cam = state.camera;
  const sx = (target.x - cam.x) * cam.zoom + view.w / 2;
  const sy = (target.y - cam.y) * cam.zoom + view.h / 2;
  const margin = 48;
  if (sx > margin && sx < view.w - margin && sy > margin && sy < view.h - margin) return;
  const cx = view.w / 2;
  const cy = view.h / 2;
  const dx = sx - cx;
  const dy = sy - cy;
  const scale = Math.min((view.w / 2 - margin) / Math.abs(dx || 1e-6), (view.h / 2 - margin) / Math.abs(dy || 1e-6));
  const ax = cx + dx * scale;
  const ay = cy + dy * scale;
  const angle = Math.atan2(dy, dx);
  const pulse = 1 + Math.sin(state.time.elapsed * 5) * 0.08;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(16 * pulse, 0);
  ctx.lineTo(-8 * pulse, -11 * pulse);
  ctx.lineTo(-3 * pulse, 0);
  ctx.lineTo(-8 * pulse, 11 * pulse);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  label(ctx, distanceLabel(Math.hypot(target.x - state.player.x, target.y - state.player.y)), ax, ay + 26, 12, COLORS.accent, { weight: '700', align: 'center' });
}

/** Amber chevrons along the road route ahead of the walker, fading with distance. */
export function drawRouteChevrons(ctx, state) {
  const route = state.routeAhead;
  if (!route || route.length < 2) return;
  const px = state.player.x;
  const py = state.player.y;
  let travelled = 0;
  ctx.fillStyle = COLORS.route;
  for (let i = 0; i < route.length - 1; i++) {
    const a = route[i];
    const b = route[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1) continue;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    for (let d = 70 - (travelled % 70); d < len; d += 70) {
      if (travelled + d < 60) continue;
      const x = a.x + ux * d;
      const y = a.y + uy * d;
      const far = Math.hypot(x - px, y - py);
      const alpha = Math.max(0.25, 0.95 - far / 1100);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(x + ux * 12, y + uy * 12);
      ctx.lineTo(x - ux * 6 - uy * 9, y - uy * 6 + ux * 9);
      ctx.lineTo(x - ux * 1, y - uy * 1);
      ctx.lineTo(x - ux * 6 + uy * 9, y - uy * 6 - ux * 9);
      ctx.closePath();
      ctx.fill();
    }
    travelled += len;
  }
  ctx.globalAlpha = 1;
}

// ---- minimap ------------------------------------------------------------------------------------------------------

export function drawMinimap(ctx, state, view) {
  if (state.mapOpen) return;
  const size = MINIMAP;
  const x = view.w - 24 - size;
  const y = 24;
  const sx = size / state.world.width;
  ctx.save();
  ctx.fillStyle = COLORS.panel;
  rrect(ctx, x - 4, y - 4, size + 8, size + 8, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  rrect(ctx, x, y, size, size, 10);
  ctx.clip();
  ctx.drawImage(state.terrain, 0, 0, state.terrain.width, state.terrain.height, x, y, size, size);
  ctx.fillStyle = 'rgba(12,10,8,0.18)';
  ctx.fillRect(x, y, size, size);
  if (state.routeAhead && state.routeAhead.length > 1) {
    ctx.strokeStyle = COLORS.mapRoute;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    state.routeAhead.forEach((p, i) => (i ? ctx.lineTo(x + p.x * sx, y + p.y * sx) : ctx.moveTo(x + p.x * sx, y + p.y * sx)));
    ctx.stroke();
  }
  for (const l of state.world.landmarks) {
    const known = state.discovered.has(l.id);
    disc(ctx, x + l.x * sx, y + l.y * sx, known ? 3.2 : 2.2, known ? '#f4ead4' : 'rgba(244,234,212,0.4)', known ? '#2a2420' : null, 1);
  }
  const target = currentTarget(state);
  if (target) {
    const pulse = 4 + Math.sin(state.time.elapsed * 4) * 1.5;
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + target.x * sx, y + target.y * sx, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawMinimapWaystones(ctx, state, x, y, sx);
  if (state.waypoint) {
    ctx.fillStyle = COLORS.mapRoute;
    ctx.beginPath();
    ctx.arc(x + state.waypoint.x * sx, y + state.waypoint.y * sx, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const px = x + state.player.x * sx;
  const py = y + state.player.y * sx;
  const heading = state.player.mode === 'truck' ? state.truck.heading : state.player.heading;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1a4fd0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  label(ctx, 'N', x + size / 2, y + 14, 12, COLORS.text, { weight: '700', align: 'center' });
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(x + size / 2, y + 17);
  ctx.lineTo(x + size / 2 - 4, y + 24);
  ctx.lineTo(x + size / 2 + 4, y + 24);
  ctx.closePath();
  ctx.fill();
}

// ---- big map ------------------------------------------------------------------------------------------------------

export function mapGeometry(view) {
  const panel = { x: view.w - MAP_PANEL.w - 32, y: 32, w: MAP_PANEL.w, h: MAP_PANEL.h };
  const map = { x: panel.x + 214, y: panel.y + 56, size: MAP_SIZE };
  return { panel, map };
}

export function mapToWorld(view, mx, my) {
  const { map } = mapGeometry(view);
  if (mx < map.x || my < map.y || mx > map.x + map.size || my > map.y + map.size) return null;
  return { x: ((mx - map.x) / map.size) * 3200, y: ((my - map.y) / map.size) * 3200 };
}

export function buildParchment(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = COLORS.parchment;
  ctx.fillRect(0, 0, size, size);
  const rng = mulberry32(777);
  for (let i = 0; i < 70; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 14 + rng() * 50;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(190,170,120,0.22)');
    g.addColorStop(1, 'rgba(190,170,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

const REGION_LABELS = [
  ['PINE FOREST', 1000, 520],
  ['VOLCANIC RIDGE', 2600, 900],
  ['ASHEN VALE', 1980, 1990],
  ['TIDAL COAST', 700, 2040],
];

export function drawBigMap(ctx, state, view) {
  const { panel: p, map } = mapGeometry(view);
  const s = map.size / 3200;
  panel(ctx, p.x, p.y, p.w, p.h, 14);
  label(ctx, 'ASHEN VALE', p.x + 214, p.y + 38, 26, COLORS.text, { weight: '700', font: FONT.map });
  const world = state.world;
  // The sheet's tally, in two short lines clear of the title: what the Vale holds, all of it walkable.
  label(ctx, `${REGIONS.length} regions · ${world.landmarks.length} landmarks · ${TASK_COUNT} tasks`, p.x + p.w - 20, p.y + 28, 12, COLORS.dim, { align: 'right' });
  label(ctx, `${WAYSTONE.total} waystones · ${state.npcs.length} townsfolk · ${world.vistas.length} vistas`, p.x + p.w - 20, p.y + 44, 12, COLORS.dim, { align: 'right' });
  ctx.save();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(map.x - 0.5, map.y - 0.5, map.size + 1, map.size + 1);
  ctx.beginPath();
  ctx.rect(map.x, map.y, map.size, map.size);
  ctx.clip();
  ctx.drawImage(state.parchment, map.x, map.y, map.size, map.size);
  ctx.globalAlpha = 0.92;
  ctx.drawImage(state.terrain, 0, 0, state.terrain.width, state.terrain.height, map.x, map.y, map.size, map.size);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(232,220,189,0.24)';
  ctx.fillRect(map.x, map.y, map.size, map.size);
  ctx.strokeStyle = 'rgba(74,58,42,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) {
    ctx.moveTo(map.x + (map.size / 4) * i, map.y);
    ctx.lineTo(map.x + (map.size / 4) * i, map.y + map.size);
    ctx.moveTo(map.x, map.y + (map.size / 4) * i);
    ctx.lineTo(map.x + map.size, map.y + (map.size / 4) * i);
  }
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const strokePath = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(map.x + x * s, map.y + y * s) : ctx.moveTo(map.x + x * s, map.y + y * s)));
    ctx.stroke();
  };
  // Roads in ink on a pale casing; the trails, for walkers only, as a fine dotted line.
  for (const [color, width] of [['rgba(232,220,189,0.9)', 4.4], ['rgba(64,48,36,0.88)', 2.1]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const road of world.roads) strokePath(road.points);
  }
  ctx.strokeStyle = 'rgba(64,48,36,0.55)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([2, 3]);
  for (const trail of world.trails) strokePath(trail.points);
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(74,58,42,0.7)';
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  state.world.rail.forEach(([x, y], i) => (i ? ctx.lineTo(map.x + x * s, map.y + y * s) : ctx.moveTo(map.x + x * s, map.y + y * s)));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [name, x, y] of REGION_LABELS) {
    label(ctx, name, map.x + x * s, map.y + y * s, 13, 'rgba(74,58,42,0.62)', { weight: '700', align: 'center', spacing: 2, font: FONT.map });
  }
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = COLORS.mapRoute;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 5]);
    ctx.lineDashOffset = -state.time.elapsed * 12;
    ctx.beginPath();
    state.route.forEach((pt, i) => (i ? ctx.lineTo(map.x + pt.x * s, map.y + pt.y * s) : ctx.moveTo(map.x + pt.x * s, map.y + pt.y * s)));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
  for (const l of world.landmarks) {
    const lx = map.x + l.x * s;
    const ly = map.y + l.y * s;
    if (state.discovered.has(l.id)) {
      disc(ctx, lx, ly, 11, 'rgba(232,220,189,0.95)', COLORS.ink, 1.4);
      drawIcon(ctx, l.icon, lx, ly + 1, 5.5, COLORS.ink);
      const [dx, dy, align] = l.tag ?? [15, 4, 'left'];
      label(ctx, l.name, lx + dx, ly + dy, 13, COLORS.ink, { weight: '700', align, halo: 'rgba(232,220,189,0.92)' });
    } else {
      disc(ctx, lx, ly, 5, 'rgba(120,104,80,0.55)');
      label(ctx, '?', lx, ly + 4, 11, COLORS.parchment, { weight: '700', align: 'center' });
    }
  }
  const target = currentTarget(state);
  if (target) {
    const pulse = 8 + Math.sin(state.time.elapsed * 4) * 2.5;
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(map.x + target.x * s, map.y + target.y * s, pulse, 0, Math.PI * 2);
    ctx.stroke();
    label(ctx, 'TARGET', map.x + target.x * s, map.y + target.y * s - 16, 10, COLORS.mapRoute, { weight: '700', align: 'center', spacing: 1 });
  }
  // Waystones: a teal diamond once awakened, an ink outline while it sleeps.
  ctx.lineWidth = 1.2;
  for (const st of world.waystones) {
    const wx = map.x + st.x * s;
    const wy = map.y + st.y * s;
    const awake = state.waystones.has(st.id);
    ctx.fillStyle = awake ? COLORS.waystone : 'rgba(232,220,189,0.6)';
    ctx.strokeStyle = awake ? '#1f6f66' : 'rgba(74,58,42,0.6)';
    ctx.beginPath();
    ctx.moveTo(wx, wy - 5);
    ctx.lineTo(wx + 5, wy);
    ctx.lineTo(wx, wy + 5);
    ctx.lineTo(wx - 5, wy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Every soul in the Vale, named or walking: a pin for each of the townsfolk.
  for (const npc of state.npcs) disc(ctx, map.x + npc.x * s, map.y + npc.y * s, 2.3, '#2a2420', 'rgba(232,220,189,0.9)', 1);
  // The vistas, once the sixth waystone has opened them: an eye, red until you have stood there.
  if (state.vistasOpen) for (const v of world.vistas) drawIcon(ctx, 'vista', map.x + v.x * s, map.y + v.y * s, 6, state.vistas.has(v.id) ? '#1f6f66' : COLORS.mapRoute);
  if (state.waypoint) {
    const wx = map.x + state.waypoint.x * s;
    const wy = map.y + state.waypoint.y * s;
    ctx.fillStyle = COLORS.mapRoute;
    ctx.beginPath();
    ctx.arc(wx, wy - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wx - 4, wy - 5);
    ctx.lineTo(wx + 4, wy - 5);
    ctx.lineTo(wx, wy + 4);
    ctx.closePath();
    ctx.fill();
    label(ctx, 'WAYPOINT', wx + 10, wy - 2, 10, COLORS.mapRoute, { weight: '700', spacing: 1 });
  }
  const px = map.x + state.player.x * s;
  const py = map.y + state.player.y * s;
  const heading = state.player.mode === 'truck' ? state.truck.heading : state.player.heading;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(heading);
  ctx.fillStyle = '#1a4fd0';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Compass rose.
  const cx = map.x + map.size - 42;
  const cy = map.y + map.size - 42;
  disc(ctx, cx, cy, 30, 'rgba(232,220,189,0.85)', COLORS.ink);
  tri(ctx, [[cx, cy - 24], [cx - 6, cy], [cx + 6, cy]], COLORS.ink);
  tri(ctx, [[cx, cy + 24], [cx - 6, cy], [cx + 6, cy]], 'rgba(74,58,42,0.45)');
  label(ctx, 'N', cx, cy - 28, 12, COLORS.ink, { weight: '700', align: 'center', font: FONT.map });
  // Legend column.
  const lx = p.x + 20;
  let ly = p.y + 78;
  label(ctx, 'REGIONS', lx, ly, 11, COLORS.accent, { weight: '700', spacing: 2 });
  ly += 16;
  for (const [name, color] of [['Tidal Coast', '#7e9886'], ['Pine Forest', '#4e6e44'], ['Volcanic Ridge', '#a2724c'], ['Ashen Vale', '#a69c76']]) {
    ctx.fillStyle = color;
    ctx.fillRect(lx, ly - 9, 14, 12);
    ctx.strokeStyle = 'rgba(255,213,140,0.4)';
    ctx.strokeRect(lx - 0.5, ly - 9.5, 15, 13);
    label(ctx, name, lx + 22, ly + 2, 13, COLORS.text);
    ly += 20;
  }
  ly += 10;
  label(ctx, `LANDMARKS ${state.discovered.size} / ${world.landmarks.length}`, lx, ly, 11, COLORS.accent, { weight: '700', spacing: 2 });
  ly += 16;
  for (const l of world.landmarks) {
    if (state.discovered.has(l.id)) {
      disc(ctx, lx + 7, ly - 3, 7, COLORS.parchment);
      drawIcon(ctx, l.icon, lx + 7, ly - 2, 4, COLORS.ink);
      label(ctx, l.name, lx + 20, ly + 1, 12, COLORS.text);
    } else {
      label(ctx, '?  unknown', lx + 1, ly + 1, 12, COLORS.locked);
    }
    ly += 17;
  }
  ly += 12;
  label(ctx, 'ROUTE', lx, ly, 11, COLORS.accent, { weight: '700', spacing: 2 });
  ly += 16;
  ctx.strokeStyle = COLORS.mapRoute;
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lx, ly - 4);
  ctx.lineTo(lx + 24, ly - 4);
  ctx.stroke();
  ctx.setLineDash([]);
  const routeM = state.routeLength ?? 0;
  label(ctx, state.route ? `${distanceLabel(routeM)} by road` : 'no route', lx + 32, ly, 12, COLORS.text);
  ly += 22;
  ctx.fillStyle = COLORS.waystone;
  ctx.strokeStyle = '#1f6f66';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(lx + 6, ly - 11);
  ctx.lineTo(lx + 11, ly - 6);
  ctx.lineTo(lx + 6, ly - 1);
  ctx.lineTo(lx + 1, ly - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  label(ctx, `${state.waystones.size} / ${WAYSTONE.total} waystones`, lx + 20, ly - 2, 12, COLORS.text);
  label(ctx, state.vistasOpen ? `${state.vistas.size} / ${world.vistas.length} vistas opened` : 'Walk to a grey stone to wake it; six open the vistas', lx, ly + 14, 11, COLORS.dim);
  ly += 32;
  disc(ctx, lx + 7, ly - 5, 3.2, '#2a2420', 'rgba(232,220,189,0.9)', 1);
  label(ctx, `${state.npcs.length} townsfolk · talk to them`, lx + 20, ly - 1, 12, COLORS.text);
  ly += 24;
  label(ctx, state.player.mode === 'truck' ? 'Truck: roads only, use the bridges' : 'On foot: trails and fords are open', lx, ly, 11, COLORS.dim);
  label(ctx, 'Click the map to set a waypoint · Esc clears it · M closes', p.x + 214, p.y + p.h - 14, 12, COLORS.dim);
}

// ---- journal and banner ------------------------------------------------------------------------------------------

export function drawJournal(ctx, state, view, light) {
  const x = 32;
  const y = 90;
  const w = 560;
  const h = view.h - 90 - 32;
  panel(ctx, x, y, w, h, 14);
  label(ctx, 'JOURNAL', x + 20, y + 34, 14, COLORS.accent, { weight: '700', spacing: 3 });
  label(ctx, `Day ${state.time.day} · ${light.label} · ${state.quests.completed} of ${TASK_COUNT} tasks complete`, x + w - 20, y + 34, 12, COLORS.dim, { align: 'right' });
  let ry = y + 64;
  QUESTS.forEach((q, i) => {
    const status = state.quests.status[i];
    const active = status === 'active';
    if (active) {
      ctx.fillStyle = 'rgba(255,181,71,0.12)';
      rrect(ctx, x + 12, ry - 18, w - 24, 44, 8);
      ctx.fill();
    }
    ctx.strokeStyle = status === 'done' ? COLORS.done : active ? COLORS.active : COLORS.locked;
    ctx.fillStyle = status === 'done' ? COLORS.done : 'transparent';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + 36, ry, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (status === 'done') {
      ctx.strokeStyle = '#1a2416';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 31, ry);
      ctx.lineTo(x + 35, ry + 4);
      ctx.lineTo(x + 42, ry - 4);
      ctx.stroke();
    } else if (active) {
      ctx.fillStyle = COLORS.active;
      ctx.beginPath();
      ctx.moveTo(x + 33, ry - 5);
      ctx.lineTo(x + 41, ry);
      ctx.lineTo(x + 33, ry + 5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = COLORS.locked;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 32, ry - 2, 8, 7);
      ctx.beginPath();
      ctx.arc(x + 36, ry - 2, 3, Math.PI, 0);
      ctx.stroke();
    }
    label(ctx, `${i + 1}.`, x + 56, ry + 4, 13, active ? COLORS.active : COLORS.dim, { weight: '700' });
    label(ctx, q.title, x + 78, ry + 4, 15, status === 'locked' ? COLORS.locked : COLORS.text, { weight: '700' });
    setFont(ctx, 12);
    const objective = state.quests.step < OBJECTIVES.length && state.quests.step >= 0 && objectiveForQuest(state, i);
    const lines = wrap(ctx, objective, w - 110);
    lines.slice(0, 1).forEach((l) => label(ctx, l, x + 78, ry + 18, 12, status === 'locked' ? 'rgba(122,110,92,0.7)' : COLORS.dim));
    ry += 46;
  });
  ry += 6;
  ctx.strokeStyle = 'rgba(255,213,140,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, ry);
  ctx.lineTo(x + w - 20, ry);
  ctx.stroke();
  ry += 24;
  label(ctx, 'LOG', x + 20, ry, 12, COLORS.accent, { weight: '700', spacing: 2 });
  ry += 10;
  setFont(ctx, 12);
  const recent = state.quests.log.slice(-6);
  const maxY = y + h - 36;
  let overflow = false;
  for (const line of recent) {
    if (overflow) break;
    for (const l of wrap(ctx, line, w - 40)) {
      if (ry + 14 > maxY) {
        overflow = true;
        break;
      }
      label(ctx, `· ${l}`, x + 20, ry + 14, 12, COLORS.dim);
      ry += 15;
    }
  }
  const vistas = state.vistasOpen ? ` · Vistas ${state.vistas.size} / ${state.world.vistas.length}` : '';
  label(ctx, `Landmarks ${state.discovered.size} / ${state.world.landmarks.length} · Waystones ${state.waystones.size} / ${WAYSTONE.total}${vistas}`, x + 20, y + h - 14, 11, COLORS.dim);
}

function objectiveForQuest(state, questIndex) {
  const objective = currentObjective(state.quests);
  if (objective && objective.quest === questIndex) return objective.objective;
  if (state.quests.status[questIndex] === 'done') return 'Complete.';
  const first = OBJECTIVES.find((o) => o.quest === questIndex);
  return first ? first.objective : '';
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function drawBanner(ctx, state, view, centerX) {
  if (!state.banner) return;
  const t = state.bannerTime;
  if (t > 4.6) return;
  const slide = t < 0.45 ? (1 - easeOut(t / 0.45)) * -130 : 0;
  const alpha = t > 3.9 ? Math.max(0, 1 - (t - 3.9) / 0.7) : 1;
  // Clear of the quest tracker on the left (which ends at 440), or of the journal when that is open.
  const w = state.journalOpen ? 460 : 400;
  const h = 104;
  const cx = state.journalOpen ? (592 + 1076) / 2 : centerX;
  const x = cx - w / 2;
  // With the journal open there is no compass above it, so the banner rides at the very top.
  const y = (state.journalOpen ? 24 : 110) + slide;
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, x, y, w, h, 14);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(x + 24, y + 22, 3, h - 44);
  const all = state.banner.kind === 'all-complete';
  const milestone = state.banner.kind === 'vistas' || state.banner.kind === 'waystones';
  label(ctx, all ? 'ALL TASKS COMPLETE' : milestone ? `WAYSTONES · ${state.banner.kind === 'vistas' ? WAYSTONE.vistasAt : WAYSTONE.total} / ${WAYSTONE.total}` : 'TASK COMPLETE', x + 40, y + 36, 12, COLORS.accent, { weight: '700', spacing: 3 });
  label(ctx, state.banner.title, x + 40, y + 66, 26, COLORS.text, { weight: '700', font: FONT.map });
  label(ctx, all ? 'The Vale is yours to roam.' : state.banner.text ?? `Task ${state.banner.quest + 1} of ${TASK_COUNT} · ${state.banner.next ? `Next: ${state.banner.next.title}` : ''}`, x + 40, y + 88, 12, COLORS.dim);
  ctx.restore();
}

export function drawVignette(ctx, view, light) {
  const r = Math.hypot(view.w, view.h) / 2;
  const g = ctx.createRadialGradient(view.w / 2, view.h / 2, r * 0.45, view.w / 2, view.h / 2, r);
  const warm = light.isNight ? '8,10,24' : '255,236,200';
  const a = light.isNight ? 0.22 : 0.14;
  g.addColorStop(0, `rgba(${warm},0)`);
  g.addColorStop(1, `rgba(${warm},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
}
