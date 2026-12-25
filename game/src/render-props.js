// render-props.js — everything that stands on the ground: pines, oaks, aspens, burnt snags and undergrowth, rocks
// and bushes, the twelve waystones and four vistas, the railway's telegraph poles and signposts, and the twelve
// landmarks drawn as tall silhouettes that read from far off (lighthouse, pier, windmill, lookout, observatory,
// colossus, crater post, bridge ends and signal lamp, springs gate, quarry buildings and crane, farm, chapel). Each part is a drawable sorted by its base y in render.js.
import { LANDMARK_SCALE, ROAD } from './constants.js';

const PINE = [[38, 84, 58], [50, 108, 70], [68, 132, 84]];
const OAK = [[70, 112, 54], [96, 144, 70], [132, 172, 92]];
const ASPEN = [[146, 126, 58], [176, 150, 70], [210, 186, 98]];

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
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

/** A straight stroke with whatever strokeStyle and lineWidth are set. */
function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function tone(c, k) {
  return `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
}

const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

function shadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.fillStyle = `rgba(18,24,18,${alpha})`;
  ellipse(ctx, x, y, rx, ry);
}

function sign(ctx, x, y, text, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 4, 2, 8, 3);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-2, -30, 4, 30);
  ctx.rotate(angle);
  ctx.fillStyle = '#8a6a44';
  rrect(ctx, -3, -36, 46, 12, 2);
  ctx.fillStyle = '#f0e4c8';
  ctx.font = '600 8px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 1, -30);
  ctx.restore();
}

// ---- vegetation and stones ---------------------------------------------------------------------------------------

export function drawTree(ctx, tree, time) {
  const k = 0.88 + tree.variant * 0.07;
  const sway = Math.sin(time * 1.2 + tree.x * 0.013 + tree.y * 0.007) * 1.6;
  const { x, y, r } = tree;
  shadow(ctx, x + r * 0.55, y + 3, r * 1.3, r * 0.5);
  if (tree.type === 'snag') {
    // A burnt trunk on the ridge: charcoal limbs with an ember-red split.
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2c2420';
    ctx.lineWidth = r * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway * 0.3, y - r * 2.2);
    ctx.moveTo(x + sway * 0.15, y - r * 1.3);
    ctx.lineTo(x - r * 0.8, y - r * 1.9);
    ctx.moveTo(x + sway * 0.2, y - r * 1.6);
    ctx.lineTo(x + r * 0.75, y - r * 2.1);
    ctx.stroke();
    ctx.strokeStyle = '#b8502c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 1, y - 2);
    ctx.lineTo(x + sway * 0.3 - 1, y - r * 1.6);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 2, y - r * 0.6, 4, r * 0.6);
  if (tree.type === 'pine') {
    // Three stacked tiers, each a drooping triangle; the left flank catches the north-west light.
    for (let i = 0; i < 3; i++) {
      const w = r * (1.05 - i * 0.27);
      const base = y - r * (0.3 + i * 0.44);
      const tip = [x + sway * (0.3 + i * 0.35), base - r * 0.98];
      ctx.fillStyle = tone(PINE[i], k);
      poly(ctx, [tip, [x + w, base], [x + w * 0.5, base - r * 0.1], [x - w * 0.5, base - r * 0.1], [x - w, base]]);
      ctx.fillStyle = 'rgba(214,236,190,0.16)';
      poly(ctx, [tip, [x - w * 0.5, base - r * 0.1], [x - w, base]]);
    }
    return;
  }
  const c = tree.type === 'aspen' ? ASPEN : OAK;
  const h = r * 1.2;
  ctx.fillStyle = tone(c[0], k);
  circle(ctx, x - r * 0.5, y - h * 0.62, r * 0.72);
  circle(ctx, x + r * 0.5, y - h * 0.56, r * 0.7);
  circle(ctx, x, y - h * 0.5, r * 0.88);
  ctx.fillStyle = tone(c[1], k);
  circle(ctx, x - r * 0.22 + sway * 0.5, y - h * 1.02, r * 0.72);
  circle(ctx, x + r * 0.46 + sway * 0.4, y - h * 0.82, r * 0.54);
  ctx.fillStyle = tone(c[2], k);
  circle(ctx, x - r * 0.34 + sway, y - h * 1.14, r * 0.44);
}

/** Undergrowth between the trunks: a knee-high shoot of the same species, drawn small and never solid. */
export function drawSapling(ctx, tree, time) {
  const sway = Math.sin(time * 1.6 + tree.x * 0.021) * 0.8;
  const { x, y, r } = tree;
  if (tree.type === 'pine') {
    ctx.fillStyle = tree.variant % 2 ? '#3f7a52' : '#477a4c';
    poly(ctx, [[x + sway, y - r * 1.9], [x + r * 0.8, y], [x - r * 0.8, y]]);
    ctx.fillStyle = 'rgba(214,236,190,0.18)';
    poly(ctx, [[x + sway, y - r * 1.9], [x - r * 0.35, y - r * 0.6], [x - r * 0.8, y]]);
  } else if (tree.type === 'snag') {
    ctx.strokeStyle = '#3a2e26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y - r * 1.8);
    ctx.moveTo(x + sway * 0.5, y - r);
    ctx.lineTo(x + r * 0.7, y - r * 1.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = tree.type === 'aspen' ? '#b89a46' : '#4f8a44';
    circle(ctx, x + sway, y - r * 0.9, r * 0.75);
    ctx.fillStyle = tree.type === 'aspen' ? '#d4bc5c' : '#6aa854';
    circle(ctx, x - r * 0.2 + sway, y - r * 1.1, r * 0.4);
  }
}

/** A waystone: a kneeling-height standing stone with a rune. Dormant it is grey; awakened the rune glows teal. */
function drawWaystone(ctx, item, state, light, time) {
  const { x, y } = item;
  const awake = state.waystones.has(item.ref.id);
  shadow(ctx, x + 4, y + 2, 9, 3.5);
  ctx.fillStyle = awake ? '#7a9a96' : '#8a867e';
  poly(ctx, [[x - 7, y], [x - 6, y - 26], [x - 2, y - 34], [x + 5, y - 31], [x + 7, y - 22], [x + 7, y]]);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  poly(ctx, [[x + 2, y], [x + 2, y - 32.5], [x + 5, y - 31], [x + 7, y - 22], [x + 7, y]]);
  ctx.fillStyle = awake ? '#8ff0e0' : '#5c5852';
  circle(ctx, x - 1, y - 22, 3);
  ctx.fillRect(x - 2.2, y - 19, 2.4, 9);
  if (awake) {
    const p = 0.6 + 0.4 * Math.sin(time * 3 + x);
    ctx.fillStyle = `rgba(120,240,220,${(0.22 * p).toFixed(3)})`;
    circle(ctx, x - 1, y - 20, 16 + 3 * p);
  }
}

/** A telegraph pole beside the railway. */
function drawPole(ctx, item) {
  const { x, y } = item;
  shadow(ctx, x + 3, y + 1, 5, 2, 0.25);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(x - 2, y - 34, 4, 34);
  ctx.fillRect(x - 10, y - 30, 20, 3);
  ctx.fillRect(x - 7, y - 24, 14, 2.5);
  ctx.fillStyle = '#9aa0a4';
  ctx.fillRect(x - 9, y - 33, 2.5, 3);
  ctx.fillRect(x + 6.5, y - 33, 2.5, 3);
}

export function drawRock(ctx, rock) {
  shadow(ctx, rock.x + 4, rock.y + 3, rock.r * 1.1, rock.r * 0.5, 0.22);
  const pts = [];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rock.variant * 0.4;
    const rr = rock.r * (0.75 + ((rock.variant * 7 + i * 3) % 5) * 0.07);
    pts.push([rock.x + Math.cos(a) * rr, rock.y + Math.sin(a) * rr * 0.75 - rock.r * 0.35]);
  }
  ctx.fillStyle = rock.moss ? '#7c8a6a' : '#8c8578';
  poly(ctx, pts);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  poly(ctx, pts.map(([x, y]) => [x - rock.r * 0.12, y - rock.r * 0.22]));
  if (rock.moss) {
    ctx.fillStyle = 'rgba(110,150,90,0.7)';
    circle(ctx, rock.x + rock.r * 0.2, rock.y - rock.r * 0.4, rock.r * 0.28);
  }
}

export function drawBush(ctx, bush) {
  shadow(ctx, bush.x + 3, bush.y + 2, bush.r * 1.1, bush.r * 0.5, 0.2);
  ctx.fillStyle = bush.variant === 1 ? '#4f7f3e' : '#3f6e3a';
  circle(ctx, bush.x - bush.r * 0.4, bush.y - bush.r * 0.5, bush.r * 0.75);
  circle(ctx, bush.x + bush.r * 0.45, bush.y - bush.r * 0.45, bush.r * 0.65);
  ctx.fillStyle = bush.variant === 2 ? '#7aa456' : '#5f9448';
  circle(ctx, bush.x, bush.y - bush.r * 0.9, bush.r * 0.6);
  if (bush.variant === 2) {
    ctx.fillStyle = '#d84838';
    circle(ctx, bush.x - bush.r * 0.3, bush.y - bush.r * 0.7, 1.6);
    circle(ctx, bush.x + bush.r * 0.35, bush.y - bush.r * 0.95, 1.6);
  }
}

// ---- landmark parts ----------------------------------------------------------------------------------------------

function windowGlow(ctx, x, y, w, h, light, color = [255, 214, 120]) {
  ctx.fillStyle = light.isNight ? `rgb(${color[0]},${color[1]},${color[2]})` : 'rgba(60,70,80,0.9)';
  ctx.fillRect(x, y, w, h);
  if (light.isNight) {
    ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},0.25)`;
    circle(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 1.6);
  }
}

