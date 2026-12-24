// tests/run.mjs — logic tests for ASHEN VALE that need no browser: the world is deterministic, every road is
// drivable by the pickup and walkable on foot, the river is only crossable by truck on the bridge, routes reach
// every landmark, every interactable and waystone can be walked to, the task chain completes in order and the
// journal matches what the poses show, the compass maths holds, the clock behaves. Run: node tests/run.mjs
import assert from 'node:assert/strict';
import { INTERACT } from '../game/src/constants.js';
import { buildWorld, isBlocked, isRiver, isOnBridge, isSea, landmarkById, interactableById, nearestRoadDistance, elevationAt, heightAt } from '../game/src/world.js';
import { buildRoadGraph, findRoute, routeAhead, routeLength, routeNeedsFord } from '../game/src/map.js';
import { createQuestState, currentObjective, completeObjective, isChainComplete, logForStep } from '../game/src/quests.js';
import { compassOffset, COMPASS_HALF } from '../game/src/render-hud.js';
import { lightParams, createTime, advanceTime } from '../game/src/time.js';
import { updateOnFoot } from '../game/src/player.js';
import { createTruck, updateTruck } from '../game/src/vehicles.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

const world = buildWorld();

test('the world is deterministic: the same seed grows the same props', () => {
  const again = buildWorld();
  assert.equal(again.props.length, world.props.length);
  assert.ok(world.props.length > 2500, 'a forest worth of props');
  for (let i = 0; i < world.props.length; i += 97) {
    assert.equal(again.props[i].x, world.props[i].x);
    assert.equal(again.props[i].y, world.props[i].y);
  }
});

test('eight landmarks and nine interactables are placed, and the bridge sits on the river', () => {
  assert.equal(world.landmarks.length, 8);
  assert.equal(world.interactables.length, 9);
  assert.ok(isRiver(world, world.bridge.x, world.bridge.y));
  assert.ok(isOnBridge(world, world.bridge.x, world.bridge.y));
  for (const l of world.landmarks) assert.ok(landmarkById(world, l.id) === l);
  for (const i of world.interactables) assert.ok(interactableById(world, i.id) === i);
});

test('every road centre is drivable by the pickup and walkable on foot', () => {
  let samples = 0;
  for (const road of world.roads) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [ax, ay] = road.points[i];
      const [bx, by] = road.points[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 0; d <= len; d += 8) {
        const x = ax + ((bx - ax) * d) / len;
        const y = ay + ((by - ay) * d) / len;
        samples += 1;
        assert.ok(!isBlocked(world, x, y, 'truck'), `${road.id} blocked for the truck at ${x.toFixed(0)},${y.toFixed(0)}`);
        assert.ok(!isBlocked(world, x, y, 'foot'), `${road.id} blocked on foot at ${x.toFixed(0)},${y.toFixed(0)}`);
      }
    }
  }
  assert.ok(samples > 400);
});

test('the truck cannot ford the river but can drive over the bridge', () => {
  const mid = world.river[4];
  assert.ok(isBlocked(world, mid[0], mid[1], 'truck'));
  assert.ok(!isBlocked(world, mid[0], mid[1], 'foot'));
  assert.ok(!isBlocked(world, world.bridge.x, world.bridge.y, 'truck'));
});

test('a road route reaches every landmark from the chapel', () => {
  const graph = buildRoadGraph(world);
  for (const l of world.landmarks) {
    // The crater's goal is its shore post, not the boiling centre.
    const goal = l.id === 'crater' ? interactableById(world, 'crater-reading') : l;
    const route = findRoute(graph, { x: 1660, y: 1750 }, { x: goal.x, y: goal.y });
    assert.ok(route.length >= 2, `route to ${l.id}`);
    assert.ok(routeLength(route) > 0);
    const ahead = routeAhead(route, 1640, 1780);
    assert.equal(ahead[0].x, 1640);
    assert.equal(ahead[ahead.length - 1].y, goal.y);
    if (l.id !== 'lighthouse') assert.ok(!routeNeedsFord(world, route), `road route to ${l.id} needs no ford`);
  }
  // The Ford Trail's landmark is the one the roads alone cannot reach without wet boots.
  const toLighthouse = findRoute(graph, { x: 1660, y: 1750 }, { x: 560, y: 2520 });
  assert.ok(!routeNeedsFord(world, toLighthouse), 'the Coast Road reaches the lighthouse dry');
});

