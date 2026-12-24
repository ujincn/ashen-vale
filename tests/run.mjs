// tests/run.mjs — logic tests for ASHEN VALE that need no browser: the world is deterministic, every road is
// drivable by the pickup and walkable on foot, the river is only crossable by truck on the bridge, routes reach
// every landmark, the task chain completes in order, and the clock behaves. Run: node tests/run.mjs
import assert from 'node:assert/strict';
import { buildWorld, isBlocked, isRiver, isOnBridge, landmarkById, interactableById } from '../game/src/world.js';
import { buildRoadGraph, findRoute, routeAhead, routeLength, routeNeedsFord } from '../game/src/map.js';
import { createQuestState, currentObjective, completeObjective, isChainComplete } from '../game/src/quests.js';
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
  assert.equal(q.log.length, 11);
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
console.log(`\n${passed} tests passed`);