function drawLighthouse(ctx, l, light, time) {
  const { x, y } = l;
  shadow(ctx, x + 34, y + 8, 40, 13, 0.32);
  ctx.fillStyle = '#8c8578';
  rrect(ctx, x - 24, y - 12, 48, 16, 4);
  ctx.fillStyle = '#a39b8c';
  rrect(ctx, x - 20, y - 16, 40, 8, 3);
  const g = ctx.createLinearGradient(x - 17, 0, x + 17, 0);
  g.addColorStop(0, '#d9d2c2');
  g.addColorStop(0.45, '#f3eee2');
  g.addColorStop(1, '#b9b2a2');
  ctx.fillStyle = g;
  poly(ctx, [[x - 16, y - 14], [x + 16, y - 14], [x + 11, y - 142], [x - 11, y - 142]]);
  ctx.fillStyle = '#b8422e';
  poly(ctx, [[x - 14.6, y - 50], [x + 14.6, y - 50], [x + 13.7, y - 70], [x - 13.7, y - 70]]);
  poly(ctx, [[x - 12.6, y - 100], [x + 12.6, y - 100], [x + 11.9, y - 118], [x - 11.9, y - 118]]);
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 14);
  ctx.lineTo(x - 5, y - 26);
  ctx.arc(x, y - 26, 5, Math.PI, 0);
  ctx.lineTo(x + 5, y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 17, y - 148, 34, 7);
  ctx.strokeStyle = '#3a3430';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = -15; i <= 15; i += 5) {
    ctx.moveTo(x + i, y - 148);
    ctx.lineTo(x + i, y - 156);
  }
  ctx.stroke();
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 16, y - 157, 32, 1.5);
  const lampOn = light.isNight;
  ctx.fillStyle = lampOn ? '#fff2b0' : '#e9e2cc';
  ctx.fillRect(x - 9, y - 170, 18, 13);
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 9, y - 170, 18, 1.5);
  ctx.fillRect(x - 1.5, y - 170, 3, 13);
  ctx.fillStyle = '#b8422e';
  poly(ctx, [[x - 12, y - 170], [x + 12, y - 170], [x, y - 184]]);
  if (lampOn) {
    ctx.fillStyle = `rgba(255,240,180,${0.35 + 0.15 * Math.sin(time * 4)})`;
    circle(ctx, x, y - 164, 14);
  }
}

function drawWindmill(ctx, l, light, time) {
  const { x, y } = l;
  shadow(ctx, x + 30, y + 6, 36, 12, 0.3);
  ctx.fillStyle = '#8a8070';
  ellipse(ctx, x, y - 4, 30, 14);
  ctx.fillStyle = '#a89c88';
  ellipse(ctx, x, y - 8, 28, 12);
  const g = ctx.createLinearGradient(x - 22, 0, x + 22, 0);
  g.addColorStop(0, '#bfb293');
  g.addColorStop(0.5, '#e2d7bd');
  g.addColorStop(1, '#a89c84');
  ctx.fillStyle = g;
  poly(ctx, [[x - 22, y - 8], [x + 22, y - 8], [x + 14, y - 92], [x - 14, y - 92]]);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(x - 21, y - 40, 42, 3);
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 8);
  ctx.lineTo(x - 6, y - 24);
  ctx.arc(x, y - 24, 6, Math.PI, 0);
  ctx.lineTo(x + 6, y - 8);
  ctx.closePath();
  ctx.fill();
  windowGlow(ctx, x - 4, y - 66, 8, 10, light);
  ctx.fillStyle = '#6a4a32';
  ctx.beginPath();
  ctx.arc(x, y - 92, 16, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  const hubX = x;
  const hubY = y - 92;
  const angle = time * 0.55;
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(hubX, hubY);
    ctx.rotate(a);
    ctx.fillStyle = 'rgba(236,224,196,0.9)';
    ctx.fillRect(10, -5, 50, 10);
    ctx.strokeStyle = '#6a4a32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(62, 0);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = 14; d < 60; d += 9) {
      ctx.moveTo(d, -5);
      ctx.lineTo(d, 5);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#3a2a1a';
  circle(ctx, hubX, hubY, 4);
}