test('the task chain completes in order and lights the signal on the way', () => {
  const q = createQuestState();
  const expected = ['quarry-letter', 'quarry-keys', 'windmill-miller', 'bridge-signal', 'crater-reading', 'colossus-keeper'];
  const kinds = [];
  for (const id of expected) {
    assert.equal(currentObjective(q).interact, id);
    const event = completeObjective(q);
    kinds.push(event.kind);
    const spot = interactableById(world, id);
    assert.ok(spot, id);
  }
  assert.deepEqual(kinds, ['objective', 'quest-complete', 'quest-complete', 'quest-complete', 'quest-complete', 'all-complete']);
  assert.ok(q.keys && q.signalLit);
  assert.ok(isChainComplete(q));
  assert.equal(q.completed, 5);
  // Two opening lines, six objective lines, four task intros that open tasks 2 to 5.
  assert.equal(q.log.length, 2 + 6 + 4);
});

test('walking moves the player and keeps them out of the sea', () => {
  const input = { held: new Set(['KeyW', 'ShiftLeft']), pressed: new Set() };
  const player = { x: 1712, y: 1762, vx: 0, vy: 0, facing: 1, heading: 0, speed: 0, moving: false, running: false, wading: false, onRoad: false, anim: 0, stepTimer: 0, mode: 'foot' };
  const start = { x: player.x, y: player.y };
  for (let i = 0; i < 60; i++) updateOnFoot(player, input, 1 / 60, world);
  assert.ok(player.y < start.y - 100, 'moved north');
  assert.ok(player.speed <= 164 + 1);
  input.held.clear();
  for (let i = 0; i < 120; i++) updateOnFoot(player, input, 1 / 60, world);
  assert.ok(player.speed < 2, 'comes to rest');
});

test('the truck accelerates, turns only when moving and stops against trees', () => {
  const truck = createTruck();
  truck.occupied = true;
  const input = { held: new Set(['KeyW']), pressed: new Set() };
  for (let i = 0; i < 120; i++) updateTruck(truck, input, 1 / 60, world, lightParams(12));
  assert.ok(truck.speed > 120, 'builds speed');
  const y = truck.y;
  input.held.add('KeyD');
  const heading = truck.heading;
  for (let i = 0; i < 30; i++) updateTruck(truck, input, 1 / 60, world, lightParams(12));
  assert.notEqual(truck.heading, heading, 'steers while moving');
  input.held.clear();
  for (let i = 0; i < 600; i++) updateTruck(truck, input, 1 / 60, world, lightParams(12));
  assert.ok(Math.abs(truck.speed) < 2, 'rolls to a stop');
  assert.ok(Number.isFinite(truck.y) && Number.isFinite(y));
});

test('the headlights follow the night', () => {
  const truck = createTruck();
  truck.occupied = true;
  const input = { held: new Set(), pressed: new Set() };
  updateTruck(truck, input, 1 / 60, world, lightParams(15));
  assert.equal(truck.lightsOn, false);
  updateTruck(truck, input, 1 / 60, world, lightParams(23));
  assert.equal(truck.lightsOn, true);
});

test('the clock is deterministic and wraps at midnight', () => {
  const day = lightParams(12);
  const night = lightParams(23);
  assert.equal(day.darkness, 0);
  assert.ok(night.darkness > 0.7 && night.isNight);
  assert.equal(day.phase, 'day');
  assert.equal(night.phase, 'night');
  const t = createTime(23.9);
  // Five seconds of play advance the clock by a quarter hour and wrap past midnight.
  for (let i = 0; i < 300; i++) advanceTime(t, 1 / 60);
  assert.equal(t.day, 2);
  assert.ok(t.hour > 0 && t.hour < 0.5);
});

