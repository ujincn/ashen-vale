// vehicles.js — the quarry pickup: a state machine for keys, occupancy and lights, and the driving physics.
// The truck has weight: it builds speed slowly, drifts wide when you turn too fast, brakes faster than it
// accelerates, cannot leave roads and clearings (trees stop it), and cannot ford the river (only the bridge).
import { TRUCK } from './constants.js';
import { isBlocked, isOnBridge, nearestRoadDistance } from './world.js';
import { moveWithCollision } from './player.js';

export function createTruck(x = TRUCK.start.x, y = TRUCK.start.y, heading = TRUCK.start.heading) {
  return { x, y, vx: 0, vy: 0, heading, steer: 0, speed: 0, throttle: 0, occupied: false, lightsOn: false, lightsForced: null, braking: false, onRoad: false, dustTimer: 0, horn: 0, wheelSpin: 0 };
}

export function occupyTruck(truck) {
  truck.occupied = true;
}

export function vacateTruck(truck) {
  truck.occupied = false;
  truck.throttle = 0;
  truck.steer = 0;
}

/**
 * Advance the truck by dt. With a driver it reads the movement order ({ x, y, run }: y < 0 forward, y > 0
 * brake-then-reverse, x steer); without one it rolls to a stop. Returns { dust, skid, hit } so the game can spawn
 * particles and sound, and shake the world when the pickup is brought to a dead stop (hit is the speed it
 * carried, or 0).
 */
export function updateTruck(truck, move, dt, world, light) {
  let dust = false;
  let skid = false;
  let hit = 0;
  if (truck.occupied) {
    const forward = move.y < 0 ? 1 : 0;
    const back = move.y > 0 ? 1 : 0;
    truck.braking = back === 1 && truck.speed > 5;
    if (forward) truck.speed += TRUCK.accel * dt * Math.max(0.15, 1 - Math.abs(truck.speed) / TRUCK.maxSpeed);
    if (back) {
      if (truck.speed > 5) truck.speed -= 480 * dt;
      else truck.speed -= TRUCK.accel * 0.7 * dt;
    }
    truck.steer += (move.x - truck.steer) * (1 - Math.exp(-dt * 6));
    const grip = Math.min(1, Math.abs(truck.speed) / 90);
    truck.heading += truck.steer * TRUCK.turnRate * dt * grip * Math.sign(truck.speed || 1);
    truck.throttle = forward;
    skid = truck.braking && Math.abs(truck.speed) > 180;
  } else {
    truck.braking = false;
    truck.throttle = 0;
    truck.steer *= Math.exp(-dt * 3);
  }
  truck.speed -= truck.speed * TRUCK.drag * dt;
  if (!truck.occupied || (truck.throttle === 0 && !truck.braking && Math.abs(truck.speed) < 4)) truck.speed *= Math.exp(-dt * 1.6);
  truck.speed = Math.max(-TRUCK.reverseSpeed, Math.min(TRUCK.maxSpeed, truck.speed));
  const moved = moveWithCollision(truck, Math.cos(truck.heading) * truck.speed * dt, Math.sin(truck.heading) * truck.speed * dt, world, 'truck');
  if (!moved) {
    hit = Math.abs(truck.speed) > 70 ? Math.abs(truck.speed) : 0;
    truck.speed *= -0.25;
  }
  truck.onRoad = nearestRoadDistance(world, truck.x, truck.y, false) < 18 || isOnBridge(world, truck.x, truck.y);
  truck.wheelSpin += (truck.speed / 12) * dt;
  truck.lightsOn = truck.lightsForced === null ? light.isNight : truck.lightsForced;
  truck.dustTimer -= dt;
  if (Math.abs(truck.speed) > 70 && truck.dustTimer <= 0) {
    truck.dustTimer = truck.onRoad ? 0.07 : 0.035;
    dust = true;
  }
  return { dust, skid, hit };
}

/** Speed for the dashboard, in km/h. */
export function truckKmh(truck) {
  return Math.round(Math.abs(truck.speed) * 0.45);
}