function drawObservatory(ctx, l, light) {
  const { x, y } = l;
  shadow(ctx, x + 34, y + 8, 42, 13, 0.3);
  ctx.fillStyle = '#9a948a';
  ellipse(ctx, x, y - 4, 42, 17);
  const g = ctx.createLinearGradient(x - 36, 0, x + 36, 0);
  g.addColorStop(0, '#8e887e');
  g.addColorStop(0.5, '#b4aea4');
  g.addColorStop(1, '#807a70');
  ctx.fillStyle = g;
  ctx.fillRect(x - 36, y - 52, 72, 46);
  ctx.fillStyle = '#6f7682';
  ctx.beginPath();
  ctx.arc(x, y - 52, 38, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(x - 10, y - 56, 30, Math.PI * 1.1, Math.PI * 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a2a30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 88);
  ctx.lineTo(x + 10, y - 52);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 12, y - 78);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#5a6068';
  ctx.fillRect(0, -5, 46, 10);
  ctx.fillStyle = '#2a2a30';
  ctx.fillRect(42, -6, 6, 12);
  ctx.fillStyle = '#8c949c';
  ctx.fillRect(4, -5, 10, 3);
  ctx.restore();
  windowGlow(ctx, x - 6, y - 30, 12, 14, light, [180, 200, 255]);
  ctx.strokeStyle = '#2a2a30';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 20);
  ctx.lineTo(x - 18, y - 34);
  ctx.lineTo(x - 22, y - 46);
  ctx.stroke();
  ctx.fillStyle = '#7a746a';
  for (const [dx, dy, r] of [[-44, 2, 6], [40, -2, 7], [28, 6, 5]]) {
    circle(ctx, x + dx, y + dy, r);
  }
}

function drawColossus(ctx, l, light) {
  const { x, y } = l;
  shadow(ctx, x + 60, y + 10, 70, 18, 0.3);
  ctx.fillStyle = '#9a9284';
  rrect(ctx, x - 32, y - 18, 64, 22, 3);
  ctx.fillStyle = '#b4ac9c';
  rrect(ctx, x - 30, y - 22, 60, 8, 2);
  const g = ctx.createLinearGradient(x - 22, 0, x + 22, 0);
  g.addColorStop(0, '#8e887a');
  g.addColorStop(0.45, '#b8b0a0');
  g.addColorStop(1, '#7e786a');
  ctx.fillStyle = g;
  poly(ctx, [[x - 16, y - 22], [x - 6, y - 22], [x - 7, y - 76], [x - 15, y - 76]]);
  poly(ctx, [[x + 6, y - 22], [x + 16, y - 22], [x + 15, y - 76], [x + 7, y - 76]]);
  poly(ctx, [[x - 20, y - 74], [x + 20, y - 74], [x + 16, y - 128], [x - 16, y - 128]]);
  ctx.fillStyle = '#a8a092';
  poly(ctx, [[x - 24, y - 126], [x + 24, y - 126], [x + 20, y - 148], [x - 20, y - 148]]);
  ctx.fillStyle = g;
  circle(ctx, x, y - 160, 12);
  ctx.fillStyle = '#6e6a60';
  ctx.beginPath();
  ctx.arc(x, y - 162, 13, Math.PI * 1.05, Math.PI * 1.95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3430';
  circle(ctx, x - 4, y - 160, 1.4);
  circle(ctx, x + 4, y - 160, 1.4);
  ctx.fillStyle = '#8e887a';
  ctx.fillRect(x + 20, y - 150, 5, 130);
  ctx.fillStyle = '#c9a24a';
  circle(ctx, x + 22.5, y - 154, 6);
  ctx.fillStyle = 'rgba(110,150,90,0.75)';
  circle(ctx, x - 20, y - 20, 7);
  circle(ctx, x + 12, y - 70, 5);
  circle(ctx, x - 10, y - 126, 5);
  ctx.strokeStyle = '#3a3430';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 100);
  ctx.lineTo(x + 12, y - 92);
  ctx.lineTo(x + 8, y - 84);
  ctx.stroke();
  windowGlow(ctx, x - 6, y - 148, 12, 6, light, [255, 200, 120]);
}

function drawCraterPost(ctx, l, light) {
  const x = 2440;
  const y = 1250;
  shadow(ctx, x + 4, y + 2, 8, 3);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 2, y - 34, 4, 34);
  ctx.fillStyle = '#e8dcc0';
  rrect(ctx, x - 14, y - 46, 28, 14, 2);
  ctx.fillStyle = '#4a3a2a';
  ctx.font = '700 8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('87°C', x, y - 39);
  ctx.fillStyle = '#c84b31';
  ctx.fillRect(x + 10, y - 30, 3, 18);
  ctx.fillStyle = light.isNight ? '#c84b31' : '#d95a3c';
  circle(ctx, x + 11.5, y - 12, 3);
}

function drawBridgeEnd(ctx, item, state, light) {
  const b = state.world.bridge;
  const end = item.kind === 'bridge-north' ? 1 : -1;
  const ux = Math.cos(b.angle);
  const uy = Math.sin(b.angle);
  const nx = -uy;
  const ny = ux;
  const cx = b.x + ux * end * (b.length / 2 - 6);
  const cy = b.y + uy * end * (b.length / 2 - 6);
  ctx.fillStyle = '#4a3a2a';
  for (const side of [-1, 1]) {
    const px = cx + nx * side * (b.width / 2 + 2);
    const py = cy + ny * side * (b.width / 2 + 2);
    shadow(ctx, px + 6, py + 2, 8, 3, 0.25);
    ctx.fillRect(px - 3, py - 30, 6, 30);
    ctx.fillStyle = '#6a5238';
    ctx.fillRect(px - 3, py - 30, 6, 3);
    ctx.fillStyle = '#4a3a2a';
  }
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + nx * (b.width / 2 + 2), cy + ny * (b.width / 2 + 2) - 22);
  ctx.lineTo(cx - nx * (b.width / 2 + 2), cy - ny * (b.width / 2 + 2) - 22);
  ctx.stroke();
}

/** The signal lamp by the bridge's north end: dark until the third task, then a green lamp over the deck. */
function drawSignalLamp(ctx, state, light) {
  const x = 1532;
  const y = 2068;
  shadow(ctx, x + 5, y + 2, 7, 3);
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 2.5, y - 52, 5, 52);
  ctx.strokeStyle = '#3a3430';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = 8; d < 50; d += 7) {
    ctx.moveTo(x - 6, y - d);
    ctx.lineTo(x + 6, y - d);
  }
  ctx.stroke();
  const lit = state.quests.signalLit;
  ctx.fillStyle = '#2a2622';
  rrect(ctx, x - 9, y - 70, 18, 22, 4);
  ctx.fillStyle = lit ? '#58e07a' : light.isNight ? '#5a1e18' : '#8a2a22';
  circle(ctx, x, y - 59, 5.5);
  if (lit) {
    ctx.fillStyle = 'rgba(88,224,122,0.35)';
    circle(ctx, x, y - 59, 13);
  }
  ctx.fillStyle = '#2a2622';
  ctx.fillRect(x - 10, y - 72, 20, 3);
}

