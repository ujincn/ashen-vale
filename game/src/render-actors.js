// render-actors.js — the people and the pickup: the cloaked traveler on foot (with a walk cycle, a hood and a
// lantern at night), the quarry pickup (rotated top-down with cab, bed, wheels, headlights and brake lights), and
// the three named NPCs (the miller, the Keeper, the foreman) with an idle bob and a quest marker.
import { TRUCK } from './constants.js';

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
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

function shadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.fillStyle = `rgba(14,18,14,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayer(ctx, player, light) {
  const { x, y } = player;
  const f = player.facing;
  const step = player.moving ? Math.sin(player.anim * Math.PI * 2) : 0;
  shadow(ctx, x + 3, y + 2, 11, 5);
  if (player.wading) {
    ctx.strokeStyle = 'rgba(220,240,245,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 12 + Math.sin(player.anim * 6) * 2, 6, 0, 0, Math.PI * 2);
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
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-L / 2 + 7, -W / 2 + 7);
  ctx.lineTo(-L / 2 + 7, W / 2 - 7);
  ctx.stroke();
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

const OUTFITS = {
  miller: { shirt: '#e8dcc0', over: '#6a4a32', head: '#5a4a3a', kind: 'cap' },
  keeper: { shirt: '#6f6a60', over: '#4a4640', head: '#4a4640', kind: 'hood' },
  foreman: { shirt: '#3a3a3a', over: '#e08030', head: '#f0c030', kind: 'hard' },
};

export function drawNpc(ctx, npc, light, time, active) {
  const outfit = OUTFITS[npc.outfit] ?? OUTFITS.keeper;
  const { x, y } = npc;
  const bob = Math.sin(time * 2 + x * 0.01) * 1;
  const f = npc.facing ?? -1;
  shadow(ctx, x + 3, y + 2, 10, 4.5);
  ctx.fillStyle = '#3a2a22';
  ctx.fillRect(x - 6, y - 9, 5, 9);
  ctx.fillRect(x + 1, y - 9, 5, 9);
  ctx.fillStyle = outfit.shirt;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 7 + bob);
  ctx.quadraticCurveTo(x - 10, y - 22 + bob, x - 6, y - 29 + bob);
  ctx.lineTo(x + 6, y - 29 + bob);
  ctx.quadraticCurveTo(x + 10, y - 22 + bob, x + 9, y - 7 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = outfit.over;
  if (outfit.kind === 'hood') {
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 8 + bob);
    ctx.lineTo(x - 6, y - 30 + bob);
    ctx.lineTo(x + 6, y - 30 + bob);
    ctx.lineTo(x + 8, y - 8 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x + f * 12, y - 52 + bob, 2.5, 52);
  } else if (outfit.kind === 'cap') {
    ctx.fillRect(x - 6, y - 18 + bob, 12, 11);
    ctx.fillRect(x - 4, y - 29 + bob, 8, 12);
  } else {
    ctx.fillRect(x - 8, y - 28 + bob, 4, 20);
    ctx.fillRect(x + 4, y - 28 + bob, 4, 20);
    ctx.fillRect(x - 8, y - 14 + bob, 16, 3);
  }
  ctx.fillStyle = '#e8c09c';
  circle(ctx, x + f * 1, y - 36 + bob, 6.5);
  ctx.fillStyle = outfit.head;
  if (outfit.kind === 'hood') {
    ctx.beginPath();
    ctx.arc(x + f * 1, y - 37 + bob, 7.6, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.kind === 'cap') {
    ctx.beginPath();
    ctx.arc(x + f * 1, y - 38 + bob, 7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + f * 1 - 2, y - 39 + bob, f * 9, 2.5);
  } else {
    ctx.beginPath();
    ctx.arc(x + f * 1, y - 38 + bob, 7.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + f * 1 - 9, y - 39 + bob, 18, 2);
  }
  ctx.fillStyle = '#2a1a12';
  circle(ctx, x + f * 3.8, y - 35.5 + bob, 1.1);
  if (npc.outfit === 'keeper') {
    ctx.fillStyle = '#8a8478';
    circle(ctx, x + f * 12, y - 54 + bob, 3.5);
  }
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
