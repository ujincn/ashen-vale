// player.js — the walker: two movement sets live in the game (this one on foot, vehicles.js for the pickup).
// On foot the body accelerates toward the held direction with a little inertia, runs with Shift, is quicker on
// roads, slower in the river (wading), and slides along whatever blocks it. The game hands in the movement order
// ({ x, y, run }) so this module needs to know nothing about the keyboard.
import { PLAYER } from './constants.js';
import { isBlocked, isWading, nearestRoadDistance } from './world.js';

export function createPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, facing: 1, heading: -Math.PI / 2, speed: 0, moving: false, running: false, wading: false, onRoad: false, anim: 0, stepTimer: 0, mode: 'foot', lit: false };
}

/** Axis-separated move with sliding: try the full step, then each axis alone, so bodies glide along walls. */
export function moveWithCollision(body, dx, dy, world, mode) {
  // A component under a millionth of a unit is rounding, not movement: a head-on stop must still register.
  if (Math.abs(dx) < 1e-6) dx = 0;
  if (Math.abs(dy) < 1e-6) dy = 0;
  if (!isBlocked(world, body.x + dx, body.y + dy, mode)) {
    body.x += dx;
    body.y += dy;
    return true;
  }
  let moved = false;
  if (dx !== 0 && !isBlocked(world, body.x + dx, body.y, mode)) {
    body.x += dx;
    moved = true;
  } else if (dx !== 0) body.vx = 0;
  if (dy !== 0 && !isBlocked(world, body.x, body.y + dy, mode)) {
    body.y += dy;
    moved = true;
  } else if (dy !== 0) body.vy = 0;
  return moved;
}

export function updateOnFoot(player, move, dt, world) {
  player.running = move.run;
  const wading = isWading(world, player.x, player.y);
  const onRoad = !wading && nearestRoadDistance(world, player.x, player.y, true) < 15;
  let topSpeed = player.running ? PLAYER.runSpeed : PLAYER.walkSpeed;
  if (wading) topSpeed *= PLAYER.wadeFactor;
  else if (onRoad) topSpeed *= PLAYER.roadFactor;
  if (player.lit) topSpeed *= PLAYER.litStride;
  let tx = 0;
  let ty = 0;
  const len = Math.hypot(move.x, move.y);
  if (len > 0) {
    tx = (move.x / len) * topSpeed;
    ty = (move.y / len) * topSpeed;
    player.heading = Math.atan2(ty, tx);
    if (move.x !== 0) player.facing = move.x > 0 ? 1 : -1;
  }
  const k = 1 - Math.exp(-dt * PLAYER.accel);
  player.vx += (tx - player.vx) * k;
  player.vy += (ty - player.vy) * k;
  moveWithCollision(player, player.vx * dt, player.vy * dt, world, 'foot');
  player.speed = Math.hypot(player.vx, player.vy);
  player.moving = player.speed > 10;
  player.wading = wading;
  player.onRoad = onRoad;
  player.anim += dt * (player.speed / PLAYER.walkSpeed) * 1.5;
  player.stepTimer -= dt * (player.speed / PLAYER.walkSpeed);
  return { stepped: player.moving && player.stepTimer <= 0, wading };
}