function drawQuarryOffice(ctx, light) {
  const x = 1308;
  const y = 2474;
  shadow(ctx, x + 22, y + 4, 34, 10, 0.3);
  ctx.fillStyle = '#b8ae9c';
  ctx.fillRect(x - 28, y - 34, 56, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x + 10, y - 34, 18, 34);
  ctx.fillStyle = '#8a4a3a';
  poly(ctx, [[x - 32, y - 34], [x, y - 54], [x + 32, y - 34]]);
  ctx.fillStyle = '#a85a44';
  poly(ctx, [[x - 32, y - 34], [x, y - 54], [x, y - 50], [x - 26, y - 34]]);
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(x - 17, y - 62, 6, 18);
  ctx.fillRect(x - 19, y - 64, 10, 3);
  ctx.fillRect(x - 8, y - 20, 12, 20);
  windowGlow(ctx, x + 12, y - 26, 10, 9, light);
  ctx.fillStyle = '#6a5238';
  ctx.fillRect(x - 16, y - 46, 32, 9);
  ctx.fillStyle = '#f0e4c8';
  ctx.font = '700 7px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OFFICE', x, y - 41.5);
}

function drawQuarryGarage(ctx, light) {
  const x = 1493;
  const y = 2592;
  shadow(ctx, x + 24, y + 4, 40, 10, 0.3);
  ctx.fillStyle = '#a89c88';
  ctx.fillRect(x - 31, y - 40, 62, 40);
  ctx.fillStyle = '#6a5a4a';
  ctx.fillRect(x - 35, y - 46, 70, 8);
  ctx.fillStyle = '#55483a';
  ctx.fillRect(x - 22, y - 56, 4, 10);
  ctx.fillRect(x - 23.5, y - 58, 7, 2.5);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x + 12, y - 38, 19, 38);
  ctx.fillStyle = '#55483a';
  ctx.fillRect(x - 22, y - 32, 32, 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = 6; d < 32; d += 6) {
    ctx.moveTo(x - 22, y - 32 + d);
    ctx.lineTo(x + 10, y - 32 + d);
  }
  ctx.stroke();
  windowGlow(ctx, x + 18, y - 26, 9, 8, light);
  ctx.fillStyle = '#6a5238';
  ctx.fillRect(x - 14, y - 58, 42, 9);
  ctx.fillStyle = '#f0e4c8';
  ctx.font = '700 7px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GARAGE', x + 7, y - 53.5);
}

function drawCrane(ctx, time) {
  const x = 1420;
  const y = 2672;
  shadow(ctx, x + 30, y + 4, 40, 8, 0.25);
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x - 4, y - 96);
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 4, y - 96);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let d = 10; d < 96; d += 12) {
    const w = 8 - (d / 96) * 4;
    ctx.moveTo(x - w, y - d);
    ctx.lineTo(x + w, y - d);
    ctx.moveTo(x - w, y - d);
    ctx.lineTo(x + w - 1, y - d - 12);
  }
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 40, y - 96);
  ctx.lineTo(x + 36, y - 96);
  ctx.moveTo(x, y - 96);
  ctx.lineTo(x - 30, y - 112);
  ctx.moveTo(x, y - 96);
  ctx.lineTo(x + 30, y - 112);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 96);
  ctx.lineTo(x - 30, y - 60 + Math.sin(time * 0.8) * 4);
  ctx.stroke();
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 34, y - 64 + Math.sin(time * 0.8) * 4, 8, 6);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(x - 12, y - 8, 24, 8);
}

function drawChapel(ctx, l, light) {
  const { x, y } = l;
  shadow(ctx, x + 40, y + 8, 48, 14, 0.3);
  ctx.fillStyle = '#cfc6b4';
  ctx.fillRect(x - 30, y - 48, 60, 48);
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  ctx.fillRect(x + 12, y - 48, 18, 48);
  ctx.fillStyle = '#5a6070';
  poly(ctx, [[x - 36, y - 48], [x, y - 74], [x + 36, y - 48]]);
  ctx.fillStyle = '#6e7686';
  poly(ctx, [[x - 36, y - 48], [x, y - 74], [x, y - 70], [x - 30, y - 48]]);
  // The chimney on the nave, where the stove smokes.
  ctx.fillStyle = '#8c8578';
  ctx.fillRect(x + 17, y - 76, 6, 20);
  ctx.fillRect(x + 15.5, y - 78, 9, 3);
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x - 7, y - 18);
  ctx.arc(x, y - 18, 7, Math.PI, 0);
  ctx.lineTo(x + 7, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light.isNight ? 'rgb(120,180,255)' : 'rgba(60,70,90,0.9)';
  circle(ctx, x + 18, y - 30, 6);
  ctx.fillStyle = light.isNight ? 'rgb(255,214,120)' : 'rgba(120,110,80,0.9)';
  circle(ctx, x + 18, y - 30, 3);
  if (light.isNight) {
    ctx.fillStyle = 'rgba(120,180,255,0.25)';
    circle(ctx, x + 18, y - 30, 14);
  }
  ctx.fillStyle = '#c4bbAA';
  ctx.fillRect(x - 46, y - 100, 18, 100);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x - 37, y - 100, 9, 100);
  ctx.fillStyle = '#2a2622';
  ctx.beginPath();
  ctx.moveTo(x - 42, y - 86);
  ctx.lineTo(x - 42, y - 72);
  ctx.arc(x - 37, y - 72, 5, Math.PI, 0);
  ctx.lineTo(x - 32, y - 86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a24a';
  circle(ctx, x - 37, y - 70, 3);
  ctx.fillStyle = '#4a4e5a';
  poly(ctx, [[x - 50, y - 100], [x - 37, y - 124], [x - 24, y - 100]]);
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 38, y - 134, 2, 10);
  ctx.fillRect(x - 41, y - 131, 8, 2);
}

// ---- the Old Pier, the Pine Lookout, the Sulfur Springs, Barlow Farm and the vistas --------------------------------

/** The Old Pier's deck and posts, flat on the shallows: drawn with the ground, before anything stands on it. */
export function drawPierDeck(ctx) {
  ctx.fillStyle = 'rgba(16,30,36,0.3)';
  ctx.fillRect(438, 2278, 180, 6);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(436, 2254, 182, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let x = 440; x < 618; x += 7) ctx.fillRect(x, 2254, 1.5, 22);
  for (let x = 446; x < 616; x += 30) {
    shadow(ctx, x + 4, 2252, 5, 2, 0.25);
    shadow(ctx, x + 4, 2280, 5, 2, 0.25);
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x - 2.5, 2246, 5, 8);
    ctx.fillRect(x - 2.5, 2276, 5, 8);
    ctx.fillStyle = '#3a2c22';
    circle(ctx, x, 2248, 2.8);
    circle(ctx, x, 2278, 2.8);
  }
}

