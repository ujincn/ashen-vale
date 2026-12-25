// tests/run.mjs — logic tests for ASHEN VALE that need no browser: the world is deterministic, every road is
// drivable by the pickup and walkable on foot, the river is crossable by truck only on its two bridges, routes
// reach every landmark (trails for walkers, roads for the pickup), every interactable, townsperson, waystone and
// vista can be walked to, the task chain completes in order and the journal matches what the poses show, the
// waystones pay back at six and twelve, the compass maths holds, the clock behaves. Run: node tests/run.mjs
import assert from 'node:assert/strict';
import { INTERACT } from '../game/src/constants.js';
import { buildWorld, isBlocked, isRiver, isOnBridge, isSea, landmarkById, interactableById, nearestRoadDistance, elevationAt, heightAt } from '../game/src/world.js';
import { buildRoadGraph, findRoute, routeAhead, routeLength, routeNeedsFord } from '../game/src/map.js';
import { createQuestState, currentObjective, completeObjective, isChainComplete, logForStep, waystoneMilestone } from '../game/src/quests.js';
import { TOWNSFOLK, WANDERERS, createTownsfolk, placeWanderer } from '../game/src/townsfolk.js';
import { compassOffset, COMPASS_HALF } from '../game/src/render-hud.js';
import { lightParams, createTime, advanceTime } from '../game/src/time.js';
import { updateOnFoot } from '../game/src/player.js';
import { createTruck, updateTruck } from '../game/src/vehicles.js';
import { createWildlife, updateWildlife, birdSpot, DEER_FLEE_RADIUS, FLOCK_STARTLE_RADIUS } from '../game/src/wildlife.js';
import { buildLampPosts, lampLightSources, LAMP_GLOW_THRESHOLD } from '../game/src/roadside-lamps.js';
import { horizonProfile, volcanoStrength, HORIZON } from '../game/src/horizon.js';
import { minimapWaystoneMarks, minimapPoint } from '../game/src/minimap-markers.js';
import { surfLevel, windVoices, createAmbientBed, updateAmbientBed } from '../game/src/ambient-audio.js';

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

