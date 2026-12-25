// render-actors.js — the people and the pickup: the cloaked traveler on foot (with a walk cycle, a hood and a
// lantern at night), the quarry pickup (rotated top-down with cab, bed, wheels, headlights and brake lights), and
// the townsfolk in their own hats and coats, holding what they hold, with a quest marker over the one to see.
import { TRUCK } from './constants.js';
import { OUTFITS } from './townsfolk.js';

const TAU = Math.PI * 2;

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function rrect(ctx, x, y, w, h, r) {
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
  ctx.fill();
}

function stroke(ctx, x0, y0, x1, y1, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function shadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.fillStyle = `rgba(14,18,14,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

/** The upper half of an ellipse, filled: a hat crown. */
function dome(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
}

export function drawPlayer(ctx, player, light) {
  const { x, y } = player;
  const f = player.facing;
  const step = player.moving ? Math.sin(player.anim * TAU) : 0;
  shadow(ctx, x + 3, y + 2, 11, 5);
  if (player.wading) {
    ctx.strokeStyle = 'rgba(220,240,245,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 12 + Math.sin(player.anim * 6) * 2, 6, 0, 0, TAU);
    ctx.stroke();
  }
  if (!player.wading) {
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(x - 6 + step * 3, y - 10, 5, 10);
    ctx.fillRect(x + 1 - step * 3, y - 10, 5, 10);
  }
  ctx.fillStyle = '#6a4a32';
  rrect(ctx, x - f * 13 - 4, y - 28, 8, 13, 2);
  ctx.fillStyle = '#2f7f7a';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 7);
  ctx.quadraticCurveTo(x - 11, y - 22, x - 7, y - 30);
  ctx.lineTo(x + 7, y - 30);
  ctx.quadraticCurveTo(x + 11, y - 22, x + 10, y - 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#256b66';
  ctx.beginPath();
  ctx.moveTo(x + (f > 0 ? 2 : -10), y - 7);
  ctx.quadraticCurveTo(x + (f > 0 ? 11 : -11), y - 22, x + (f > 0 ? 7 : -7), y - 30);
  ctx.lineTo(x + (f > 0 ? 7 : -7), y - 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(x - 9, y - 17, 18, 2.5);
  ctx.fillStyle = '#e8c09c';
  circle(ctx, x + f * 1.5, y - 37, 7);
  ctx.fillStyle = '#1f5a56';
  ctx.beginPath();
  ctx.arc(x + f * 1.5, y - 38, 8.2, Math.PI * 0.95, Math.PI * 2.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1a12';
  circle(ctx, x + f * 4.5, y - 36.5, 1.2);
  if (light.isNight) {
    ctx.fillStyle = '#ffd36b';
    circle(ctx, x - f * 11, y - 19, 2.4);
    ctx.fillStyle = 'rgba(255,211,107,0.3)';
    circle(ctx, x - f * 11, y - 19, 7);
  }
}

export function drawTruck(ctx, truck, light) {
  const L = TRUCK.length;
  const W = TRUCK.width;
  ctx.save();
  ctx.translate(truck.x, truck.y);
  ctx.rotate(truck.heading);
  ctx.fillStyle = 'rgba(10,12,16,0.35)';
  rrect(ctx, -L / 2 + 3, -W / 2 + 7, L, W, 6);
  ctx.fillStyle = '#26221f';
  ctx.fillRect(-L / 2 + 10, -W / 2 - 3, 14, 5);
  ctx.fillRect(-L / 2 + 10, W / 2 - 2, 14, 5);
  ctx.fillRect(L / 2 - 24, -W / 2 - 3, 14, 5);
  ctx.fillRect(L / 2 - 24, W / 2 - 2, 14, 5);
  ctx.fillStyle = '#a83e28';
  rrect(ctx, -L / 2, -W / 2 + 2, L, W - 4, 4);
  ctx.fillStyle = '#c84b31';
  rrect(ctx, -L / 2, -W / 2 + 2, L, W - 11, 4);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(-L / 2 - 2, -W / 2 + 3, 3, W - 6);
  ctx.fillRect(L / 2 - 1, -W / 2 + 3, 3, W - 6);
  ctx.fillStyle = '#5a2a20';
  rrect(ctx, -L / 2 + 34, -W / 2 + 5, L - 38, W - 14, 2);
  ctx.strokeStyle = '#b5452c';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-L / 2 + 34, -W / 2 + 5, L - 38, W - 14);
  ctx.fillStyle = '#26221f';
  circle(ctx, L / 2 - 12, 0, 6);
  ctx.fillStyle = '#8c8478';
  circle(ctx, L / 2 - 12, 0, 2.5);
  ctx.fillStyle = '#d95a3c';
  rrect(ctx, -L / 2 + 12, -W / 2 + 4, 18, W - 12, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rrect(ctx, -L / 2 + 14, -W / 2 + 7, 14, W - 18, 2);
  ctx.fillStyle = '#9fc4cc';
  ctx.fillRect(-L / 2 + 13, -W / 2 + 6, 4, W - 16);
  ctx.fillRect(-L / 2 + 19, -W / 2 + 5, 7, 3);
  ctx.fillRect(-L / 2 + 19, W / 2 - 8, 7, 3);
  ctx.fillStyle = '#d95a3c';
  rrect(ctx, -L / 2 + 2, -W / 2 + 5, 11, W - 10, 2);
  stroke(ctx, -L / 2 + 7, -W / 2 + 7, -L / 2 + 7, W / 2 - 7, 'rgba(0,0,0,0.18)', 1);
  ctx.fillStyle = truck.lightsOn ? '#fff6c8' : '#e4dfd0';
  circle(ctx, -L / 2 + 1.5, -W / 2 + 6, 2.6);
  circle(ctx, -L / 2 + 1.5, W / 2 - 6, 2.6);
  if (truck.lightsOn) {
    ctx.fillStyle = 'rgba(255,246,200,0.35)';
    circle(ctx, -L / 2 + 1.5, -W / 2 + 6, 6);
    circle(ctx, -L / 2 + 1.5, W / 2 - 6, 6);
  }
  ctx.fillStyle = truck.braking ? '#ff3a2a' : '#8a1a12';
  ctx.fillRect(L / 2 - 2, -W / 2 + 4, 2, 4);
  ctx.fillRect(L / 2 - 2, W / 2 - 8, 2, 4);
  ctx.restore();
}

/** The second garment, by hat kind: a cloak, overalls, braces, an oilskin, a veil's scapular, a uniform tunic or a vest. */
function garment(ctx, o, x, y, bob) {
  ctx.fillStyle = o.over;
  switch (o.kind) {
    case 'hood':
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 8 + bob);
      ctx.lineTo(x - 6, y - 30 + bob);
      ctx.lineTo(x + 6, y - 30 + bob);
      ctx.lineTo(x + 8, y - 8 + bob);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cap':
      ctx.fillRect(x - 6, y - 18 + bob, 12, 11);
      ctx.fillRect(x - 4, y - 29 + bob, 8, 12);
      break;
    case 'hard':
      ctx.fillRect(x - 8, y - 28 + bob, 4, 20);
      ctx.fillRect(x + 4, y - 28 + bob, 4, 20);
      ctx.fillRect(x - 8, y - 14 + bob, 16, 3);
      break;
    case 'slicker':
      rrect(ctx, x - 9, y - 24 + bob, 18, 17, 2);
      break;
    case 'veil':
      ctx.fillRect(x - 4, y - 27 + bob, 8, 20);
      break;
    case 'peaked':
      rrect(ctx, x - 9, y - 22 + bob, 18, 15, 2);
      ctx.fillStyle = o.shirt;
      ctx.fillRect(x - 9, y - 13 + bob, 18, 2.5);
      break;
    case 'bald':
      break;
    default:
      ctx.fillRect(x - 8, y - 24 + bob, 4, 17);
      ctx.fillRect(x + 4, y - 24 + bob, 4, 17);
      ctx.fillRect(x - 8, y - 12 + bob, 16, 2);
  }
}

/** The hat, by kind, over a head centred at (x + f, hy). */
function hat(ctx, o, x, f, hy) {
  const hx = x + f;
  ctx.fillStyle = o.hat;
  switch (o.kind) {
    case 'hood':
      ctx.beginPath();
      ctx.arc(hx, hy - 1, 7.6, Math.PI * 0.9, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      break;
    case 'cap':
    case 'peaked':
      dome(ctx, hx, hy - 2, 7, 7);
      ctx.fillRect(hx - 2, hy - 3, f * 9, 2.5);
      if (o.kind === 'peaked') {
        ctx.fillStyle = o.over;
        ctx.fillRect(hx - 7, hy - 3.5, 14, 2.5);
      }
      break;
    case 'hard':
      dome(ctx, hx, hy - 2, 7.4, 7.4);
      ctx.fillRect(hx - 9, hy - 3, 18, 2);
      break;
    case 'straw':
    case 'brim':
      ctx.beginPath();
      ctx.ellipse(hx, hy - 4, o.kind === 'straw' ? 11 : 9.5, 2.2, 0, 0, TAU);
      ctx.fill();
      dome(ctx, hx, hy - 4.5, 6.6, o.kind === 'straw' ? 4.5 : 5.5);
      break;
    case 'flat':
      dome(ctx, hx, hy - 3.5, 7.8, 4);
      ctx.fillRect(hx - 1, hy - 4, f * 5, 1.8);
      break;
    case 'slicker':
      dome(ctx, hx, hy - 2, 7.2, 7.2);
      ctx.beginPath();
      ctx.ellipse(hx - f * 3.5, hy - 3, 6, 2, 0, 0, TAU);
      ctx.fill();
      break;
    case 'veil':
      ctx.beginPath();
      ctx.arc(hx, hy - 1, 8.8, Math.PI * 0.8, Math.PI * 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(x - 10, hy - 3, 3, 13);
      ctx.fillRect(x + 7, hy - 3, 3, 13);
      break;
    default:
      break;
  }
}

/** What they hold: a staff, a book, a rod, a spyglass, a fork, a map, a lamp or a basket. */
function held(ctx, prop, x, y, f, bob, light) {
  const night = light.isNight;
  switch (prop) {
    case 'staff':
      stroke(ctx, x + f * 12, y, x + f * 12, y - 52 + bob, '#6a4a32', 2.5);
      ctx.fillStyle = '#8a8478';
      circle(ctx, x + f * 12, y - 54 + bob, 3.5);
      break;
    case 'book':
      ctx.fillStyle = '#6a4a32';
      ctx.fillRect(x + f * 9 - 4, y - 22 + bob, 8, 6);
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x + f * 9 - 3, y - 21 + bob, 6, 1.2);
      break;
    case 'rod':
      stroke(ctx, x + f * 9, y - 24 + bob, x + f * 32, y - 62 + bob, '#5a4030', 1.5);
      stroke(ctx, x + f * 32, y - 62 + bob, x + f * 34, y + 2, 'rgba(236,240,236,0.55)', 0.8);
      break;
    case 'glass':
      ctx.fillStyle = '#2a2a30';
      rrect(ctx, x + f * 8 - 2, y - 41 + bob, 13, 4.5, 1);
      ctx.fillStyle = '#8c949c';
      ctx.fillRect(f > 0 ? x + 8 + 8 : x - 2 - 3, y - 40.5 + bob, 3, 3.5);
      break;
    case 'fork':
      stroke(ctx, x + f * 12, y, x + f * 12, y - 44 + bob, '#8a7a62', 2);
      for (const dx of [-3, 0, 3]) stroke(ctx, x + f * 12 + dx, y - 44 + bob, x + f * 12 + dx, y - 52 + bob, '#8a7a62', 1.4);
      break;
    case 'map':
      ctx.fillStyle = '#e8dcbd';
      ctx.fillRect(x + f * 7, y - 22 + bob, 13, 4);
      stroke(ctx, x + f * 7 + 2, y - 20 + bob, x + f * 7 + 11, y - 20 + bob, '#b8352a', 0.8);
      break;
    case 'lamp':
      ctx.fillStyle = '#3a3430';
      ctx.fillRect(x + f * 11 - 2.5, y - 21 + bob, 5, 7);
      ctx.fillStyle = night ? '#ffe9a8' : '#d8d2c4';
      ctx.fillRect(x + f * 11 - 1.5, y - 19.5 + bob, 3, 4);
      if (night) {
        ctx.fillStyle = 'rgba(255,233,168,0.28)';
        circle(ctx, x + f * 11, y - 17.5 + bob, 11);
      }
      break;
    case 'basket':
      ctx.fillStyle = '#b89a5a';
      ctx.beginPath();
      ctx.ellipse(x + f * 12, y - 12 + bob, 5.5, 4, 0, 0, TAU);
      ctx.fill();
      break;
    default:
      break;
  }
}

export function drawNpc(ctx, npc, light, time, active) {
  const o = OUTFITS[npc.outfit] ?? OUTFITS.keeper;
  const { x, y } = npc;
  const f = npc.facing ?? -1;
  // Walkers stride; whoever keeps a post only sways a little.
  const walking = !!npc.wanders;
  const bob = walking ? Math.abs(Math.sin(time * 9 + (npc.phase ?? 0))) * -1.2 : Math.sin(time * 2 + x * 0.01);
  const step = walking ? Math.sin(time * 9 + (npc.phase ?? 0)) * 3 : 0;
  shadow(ctx, x + 3, y + 2, 10, 4.5);
  ctx.fillStyle = '#3a2a22';
  ctx.fillRect(x - 6 + step, y - 9, 5, 9);
  ctx.fillRect(x + 1 - step, y - 9, 5, 9);
  ctx.fillStyle = o.shirt;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 7 + bob);
  ctx.quadraticCurveTo(x - 10, y - 22 + bob, x - 6, y - 29 + bob);
  ctx.lineTo(x + 6, y - 29 + bob);
  ctx.quadraticCurveTo(x + 10, y - 22 + bob, x + 9, y - 7 + bob);
  ctx.closePath();
  ctx.fill();
  garment(ctx, o, x, y, bob);
  const hy = y - 36 + bob;
  ctx.fillStyle = '#e8c09c';
  circle(ctx, x + f, hy, 6.5);
  hat(ctx, o, x, f, hy);
  ctx.fillStyle = '#2a1a12';
  circle(ctx, x + f * 3.8, hy + 0.5, 1.1);
  held(ctx, o.prop, x, y, f, bob, light);
  if (active) {
    const by = y - 56 + bob + Math.sin(time * 3) * 3;
    ctx.fillStyle = '#ffd36b';
    ctx.beginPath();
    ctx.moveTo(x, by - 12);
    ctx.lineTo(x + 6, by - 6);
    ctx.lineTo(x, by);
    ctx.lineTo(x - 6, by - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a12';
    ctx.fillRect(x - 1, by - 10, 2, 5);
    ctx.fillRect(x - 1, by - 4, 2, 1.8);
  }
}