function drawPierHut(ctx, light) {
  const x = 636;
  const y = 2240;
  shadow(ctx, x + 22, y + 4, 30, 9, 0.3);
  ctx.fillStyle = '#8a7a62';
  ctx.fillRect(x - 20, y - 26, 40, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x + 6, y - 26, 14, 26);
  ctx.fillStyle = '#5a4a3a';
  poly(ctx, [[x - 24, y - 26], [x, y - 42], [x + 24, y - 26]]);
  ctx.fillStyle = '#7a6a56';
  poly(ctx, [[x - 24, y - 26], [x, y - 42], [x, y - 38], [x - 19, y - 26]]);
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(x - 6, y - 16, 12, 16);
  windowGlow(ctx, x + 10, y - 18, 9, 8, light);
  ctx.fillStyle = '#6a5238';
  ctx.fillRect(x - 31, y - 10, 9, 10);
  ctx.fillRect(x - 34, y - 8, 2, 8);
  ctx.fillRect(x + 24, y - 12, 7, 8);
  ctx.fillStyle = '#c8b898';
  ellipse(ctx, x + 31, y - 4, 5, 3.5);
}

function drawPierLamp(ctx, light, time) {
  const x = 448;
  const y = 2252;
  shadow(ctx, x + 4, y + 2, 6, 2.5);
  ctx.fillStyle = '#3a3430';
  ctx.fillRect(x - 1.5, y - 40, 3, 40);
  rrect(ctx, x - 5, y - 51, 10, 12, 2);
  ctx.fillStyle = light.isNight ? '#ffe9a8' : '#d8d2c4';
  ctx.fillRect(x - 3, y - 49, 6, 8);
  if (light.isNight) {
    ctx.fillStyle = `rgba(255,233,168,${(0.26 + 0.06 * Math.sin(time * 3)).toFixed(3)})`;
    circle(ctx, x, y - 45, 13);
  }
}

/** The fisher's boat, moored at the pier's end and nudging at its line. */
function drawBoat(ctx, time) {
  const x = 426;
  const y = 2300 + Math.sin(time * 1.3) * 1.5;
  ctx.strokeStyle = 'rgba(60,48,36,0.7)';
  ctx.lineWidth = 1;
  line(ctx, x + 22, y - 3, 446, 2281);
  shadow(ctx, x + 14, y + 3, 22, 6, 0.3);
  ctx.fillStyle = '#7a4a32';
  poly(ctx, [[x - 22, y - 7], [x + 14, y - 9], [x + 24, y], [x + 14, y + 9], [x - 22, y + 7], [x - 27, y]]);
  ctx.fillStyle = '#a8704c';
  poly(ctx, [[x - 19, y - 4], [x + 13, y - 6], [x + 20, y], [x + 13, y + 6], [x - 19, y + 4], [x - 23, y]]);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 10, y - 5, 3, 10);
  ctx.fillRect(x + 2, y - 5.5, 3, 11);
  ctx.lineWidth = 2;
  line(ctx, x + 4, y, x + 30, y + 15);
}

/** Gulls wheeling over the shore, each on its own tilted circle, wings beating. */
function drawGulls(ctx, item, time) {
  for (let i = 0; i < item.count; i++) {
    const a = time * 0.45 + (i * Math.PI * 2) / item.count;
    const gx = item.x + Math.cos(a) * (46 + i * 9);
    const gy = item.y - 34 - (i % 3) * 14 + Math.sin(a) * (20 + i * 4);
    const wing = Math.sin(time * 7 + i * 1.7) * 2.4;
    for (const [color, width] of [['rgba(40,44,52,0.55)', 2.6], ['#f4f0e6', 1.3]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(gx - 7, gy + wing);
      ctx.quadraticCurveTo(gx - 3, gy - 1.5, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 1.5, gx + 7, gy + wing);
      ctx.stroke();
    }
  }
}

/** The Pine Lookout: a timber tower with splayed legs, a railed platform, a cabin and a ladder. */
function drawLookout(ctx, item, light) {
  const { x, y } = item;
  shadow(ctx, x + 24, y + 6, 26, 9, 0.3);
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 3.5;
  line(ctx, x - 16, y, x - 9, y - 74);
  line(ctx, x + 16, y, x + 9, y - 74);
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 2.5;
  line(ctx, x - 6, y + 2, x - 4, y - 74);
  line(ctx, x + 6, y + 2, x + 4, y - 74);
  const outer = (h) => 16 - 7 * (h / 74);
  const inner = (h) => 6 - 2 * (h / 74);
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    for (const [h0, h1] of [[6, 32], [34, 60]]) {
      line(ctx, x + side * outer(h0), y - h0, x + side * inner(h1), y - h1);
      line(ctx, x + side * inner(h0), y - h0, x + side * outer(h1), y - h1);
    }
  }
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(x - 24, y - 80, 48, 6);
  ctx.fillStyle = '#4a3a2a';
  for (let rx = -22; rx <= 22; rx += 11) ctx.fillRect(x + rx - 1, y - 92, 2, 12);
  ctx.fillRect(x - 23, y - 93, 46, 2);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(x - 15, y - 106, 30, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x + 5, y - 106, 10, 26);
  windowGlow(ctx, x - 7, y - 100, 9, 9, light);
  ctx.fillStyle = '#4a3a2a';
  poly(ctx, [[x - 19, y - 106], [x, y - 120], [x + 19, y - 106]]);
  ctx.fillStyle = '#6a5238';
  poly(ctx, [[x - 19, y - 106], [x, y - 120], [x, y - 116], [x - 15, y - 106]]);
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 1.5;
  line(ctx, x + 17, y, x + 11, y - 80);
  line(ctx, x + 23, y, x + 17, y - 80);
  ctx.lineWidth = 1;
  for (let h = 6; h < 78; h += 8) line(ctx, x + 14 - 6 * (h / 80), y - h, x + 20 - 6 * (h / 80), y - h);
}