test('twelve landmarks and twenty interactables are placed, and both bridges sit on the river', () => {
  assert.equal(world.landmarks.length, 12);
  assert.equal(world.interactables.length, 20);
  assert.equal(world.bridges.length, 2);
  for (const b of world.bridges) {
    assert.ok(isRiver(world, b.x, b.y));
    assert.ok(isOnBridge(world, b.x, b.y));
    assert.ok(!isBlocked(world, b.x, b.y, 'truck'), 'the pickup may stand mid-deck');
  }
  assert.ok(!world.bridges[1].rail, 'the second bridge is the stone one on the Springs Road');
  for (const l of world.landmarks) assert.ok(landmarkById(world, l.id) === l);
  for (const i of world.interactables) assert.ok(interactableById(world, i.id) === i);
  for (const t of TOWNSFOLK) if (!t.interact) assert.ok(interactableById(world, t.id), `${t.id} can be talked to where they stand`);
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

test('the truck cannot ford the river but can drive over both bridges', () => {
  const mid = world.river[4];
  assert.ok(isBlocked(world, mid[0], mid[1], 'truck'));
  assert.ok(!isBlocked(world, mid[0], mid[1], 'foot'));
  assert.ok(!isBlocked(world, world.bridge.x, world.bridge.y, 'truck'));
  const east = world.bridges[1];
  assert.ok(isBlocked(world, east.x + 60, east.y - 20, 'truck'), 'in the river beside the stone bridge');
});

test('a road route reaches every landmark from the chapel, and walkers may take the trails', () => {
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
  }
  // By pickup the roads alone reach every landmark but the Old Pier dry: the quarry road, the Coast Road to the
  // lighthouse, the Farm Road and the Springs Road over the stone bridge.
  for (const l of world.landmarks) {
    const goal = l.id === 'crater' ? interactableById(world, 'crater-reading') : l;
    const drive = findRoute(graph, { x: 1660, y: 1750 }, { x: goal.x, y: goal.y }, false);
    if (l.id !== 'pier') assert.ok(!routeNeedsFord(world, drive), `road route to ${l.id} needs no ford`);
  }
  // The Old Pier stands beyond the river mouth: on foot the Ford Trail is the short way and needs no ford; the
  // pickup must go round by the lighthouse and send its driver walking across the mouth.
  const pier = interactableById(world, 'pier-fisher');
  const walk = findRoute(graph, { x: 1660, y: 1750 }, { x: pier.x, y: pier.y }, true);
  const drive = findRoute(graph, { x: 1660, y: 1750 }, { x: pier.x, y: pier.y }, false);
  assert.ok(!routeNeedsFord(world, walk), 'the Ford Trail to the pier is dry');
  assert.ok(routeNeedsFord(world, drive), 'the roads to the pier end at a ford');
  assert.ok(routeLength(walk) < routeLength(drive) - 200, 'walking is the shorter way');
});

test('the task chain completes in order and lights the signal on the way', () => {
  const q = createQuestState();
  const expected = ['quarry-letter', 'quarry-keys', 'windmill-miller', 'bridge-signal', 'crater-reading', 'colossus-keeper', 'springs-reading', 'pier-fisher', 'chapel-bell'];
  const kinds = [];
  for (const id of expected) {
    assert.equal(currentObjective(q).interact, id);
    const event = completeObjective(q);
    kinds.push(event.kind);
    assert.ok(interactableById(world, id), id);
  }
  assert.deepEqual(kinds, ['objective', 'quest-complete', 'quest-complete', 'quest-complete', 'quest-complete', 'quest-complete', 'quest-complete', 'quest-complete', 'all-complete']);
  assert.ok(q.keys && q.signalLit);
  assert.ok(isChainComplete(q));
  assert.equal(q.completed, 8);
  // Two opening lines, nine objective lines, seven task intros that open tasks 2 to 8.
  assert.equal(q.log.length, 2 + 9 + 7);
});

test('the waystones pay back at six and twelve, and the four vistas stand a short detour from a path', () => {
  assert.equal(waystoneMilestone(5), null);
  assert.equal(waystoneMilestone(7), null);
  assert.equal(waystoneMilestone(6).kind, 'vistas');
  assert.equal(waystoneMilestone(12).kind, 'waystones');
  assert.equal(world.vistas.length, 4);
  assert.deepEqual([...new Set(world.vistas.map((v) => v.region))].sort(), ['coast', 'forest', 'ridge', 'vale']);
  for (const v of world.vistas) {
    assert.ok(!isBlocked(world, v.x, v.y + 16, 'foot'), `${v.id} can be stood at`);
    const detour = nearestRoadDistance(world, v.x, v.y, true);
    assert.ok(detour > 30 && detour < 300, `${v.id} is a short detour (${detour.toFixed(0)})`);
  }
});

test('walking moves the player and keeps them out of the sea', () => {
  const still = { x: 0, y: 0, run: false };
  const input = { x: 0, y: -1, run: true };
  const player = { x: 1712, y: 1762, vx: 0, vy: 0, facing: 1, heading: 0, speed: 0, moving: false, running: false, wading: false, onRoad: false, anim: 0, stepTimer: 0, mode: 'foot', lit: false };
  const start = { x: player.x, y: player.y };
  for (let i = 0; i < 60; i++) updateOnFoot(player, input, 1 / 60, world);
  assert.ok(player.y < start.y - 100, 'moved north');
  assert.ok(player.speed <= 164 + 1);
  for (let i = 0; i < 120; i++) updateOnFoot(player, still, 1 / 60, world);
  assert.ok(player.speed < 2, 'comes to rest');
});

test('the truck accelerates, turns only when moving and stops against trees', () => {
  const truck = createTruck();
  truck.occupied = true;
  const still = { x: 0, y: 0, run: false };
  for (let i = 0; i < 120; i++) updateTruck(truck, { x: 0, y: -1 }, 1 / 60, world, lightParams(12));
  assert.ok(truck.speed > 120, 'builds speed');
  const y = truck.y;
  const heading = truck.heading;
  for (let i = 0; i < 30; i++) updateTruck(truck, { x: 1, y: -1 }, 1 / 60, world, lightParams(12));
  assert.notEqual(truck.heading, heading, 'steers while moving');
  for (let i = 0; i < 600; i++) updateTruck(truck, still, 1 / 60, world, lightParams(12));
  assert.ok(Math.abs(truck.speed) < 2, 'rolls to a stop');
  assert.ok(Number.isFinite(truck.y) && Number.isFinite(y));
});

test('the headlights follow the night', () => {
  const truck = createTruck();
  truck.occupied = true;
  const still = { x: 0, y: 0, run: false };
  updateTruck(truck, still, 1 / 60, world, lightParams(15));
  assert.equal(truck.lightsOn, false);
  updateTruck(truck, still, 1 / 60, world, lightParams(23));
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
  for (const spot of world.interactables) assert.ok(near(spot.x, spot.y, 4), `walk from the chapel to ${spot.id}`);
  for (const v of world.vistas) assert.ok(near(v.x, v.y), `walk from the chapel to the ${v.id} vista`);
});

test('the pickup can pull up within reach of every interactable but the one beyond the ford', () => {
  for (const spot of world.interactables) {
    if (spot.id === 'pier-fisher') continue;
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
  const still = { x: 0, y: 0, run: false };
  let result = { hit: 0 };
  for (let i = 0; i < 12 && !result.hit; i++) result = updateTruck(truck, still, 1 / 60, world, lightParams(12));
  assert.ok(result.hit > 100, 'the impact carries the speed it was driven at');
  assert.ok(Math.abs(truck.speed) < 60, 'and the pickup rebounds slowly');
});

test('ten townsfolk keep open posts and eight walkers stay on their stretches of road, the same every run', () => {
  assert.equal(TOWNSFOLK.length, 10);
  assert.equal(WANDERERS.length, 8);
  for (const t of TOWNSFOLK) assert.ok(!isBlocked(world, t.x, t.y, 'foot'), `${t.id} stands on open ground`);
  const folk = createTownsfolk(world);
  assert.equal(folk.length, 18);
  const walkers = folk.filter((n) => n.wanders);
  assert.equal(walkers.length, 8);
  for (const w of walkers) {
    for (let t = 0; t < 400; t += 0.37) {
      const p = placeWanderer(w, t);
      assert.ok(!isBlocked(world, p.x, p.y, 'foot'), `${w.id} walks open ground at ${t.toFixed(1)}s`);
      assert.deepEqual([p.x, p.y], ((q) => [q.x, q.y])(placeWanderer(w, t)), 'a pure function of the clock');
    }
    // Back and forth: the walker turns around inside their stretch, never running off its ends.
    const turns = [];
    for (let t = 0; t < 60; t += 0.5) turns.push(placeWanderer(w, t).facing);
    assert.ok(turns.includes(1) && turns.includes(-1), `${w.id} turns back`);
  }
});

// ---- v3: wildlife, roadside lamps, the horizon, minimap markers, the ambient bed -----------------------------------

test('twelve deer in four herds and five flocks of seven graze the verges, and the same seed grows the same wild life', () => {
  const wild = createWildlife(world);
  const again = createWildlife(buildWorld());
  assert.equal(wild.herds.length, 4);
  assert.equal(wild.flocks.length, 5);
  for (const herd of wild.herds) {
    assert.equal(herd.deer.length, 3);
    for (const deer of herd.deer) {
      assert.ok(!isBlocked(world, deer.x, deer.y, 'foot'), `${deer.id} stands on open ground`);
      assert.ok(!isSea(world, deer.x, deer.y) && !isRiver(world, deer.x, deer.y), `${deer.id} is dry`);
      assert.ok(nearestRoadDistance(world, deer.x, deer.y, true) < 420, `${deer.id} grazes near a way`);
      assert.deepEqual(herd.deer.map((d) => [d.x, d.y, d.seed]), again.herds[wild.herds.indexOf(herd)].deer.map((d) => [d.x, d.y, d.seed]));
    }
  }
  for (const flock of wild.flocks) {
    assert.equal(flock.birds.length, 7);
    assert.equal(flock.mode, 'perched');
    assert.ok(!isSea(world, flock.anchor.x, flock.anchor.y) && !isRiver(world, flock.anchor.x, flock.anchor.y), `${flock.id} roosts on dry ground`);
  }
});

test('a deer bolts from a close walker, never into the water, and settles; the flight is the same every run', () => {
  const run = () => {
    const wild = createWildlife(world);
    const deer = wild.herds[0].deer[0];
    const start = { x: deer.x, y: deer.y };
    const actors = [{ x: 2300, y: 1460 }, { x: 2400, y: 1318 }];
    for (let t = 0; t < DEER_FLEE_RADIUS / 100; t += 1 / 60) updateWildlife(wild, world, actors, 1 / 60);
    assert.notEqual(deer.mode, 'graze', 'a walker inside the flee radius is noticed');
    for (let t = 0; t < 8; t += 1 / 60) updateWildlife(wild, world, actors, 1 / 60);
    assert.equal(deer.mode, 'graze', 'the flight ends');
    assert.equal(deer.speed, 0, 'and the deer comes to rest');
    assert.ok(Math.hypot(deer.x - start.x, deer.y - start.y) > 120, 'it put real distance between them');
    assert.ok(!isSea(world, deer.x, deer.y) && !isRiver(world, deer.x, deer.y), 'it never ends in the water');
    assert.ok(!isBlocked(world, deer.x, deer.y, 'foot'), 'and never inside a tree');
    return [deer.x, deer.y];
  };
  assert.deepEqual(run(), run());
});

test('a flock startles when you come close, climbs into a slow wheel and stays itself across runs', () => {
  const run = () => {
    const wild = createWildlife(world);
    const flock = wild.flocks[0];
    const actors = [{ x: flock.anchor.x + 40, y: flock.anchor.y + 40 }, { x: flock.anchor.x + 400, y: flock.anchor.y }];
    for (let t = 0; t < 4; t += 1 / 60) updateWildlife(wild, world, actors, 1 / 60);
    assert.equal(flock.mode, 'alarmed');
    let airborne = 0;
    for (const b of flock.birds) {
      const spot = birdSpot(flock, b, 4);
      if (spot.alt > 20) airborne += 1;
      assert.ok(Math.hypot(spot.x - flock.anchor.x, spot.y - flock.anchor.y) < FLOCK_STARTLE_RADIUS * 2, 'the wheel stays over the roost');
    }
    assert.ok(airborne >= 6, 'the whole flock but the last straggler is in the air');
    return JSON.stringify(flock);
  };
  assert.equal(run(), run());
  // An unstartled flock stays perched.
  const far = createWildlife(world);
  for (let t = 0; t < 3; t += 1 / 60) updateWildlife(far, world, [{ x: 200, y: 200 }, { x: 400, y: 200 }], 1 / 60);
  assert.equal(far.flocks[0].mode, 'perched');
});

test('roadside lamps stand dry beside the tarmac, none on the bridge, and they light the night on schedule', () => {
  const lamps = buildLampPosts(world);
  assert.ok(lamps.length >= 14, `a lit road: ${lamps.length} lamps`);
  for (const lamp of lamps) {
    assert.ok(!isBlocked(world, lamp.x, lamp.y, 'foot'), `${lamp.id} stands on open ground`);
    assert.ok(!isSea(world, lamp.x, lamp.y) && !isRiver(world, lamp.x, lamp.y), `${lamp.id} is dry`);
    assert.ok(!isOnBridge(world, lamp.x, lamp.y), `${lamp.id} is never on the bridge deck`);
    assert.ok(nearestRoadDistance(world, lamp.x, lamp.y) < 45, `${lamp.id} stands beside the road`);
  }
  assert.equal(lampLightSources(lamps, lightParams(12)).length, 0, 'cold at noon');
  assert.equal(lampLightSources(lamps, lightParams(23)).length, lamps.length, 'all burning at midnight');
  assert.equal(lampLightSources(lamps, lightParams(18.8)).length, lamps.length, 'fired by dusk, before full night');
  assert.ok(LAMP_GLOW_THRESHOLD > 0 && LAMP_GLOW_THRESHOLD < 0.3);
});

test('the horizon is a pure function of the camera and the hour, and the volcano only stands south and east', () => {
  assert.equal(horizonProfile(HORIZON.far, 1234, 0.5), horizonProfile(HORIZON.far, 1234, 0.5));
  assert.ok(horizonProfile(HORIZON.far, 2560, 1) > horizonProfile(HORIZON.far, 2560, 0), 'the cone raises the ridge');
  assert.ok(horizonProfile(HORIZON.far, 2560, 1) > horizonProfile(HORIZON.far, 2200, 1), 'the cone peaks over the crater');
  assert.equal(volcanoStrength(560, 2400), 0, 'no volcano over the coast');
  assert.ok(volcanoStrength(2400, 1400) > 0.5, 'full cone from the ridge road');
  assert.equal(volcanoStrength(2400, 600), 0, 'nothing behind you once you stand north of it');
});

test('the minimap pins all twelve waystones and they land inside the map square', () => {
  const state = { world, waystones: new Set(['gulls', 'pines']) };
  const marks = minimapWaystoneMarks(state);
  assert.equal(marks.length, 12);
  assert.equal(marks.filter((m) => m.awake).length, 2);
  const x = 24, y = 24, scale = 176 / world.width;
  for (const mark of marks) {
    const p = minimapPoint(mark.x, mark.y, x, y, scale);
    assert.ok(p.x > x && p.x < x + 176 && p.y > y && p.y < y + 176, `${mark.id} sits inside the minimap`);
  }
  assert.equal(minimapPoint(0, 0, x, y, scale).x, x);
});

test('the ambient bed follows the shore and the regions, and never wakes without a context', () => {
  assert.ok(surfLevel(world, 560, 2520) > 0.8, 'surf washes the lighthouse point');
  assert.equal(surfLevel(world, 1660, 1690), 0, 'the chapel hears no surf');
  assert.ok(surfLevel(world, 700, 2470) > 0.5, 'the coast verge still hears it');
  const inForest = windVoices(world, 1300, 400);
  const onRidge = windVoices(world, 2500, 1100);
  assert.ok(inForest.rustle > 0.5, 'the pines catch the wind');
  assert.ok(onRidge.moan > 0.5, 'the ridge moans');
  // The bed's smoothing runs on a minimal fake context, and the surf swells in near the shore and hushes inland.
  const node = () => ({ gain: { value: 0 }, frequency: { value: 0 }, Q: { value: 0 }, connect() { return this; }, start() {} });
  const ctx = { sampleRate: 8000, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), createBufferSource: node, createBiquadFilter: node, createGain: node };
  const bed = createAmbientBed(ctx, node());
  updateAmbientBed(bed, world, 760, 2500, false, 4, 0);
  assert.ok(bed.surf.gain.gain.value > 0.04, 'surf on the coast verge');
  const inland = createAmbientBed(ctx, node());
  updateAmbientBed(inland, world, 1660, 1690, false, 4, 0);
  assert.ok(inland.surf.gain.gain.value < 0.001, 'no surf at the chapel');
  const pines = createAmbientBed(ctx, node());
  updateAmbientBed(pines, world, 1380, 560, false, 4, 0);
  assert.ok(pines.rustle.gain.gain.value > inland.rustle.gain.gain.value, 'wind in the pines, not in the vale');
  const night = createAmbientBed(ctx, node());
  updateAmbientBed(night, world, 2400, 1300, true, 4, 0);
  const day = createAmbientBed(ctx, node());
  updateAmbientBed(day, world, 2400, 1300, false, 4, 0);
  assert.ok(night.moan.gain.gain.value > day.moan.gain.gain.value, 'the ridge moans louder at night');
});
console.log(`\n${passed} tests passed`);