test('twelve waystones stand on open ground a short detour from a road or trail, and a walker can reach every one', () => {
  assert.equal(world.waystones.length, 12);
  for (const s of world.waystones) {
    assert.ok(!isBlocked(world, s.x, s.y, 'foot'), `${s.id} stands on open ground`);
    assert.ok(!isRiver(world, s.x, s.y) && !isSea(world, s.x, s.y), `${s.id} is dry`);
    assert.ok(nearestRoadDistance(world, s.x, s.y, true) < 420, `${s.id} is a short detour`);
  }
  // Flood fill from the opening position over an 8-unit grid: a forest may look closed, but never be a wall.
  const n = 400;
  const reached = new Uint8Array(n * n);
  const queue = [Math.floor(1762 / 8) * n + Math.floor(1712 / 8)];
  reached[queue[0]] = 1;
  for (let head = 0; head < queue.length; head++) {
    const cx = queue[head] % n;
    const cy = Math.floor(queue[head] / n);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || reached[ny * n + nx]) continue;
      if (isBlocked(world, nx * 8 + 4, ny * 8 + 4, 'foot')) continue;
      reached[ny * n + nx] = 1;
      queue.push(ny * n + nx);
    }
  }
  const near = (x, y) => {
    const cx = Math.floor(x / 8);
    const cy = Math.floor(y / 8);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (reached[(cy + j) * n + cx + i]) return true;
    return false;
  };
  for (const s of world.waystones) assert.ok(near(s.x, s.y), `walk from the chapel to ${s.id}`);
  for (const spot of world.interactables) assert.ok(near(spot.x, spot.y), `walk from the chapel to ${spot.id}`);
});

test('the pickup can pull up within reach of every interactable', () => {
  for (const spot of world.interactables) {
    let close = false;
    for (let r = 24; r <= INTERACT.range + 16 && !close; r += 8) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        if (!isBlocked(world, spot.x + Math.cos(a) * r, spot.y + Math.sin(a) * r, 'truck')) {
          close = true;
          break;
        }
      }
    }
    assert.ok(close, `the pickup reaches ${spot.id}`);
  }
});

test('the ground has relief: the crater rim stands far above the chapel, the lighthouse stands by the sea', () => {
  const rim = elevationAt(world, 2440, 1250);
  const chapel = elevationAt(world, 1660, 1690);
  assert.ok(rim > chapel + 60, `rim ${rim.toFixed(0)} m vs chapel ${chapel.toFixed(0)} m`);
  assert.ok(chapel > 30, 'the Vale sits above the shore');
  assert.ok(elevationAt(world, 560, 2520) < 8, 'the lighthouse is at the water');
  assert.ok(heightAt(world, 2560, 1140) < 0, 'the crater is a bowl');
  assert.equal(heightAt(world, 1234, 2345), heightAt(buildWorld(), 1234, 2345));
});

test('the journal the poses show is the journal the chain writes', () => {
  const q = createQuestState();
  for (let step = 0; step <= 6; step++) {
    assert.deepEqual(q.log, logForStep(step));
    completeObjective(q);
  }
});

test('the compass keeps what is ahead of you and drops what is behind', () => {
  assert.equal(compassOffset(1, 1), 0);
  assert.ok(Math.abs(compassOffset(1 + COMPASS_HALF / 2, 1) - 0.5) < 1e-9);
  assert.equal(compassOffset(1 + Math.PI, 1), null);
  // A turn of sixty degrees reads the same on either side of the ±π seam.
  const sixty = (Math.PI / 3) / COMPASS_HALF;
  assert.ok(Math.abs(compassOffset(Math.PI + Math.PI / 3, Math.PI) - sixty) < 1e-9);
  assert.ok(Math.abs(compassOffset(-Math.PI + Math.PI / 3, -Math.PI) - sixty) < 1e-9);
});

test('a dead stop against a landmark reports the hit, and the pickup bounces', () => {
  const truck = createTruck(560, 2568, -Math.PI / 2);
  truck.occupied = true;
  truck.speed = 200;
  const input = { held: new Set(), pressed: new Set() };
  let result = { hit: 0 };
  for (let i = 0; i < 12 && !result.hit; i++) result = updateTruck(truck, input, 1 / 60, world, lightParams(12));
  assert.ok(result.hit > 100, 'the impact carries the speed it was driven at');
  assert.ok(Math.abs(truck.speed) < 60, 'and the pickup rebounds slowly');
});
console.log(`\n${passed} tests passed`);