/** The gate at the Sulfur Springs: two red posts, a lintel with tips turned up, a rope of paper streamers. */
function drawSpringsGate(ctx) {
  const x = 2726;
  const y = 1518;
  shadow(ctx, x + 14, y + 3, 24, 6, 0.28);
  ctx.fillStyle = '#5a2a22';
  ctx.fillRect(x - 18, y - 50, 6, 50);
  ctx.fillRect(x + 12, y - 50, 6, 50);
  ctx.fillStyle = '#7a3a2e';
  ctx.fillRect(x - 17, y - 50, 2, 50);
  ctx.fillRect(x + 13, y - 50, 2, 50);
  ctx.fillStyle = '#4a221c';
  ctx.fillRect(x - 27, y - 58, 54, 7);
  poly(ctx, [[x - 27, y - 58], [x - 33, y - 64], [x - 27, y - 64]]);
  poly(ctx, [[x + 27, y - 58], [x + 33, y - 64], [x + 27, y - 64]]);
  ctx.fillRect(x - 22, y - 46, 44, 4);
  ctx.strokeStyle = '#d8cfb8';
  ctx.lineWidth = 1.2;
  line(ctx, x - 12, y - 42, x + 12, y - 42);
  ctx.fillStyle = '#e8e0cc';
  for (const dx of [-8, -2, 4]) poly(ctx, [[x + dx, y - 42], [x + dx + 3.5, y - 42], [x + dx + 3.5, y - 34], [x + dx + 1.8, y - 36], [x + dx, y - 34]]);
}

/** A stone lantern by the springs' gate: cold by day, a warm lamp from dusk. */
function drawStoneLantern(ctx, light, time) {
  const x = 2690;
  const y = 1516;
  shadow(ctx, x + 4, y + 2, 7, 3);
  ctx.fillStyle = '#8c8578';
  ctx.fillRect(x - 5, y - 8, 10, 8);
  ctx.fillRect(x - 2, y - 22, 4, 14);
  ctx.fillStyle = '#a39b8c';
  rrect(ctx, x - 6, y - 34, 12, 13, 1.5);
  ctx.fillStyle = light.isNight ? '#ffd36b' : '#6a645c';
  ctx.fillRect(x - 3.5, y - 31.5, 7, 8);
  ctx.fillStyle = '#8c8578';
  poly(ctx, [[x - 9, y - 34], [x, y - 42], [x + 9, y - 34]]);
  if (light.isNight) {
    ctx.fillStyle = `rgba(255,211,107,${(0.24 + 0.06 * Math.sin(time * 2.6)).toFixed(3)})`;
    circle(ctx, x, y - 28, 15);
  }
}

function drawBarn(ctx, light) {
  const x = 1000;
  const y = 1610;
  shadow(ctx, x + 34, y + 6, 48, 12, 0.3);
  ctx.fillStyle = '#a0402e';
  ctx.fillRect(x - 34, y - 48, 68, 48);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x + 12, y - 48, 22, 48);
  ctx.fillStyle = '#6e4a3a';
  poly(ctx, [[x - 38, y - 48], [x - 28, y - 66], [x, y - 76], [x + 28, y - 66], [x + 38, y - 48]]);
  ctx.fillStyle = '#86604c';
  poly(ctx, [[x - 38, y - 48], [x - 28, y - 66], [x, y - 76], [x, y - 72], [x - 24, y - 62], [x - 33, y - 48]]);
  ctx.fillStyle = '#5a2a20';
  ctx.fillRect(x - 11, y - 28, 22, 28);
  ctx.strokeStyle = '#c8a080';
  ctx.lineWidth = 1.2;
  line(ctx, x - 10, y - 27, x + 10, y - 1);
  line(ctx, x + 10, y - 27, x - 10, y - 1);
  ctx.strokeRect(x - 11, y - 28, 22, 28);
  windowGlow(ctx, x - 5, y - 60, 10, 9, light);
}

function drawSilo(ctx) {
  const x = 1050;
  const y = 1598;
  shadow(ctx, x + 20, y + 4, 20, 7, 0.28);
  ctx.fillStyle = '#b8ae9c';
  ctx.fillRect(x - 14, y - 52, 28, 52);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x + 4, y - 52, 10, 52);
  ctx.strokeStyle = 'rgba(90,80,70,0.5)';
  ctx.lineWidth = 1;
  for (let h = 10; h < 52; h += 10) line(ctx, x - 14, y - h, x + 14, y - h);
  ctx.fillStyle = '#8e887a';
  ellipse(ctx, x, y - 52, 14, 5);
  ctx.fillStyle = '#a39b8c';
  ellipse(ctx, x - 3, y - 53, 9, 3);
}

/** The farm's windpump: a slim tower and an eight-bladed fan that never stops. */
function drawWindpump(ctx, time) {
  const x = 930;
  const y = 1604;
  shadow(ctx, x + 12, y + 3, 14, 5, 0.25);
  ctx.strokeStyle = '#7a746a';
  ctx.lineWidth = 1.6;
  line(ctx, x - 8, y, x - 2.5, y - 70);
  line(ctx, x + 8, y, x + 2.5, y - 70);
  ctx.lineWidth = 1;
  line(ctx, x - 5.2, y - 24, x + 5.2, y - 24);
  line(ctx, x - 6.4, y - 48, x + 6.4, y - 48);
  line(ctx, x - 6.4, y - 24, x + 6.4, y - 48);
  line(ctx, x + 6.4, y - 24, x - 6.4, y - 48);
  ctx.fillStyle = '#7a746a';
  rrect(ctx, x - 4, y - 80, 8, 12, 2);
  ctx.save();
  ctx.translate(x, y - 78);
  ctx.rotate(time * 2.4);
  ctx.fillStyle = '#9aa0a4';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    poly(ctx, [[0, 0], [13, -1.6], [16, 0], [13, 1.6]]);
  }
  ctx.fillStyle = '#5a6064';
  circle(ctx, 0, 0, 2.6);
  ctx.restore();
}

function drawScarecrow(ctx) {
  const x = 958;
  const y = 1628;
  shadow(ctx, x + 6, y + 2, 9, 3.5, 0.25);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 1.5, y - 34, 3, 34);
  ctx.fillRect(x - 14, y - 27, 28, 3);
  ctx.fillStyle = '#b8a070';
  poly(ctx, [[x - 10, y - 26], [x + 10, y - 26], [x + 7, y - 10], [x - 7, y - 10]]);
  ctx.strokeStyle = '#d8c070';
  ctx.lineWidth = 1;
  line(ctx, x - 14, y - 26, x - 18, y - 22);
  line(ctx, x + 14, y - 26, x + 18, y - 22);
  ctx.fillStyle = '#e8dcc0';
  circle(ctx, x, y - 34, 5.5);
  ctx.fillStyle = '#d8c070';
  ellipse(ctx, x, y - 37, 10, 2.6);
  circle(ctx, x, y - 39.5, 4.5);
  ctx.fillStyle = '#3a2a22';
  circle(ctx, x - 2, y - 34.5, 0.9);
  circle(ctx, x + 2, y - 34.5, 0.9);
}

/** The cider press in the farmyard: its tub, its screw, and a barrel of apples. */
function drawCiderPress(ctx) {
  const x = 1000;
  const y = 1628;
  shadow(ctx, x + 14, y + 3, 18, 5, 0.25);
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(x - 14, y - 26, 4, 26);
  ctx.fillRect(x + 10, y - 26, 4, 26);
  ctx.fillRect(x - 17, y - 28, 34, 4);
  ctx.fillRect(x - 2, y - 26, 4, 12);
  ctx.fillStyle = '#5a4030';
  circle(ctx, x, y - 28, 3);
  ctx.fillStyle = '#8a6a44';
  ellipse(ctx, x, y - 6, 13, 7);
  ctx.fillStyle = '#b89a5a';
  ellipse(ctx, x, y - 7, 9, 4.5);
  ctx.fillStyle = '#6a5238';
  ctx.fillRect(x + 20, y - 12, 10, 12);
  ctx.fillStyle = '#c84b31';
  circle(ctx, x + 22.5, y - 13, 2.2);
  circle(ctx, x + 27, y - 12.5, 2.2);
}

/** The chapel's notice board: two posts, a board of pinned papers under a little roof. */
function drawNoticeBoard(ctx) {
  const x = 1632;
  const y = 1748;
  shadow(ctx, x + 8, y + 2, 14, 4, 0.25);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - 11, y - 30, 3, 30);
  ctx.fillRect(x + 8, y - 30, 3, 30);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(x - 15, y - 40, 30, 18);
  ctx.strokeStyle = '#6a4a32';
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 15.5, y - 40.5, 31, 19);
  ctx.fillStyle = '#4a3a2a';
  poly(ctx, [[x - 18, y - 40], [x, y - 47], [x + 18, y - 40]]);
  ctx.fillStyle = '#f0e4c8';
  ctx.fillRect(x - 11, y - 37, 8, 11);
  ctx.fillRect(x - 1, y - 36, 10, 9);
  ctx.fillStyle = '#b8352a';
  circle(ctx, x - 7, y - 36, 1);
  circle(ctx, x + 4, y - 35, 1);
}

/** A vista: a cairn and a bench. Unremarkable until the sixth waystone opens the vistas; then a ribbon marks it,
 * gold until you have stood there and teal after. */
function drawVista(ctx, item, state, light, time) {
  const { x, y } = item;
  const open = state.vistasOpen;
  const seen = state.vistas.has(item.ref.id);
  shadow(ctx, x + 8, y + 3, 17, 5.5, 0.25);
  ctx.fillStyle = open ? '#8e948e' : '#7e7a72';
  ellipse(ctx, x - 2, y - 4, 10, 6);
  circle(ctx, x - 5, y - 11, 5.5);
  circle(ctx, x + 2, y - 15, 4.5);
  circle(ctx, x - 1, y - 21, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  circle(ctx, x - 6, y - 12.5, 2.4);
  circle(ctx, x + 1, y - 16.5, 1.8);
  ctx.fillStyle = '#6a4a32';
  ctx.fillRect(x + 12, y - 11, 18, 3.5);
  ctx.fillRect(x + 13, y - 8, 2.5, 8);
  ctx.fillRect(x + 27, y - 8, 2.5, 8);
  if (open) {
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x - 18, y - 40, 2, 40);
    ctx.fillStyle = seen ? '#7fe0d0' : '#ffd36b';
    poly(ctx, [[x - 16, y - 40], [x - 3, y - 36 + Math.sin(time * 3) * 1.2], [x - 16, y - 31]]);
    if (seen) {
      ctx.fillStyle = `rgba(127,224,208,${(0.16 + 0.08 * Math.sin(time * 3)).toFixed(3)})`;
      circle(ctx, x - 2, y - 14, 20);
    }
  }
}

/** Draw a landmark part `k` times larger about its base, so it reads from far off without moving its footing. */
function tall(ctx, item, k, draw) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.scale(k, k);
  ctx.translate(-item.x, -item.y);
  draw();
  ctx.restore();
}

export function drawLandmarkPart(ctx, item, state, light, time) {
  const S = LANDMARK_SCALE;
  switch (item.kind) {
    case 'lighthouse':
      tall(ctx, item, S.lighthouse, () => drawLighthouse(ctx, item.ref, light, time));
      break;
    case 'windmill':
      tall(ctx, item, S.windmill, () => drawWindmill(ctx, item.ref, light, time));
      break;
    case 'observatory':
      tall(ctx, item, S.observatory, () => drawObservatory(ctx, item.ref, light));
      break;
    case 'colossus':
      tall(ctx, item, S.colossus, () => drawColossus(ctx, item.ref, light));
      break;
    case 'crater-post':
      drawCraterPost(ctx, item.ref, light);
      break;
    case 'bridge-north':
    case 'bridge-south':
      drawBridgeEnd(ctx, item, state, light);
      break;
    case 'signal-lamp':
      tall(ctx, item, S.signal, () => drawSignalLamp(ctx, state, light));
      break;
    case 'quarry-office':
      tall(ctx, item, S.office, () => drawQuarryOffice(ctx, light));
      break;
    case 'quarry-garage':
      tall(ctx, item, S.garage, () => drawQuarryGarage(ctx, light));
      break;
    case 'quarry-crane':
      drawCrane(ctx, time);
      break;
    case 'chapel':
      tall(ctx, item, S.chapel, () => drawChapel(ctx, item.ref, light));
      break;
    case 'pier-hut':
      tall(ctx, item, S.pier, () => drawPierHut(ctx, light));
      break;
    case 'pier-lamp':
      drawPierLamp(ctx, light, time);
      break;
    case 'boat':
      drawBoat(ctx, time);
      break;
    case 'gulls':
      drawGulls(ctx, item, time);
      break;
    case 'lookout':
      tall(ctx, item, S.lookout, () => drawLookout(ctx, item, light));
      break;
    case 'springs-gate':
      drawSpringsGate(ctx);
      break;
    case 'springs-lantern':
      drawStoneLantern(ctx, light, time);
      break;
    case 'barn':
      tall(ctx, item, S.barn, () => drawBarn(ctx, light));
      break;
    case 'silo':
      tall(ctx, item, S.barn, () => drawSilo(ctx));
      break;
    case 'windpump':
      drawWindpump(ctx, time);
      break;
    case 'scarecrow':
      drawScarecrow(ctx);
      break;
    case 'cider-press':
      drawCiderPress(ctx);
      break;
    case 'vista':
      drawVista(ctx, item, state, light, time);
      break;
    case 'notice-board':
      drawNoticeBoard(ctx);
      break;
    case 'waystone':
      drawWaystone(ctx, item, state, light, time);
      break;
    case 'pole':
      drawPole(ctx, item);
      break;
    case 'signpost':
      sign(ctx, item.x, item.y, item.text, item.angle ?? 0);
      break;
    default:
      break;
  }
}

/** Every landmark part in view, each with the base y it should be sorted by. */
export function landmarkDrawables(world, view) {
  const items = [];
  const inView = (x, y, pad) => x > view.x0 - pad && x < view.x1 + pad && y > view.y0 - pad - 200 && y < view.y1 + pad;
  for (const l of world.landmarks) {
    if (!inView(l.x, l.y, 300)) continue;
    switch (l.id) {
      case 'lighthouse':
        items.push({ kind: 'lighthouse', x: l.x, y: l.y, ref: l });
        items.push({ kind: 'gulls', x: 520, y: 2500, count: 4 });
        break;
      case 'pier':
        items.push({ kind: 'pier-hut', x: 636, y: 2240, ref: l }, { kind: 'pier-lamp', x: 448, y: 2252 }, { kind: 'boat', x: 426, y: 2304 });
        items.push({ kind: 'gulls', x: 600, y: 2262, count: 6 });
        break;
      case 'lookout':
        items.push({ kind: 'signpost', x: 1618, y: 548, text: 'LOOKOUT', angle: 0 });
        items.push({ kind: 'lookout', x: l.x, y: l.y, ref: l });
        break;
      case 'springs':
        items.push({ kind: 'springs-gate', x: 2726, y: 1518, ref: l }, { kind: 'springs-lantern', x: 2690, y: 1516 });
        for (const [rx, ry, r, variant] of [[2656, 1548, 8, 1], [2760, 1576, 9, 3], [2800, 1516, 7, 0], [2688, 1468, 6, 2]]) items.push({ kind: 'rock', x: rx, y: ry, r, variant, moss: false });
        items.push({ kind: 'signpost', x: 2636, y: 1470, text: 'SPRINGS  →', angle: 0.2 });
        break;
      case 'windmill':
        items.push({ kind: 'windmill', x: l.x, y: l.y, ref: l });
        break;
      case 'observatory':
        items.push({ kind: 'observatory', x: l.x, y: l.y, ref: l });
        break;
      case 'colossus':
        items.push({ kind: 'signpost', x: 2204, y: 1550, text: 'CRATER  →', angle: -0.5 });
        items.push({ kind: 'colossus', x: l.x, y: l.y, ref: l });
        break;
      case 'crater':
        items.push({ kind: 'crater-post', x: 2440, y: 1250, ref: l });
        break;
      case 'bridge': {
        const b = world.bridge;
        items.push({ kind: 'bridge-north', x: b.x + Math.cos(b.angle) * 70, y: b.y + Math.sin(b.angle) * 70, ref: l });
        items.push({ kind: 'bridge-south', x: b.x - Math.cos(b.angle) * 70, y: b.y - Math.sin(b.angle) * 70, ref: l });
        break;
      }
      case 'quarry':
        items.push({ kind: 'signpost', x: 1400, y: 2496, text: 'QUARRY', angle: 0 });
        items.push({ kind: 'signpost', x: 1240, y: 2562, text: 'LIGHTHOUSE  →', angle: -0.12 });
        items.push({ kind: 'quarry-office', x: 1308, y: 2474, ref: l });
        items.push({ kind: 'quarry-garage', x: 1493, y: 2592, ref: l });
        items.push({ kind: 'quarry-crane', x: 1420, y: 2672, ref: l });
        break;
      case 'farm':
        items.push({ kind: 'signpost', x: 1092, y: 1636, text: '←  BARLOW FARM', angle: -0.3 });
        items.push({ kind: 'barn', x: 1000, y: 1610, ref: l }, { kind: 'silo', x: 1050, y: 1598 }, { kind: 'windpump', x: 930, y: 1604 });
        items.push({ kind: 'scarecrow', x: 958, y: 1628 }, { kind: 'cider-press', x: 1000, y: 1628 });
        break;
      case 'chapel':
        items.push({ kind: 'notice-board', x: 1632, y: 1748 });
        items.push({ kind: 'signpost', x: 1700, y: 1722, text: 'QUARRY  →', angle: 0.5 });
        items.push({ kind: 'signpost', x: 1690, y: 1716, text: '←  MILL', angle: -0.4 });
        items.push({ kind: 'chapel', x: l.x, y: l.y, ref: l });
        break;
      default:
        break;
    }
  }
  const b = world.bridge;
  if (inView(1532, 2068, 40)) items.push({ kind: 'signal-lamp', x: 1532, y: 2068 });
  for (const s of world.waystones) if (inView(s.x, s.y, 40)) items.push({ kind: 'waystone', x: s.x, y: s.y, ref: s });
  for (const v of world.vistas) if (inView(v.x, v.y, 40)) items.push({ kind: 'vista', x: v.x, y: v.y, ref: v });
  // Telegraph poles down the railway, skipping the stretch over the bridge.
  for (let i = 0; i < world.rail.length - 1; i++) {
    const [ax, ay] = world.rail[i];
    const [bx, by] = world.rail[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = 90; d < len; d += 170) {
      const x = ax + ((bx - ax) * d) / len + 13;
      const y = ay + ((by - ay) * d) / len + 13;
      if (Math.hypot(x - b.x, y - b.y) < 130 || !inView(x, y, 20)) continue;
      items.push({ kind: 'pole', x, y });
    }
  }
  return items;
}

/** Every bridge deck, drawn on the ground before anything stands on it. */
export function drawBridgeDeck(ctx, world) {
  for (const b of world.bridges) (b.rail ? drawRailDeck : drawStoneDeck)(ctx, b);
}

/** The stone road bridge over the river east of the Colossus, on the Springs Road. */
function drawStoneDeck(ctx, b) {
  const L = b.length;
  const W = b.width;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = 'rgba(20,24,30,0.25)';
  ctx.fillRect(-L / 2 + 4, -W / 2 + 6, L, W);
  ctx.fillStyle = '#a8a196';
  ctx.fillRect(-L / 2, -W / 2, L, W);
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  for (let u = -L / 2 + 4; u < L / 2; u += 12) ctx.fillRect(u, -W / 2, 1.5, W);
  ctx.fillStyle = rgb(ROAD.color);
  ctx.fillRect(-L / 2, -ROAD.width / 2, L, ROAD.width);
  ctx.fillStyle = '#7e786e';
  ctx.fillRect(-L / 2, -W / 2 - 6, L, 6);
  ctx.fillRect(-L / 2, W / 2, L, 6);
  ctx.fillStyle = '#c8c2b4';
  ctx.fillRect(-L / 2, -W / 2 - 6, L, 2);
  ctx.fillRect(-L / 2, W / 2, L, 2);
  ctx.restore();
}

/** The old railway deck the quarry road rides across the river. */
function drawRailDeck(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const L = b.length;
  const W = b.width;
  ctx.fillStyle = 'rgba(20,24,30,0.25)';
  ctx.fillRect(-L / 2 + 4, -W / 2 + 6, L, W);
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(-L / 2, -W / 2, L, W);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let u = -L / 2 + 6; u < L / 2; u += 9) ctx.fillRect(u, -W / 2, 1.5, W);
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(-L / 2, -W / 2 - 5, L, 5);
  ctx.fillRect(-L / 2, W / 2, L, 5);
  ctx.fillStyle = '#9a9a98';
  ctx.fillRect(-L / 2, -5, L, 2.5);
  ctx.fillRect(-L / 2, 2.5, L, 2.5);
  ctx.restore();
}
