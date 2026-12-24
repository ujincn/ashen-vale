// game.js — the state of a run and its fixed-step update: time, input routing (map, journal, lights, horn),
// movement on foot or in the pickup, interactions with E and who says what, discovery of landmarks and the
// waking of waystones, the region you walk into, the route to the objective, the camera, particles, the
// completion banner and the audio beds.
import { CAMERA, INTERACT, DISCOVER_RANGE, TRUCK, WAYSTONE, REGIONS } from './constants.js';
import { buildWorld, isBlocked, regionAt } from './world.js';
import { buildRoadGraph, findRoute, routeAhead, routeLength, routeNeedsFord, setWaypoint, clearWaypoint } from './map.js';
import { createQuestState, currentObjective, completeObjective, logDiscovery } from './quests.js';
import { objectivePosition, DISCOVERIES } from './quest-data.js';
import { createPlayer, updateOnFoot } from './player.js';
import { createTruck, updateTruck, occupyTruck, vacateTruck } from './vehicles.js';
import { createTime, advanceTime, lightParams } from './time.js';
import { createParticles, emit, updateParticles, updateAmbient } from './particles.js';
import { createAudio, playSound, updateAudio } from './audio.js';
import { consumePress } from './input.js';
import { renderTerrainLayer } from './render-terrain.js';
import { buildParchment, mapToWorld } from './render-hud.js';

export const START = { x: 1712, y: 1762 };

// What an interactable says when it is not the current objective: a line for the journal, logged once.
const FLAVOR = {
  'quarry-letter': 'The foreman is out. A notice on the office door reads: “Back soon.”',
  'quarry-keys': 'The garage is locked until the foreman hands over the keys.',
  'windmill-miller': 'The miller is busy with the sails. “Come back with a countersign.”',
  'bridge-signal': 'The signal lamp is cold. Its oil reservoir is empty.',
  'crater-reading': 'The water hisses against the shore. You would need a thermometer to read it.',
  'colossus-keeper': 'The Keeper watches the crater and says nothing yet.',
};

const ACTIONS = {
  'quarry-letter': 'Pick up the sealed letter',
  'quarry-keys': 'Take the pickup keys',
  'windmill-miller': 'Give the countersign: EMBER',
  'bridge-signal': 'Repair the signal lamp',
  'crater-reading': 'Take the water reading',
  'colossus-keeper': 'Deliver the reading',
  'chapel-bell': 'Ring the chapel bell',
  'lighthouse-door': 'Climb to the lamp room',
  'observatory-scope': 'Look through the telescope',
};

// Who the dialogue panel names when a task moves or a flavour line is spoken.
const SPEAKERS = { 'quarry-letter': 'THE FOREMAN', 'quarry-keys': 'THE FOREMAN', 'windmill-miller': 'THE MILLER', 'colossus-keeper': 'THE KEEPER' };

// One line for the toast that greets you at the border of each region.
const REGION_LINES = {
  coast: 'Salt wind, a turning lamp and the long road to the quarry.',
  forest: 'Pines to the horizon, and a miller who trades in countersigns.',
  ridge: 'The mountain\'s burnt shoulder, warm underfoot.',
  vale: 'The crossroads of the Vale: chapel bells and the old railway.',
};

export function createGame({ seed, shot = null } = {}) {
  const world = buildWorld(seed);
  const player = createPlayer(START.x, START.y);
  const truck = createTruck();
  const state = {
    seed: world.seed,
    world,
    player,
    truck,
    time: createTime(),
    quests: createQuestState(),
    particles: createParticles(world.seed),
    audio: createAudio(),
    npcs: [
      { kind: 'npc', id: 'miller', outfit: 'miller', x: 1262, y: 874, facing: 1, interact: 'windmill-miller' },
      { kind: 'npc', id: 'keeper', outfit: 'keeper', x: 2170, y: 1550, facing: -1, interact: 'colossus-keeper' },
      { kind: 'npc', id: 'foreman', outfit: 'foreman', x: 1332, y: 2502, facing: 1, interact: 'quarry-letter' },
    ],
    camera: { x: player.x, y: player.y, zoom: CAMERA.footZoom },
    mapOpen: false,
    journalOpen: false,
    waypoint: null,
    route: [],
    routeAhead: [],
    routeLength: 0,
    routeTimer: 0,
    needsFord: false,
    banner: null,
    bannerTime: 99,
    prompt: null,
    toast: null,
    toastTime: 99,
    dialogue: null,
    dialogueTime: 99,
    shake: 0,
    waystones: new Set(),
    region: regionAt(world, START.x, START.y),
    discovered: new Set(['chapel']),
    seen: new Set(),
    graph: buildRoadGraph(world),
    terrain: renderTerrainLayer(world),
    parchment: buildParchment(520),
    lightLayer: null,
    shot,
    freezeActors: false,
    view: { w: 1280, h: 720 },
    elapsed: 0,
    events: [],
  };
  recomputeRoute(state);
  return state;
}

/** What E would do right now: the current objective if it is in reach (even from the pickup's window), else the
 * nearest interactable in range, else the truck. */
export function nearestInteractable(state) {
  const { player, truck, quests } = state;
  const objective = currentObjective(quests);
  if (player.mode === 'truck') {
    if (objective) {
      const spot = state.world.interactables.find((i) => i.id === objective.interact);
      if (spot && Math.hypot(spot.x - player.x, spot.y - player.y) < INTERACT.range + 20) {
        return { kind: 'interact', id: spot.id, label: ACTIONS[spot.id], x: spot.x, y: spot.y, objective: true };
      }
    }
    return { kind: 'truck', id: 'truck', label: 'Get out of the pickup', x: truck.x, y: truck.y };
  }
  let best = null;
  let bestD = INTERACT.range;
  for (const spot of state.world.interactables) {
    const d = Math.hypot(spot.x - player.x, spot.y - player.y);
    if (d >= bestD) continue;
    const isObjective = objective && objective.interact === spot.id;
    bestD = d;
    best = { kind: 'interact', id: spot.id, label: isObjective ? ACTIONS[spot.id] : ACTIONS[spot.id], x: spot.x, y: spot.y, objective: !!isObjective };
  }
  const td = Math.hypot(truck.x - player.x, truck.y - player.y);
  if (!truck.occupied && td < bestD + 16) {
    best = { kind: 'truck', id: 'truck', label: quests.keys ? 'Get into the pickup' : 'Pickup (locked, no keys)', x: truck.x, y: truck.y };
  }
  return best;
}

function placeBesideTruck(state) {
  const { truck, player } = state;
  for (const side of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const x = truck.x + Math.cos(truck.heading + side) * 36;
    const y = truck.y + Math.sin(truck.heading + side) * 36;
    if (!isBlocked(state.world, x, y, 'foot')) {
      player.x = x;
      player.y = y;
      return;
    }
  }
  player.x = truck.x + 40;
  player.y = truck.y + 40;
}

/** The speaker's line in the dialogue panel above the prompt. An empty `who` is narration. */
function say(state, who, text) {
  state.dialogue = { who, text };
  state.dialogueTime = 0;
}

/** The toast under the compass: a discovery, a waystone awakened, or a region crossed into. */
function announce(state, eyebrow, title, sub = '') {
  state.toast = { eyebrow, title, sub };
  state.toastTime = 0;
}

export function interact(state, target) {
  const { quests, player, truck } = state;
  if (target.kind === 'truck') {
    if (player.mode === 'truck') {
      vacateTruck(truck);
      player.mode = 'foot';
      player.vx = 0;
      player.vy = 0;
      placeBesideTruck(state);
      playSound(state.audio, 'door');
      return;
    }
    if (!quests.keys) {
      if (!state.seen.has('locked')) {
        state.seen.add('locked');
        logDiscovery(quests, 'The pickup is locked. The foreman keeps the keys.');
        say(state, '', 'The pickup is locked. The foreman keeps the keys.');
      }
      playSound(state.audio, 'door');
      return;
    }
    occupyTruck(truck);
    player.mode = 'truck';
    player.x = truck.x;
    player.y = truck.y;
    playSound(state.audio, 'engine-start');
    return;
  }
  const objective = currentObjective(quests);
  if (objective && objective.interact === target.id) {
    const event = completeObjective(quests);
    if (!event) return;
    if (event.kind === 'quest-complete' || event.kind === 'all-complete') {
      state.banner = { kind: event.kind, quest: event.quest, title: event.title, next: event.next };
      state.bannerTime = 0;
      const spot = state.world.interactables.find((i) => i.id === target.id);
      emit(state.particles, 'spark', spot.x, spot.y - 30, { count: 46, speed: 140, jitter: 8 });
      playSound(state.audio, event.kind === 'all-complete' ? 'all' : 'quest');
    } else {
      playSound(state.audio, 'objective');
    }
    say(state, SPEAKERS[target.id] ?? '', event.text);
    state.events.push(event.kind);
    recomputeRoute(state);
    return;
  }
  if (DISCOVERIES[target.id]) {
    const once = `disc:${target.id}`;
    if (!state.seen.has(once)) {
      state.seen.add(once);
      logDiscovery(quests, DISCOVERIES[target.id]);
      say(state, '', DISCOVERIES[target.id]);
    }
    playSound(state.audio, target.id === 'chapel-bell' ? 'bell' : 'click');
    return;
  }
  if (FLAVOR[target.id]) {
    const once = `flavor:${target.id}`;
    say(state, SPEAKERS[target.id] ?? '', FLAVOR[target.id]);
    if (!state.seen.has(once)) {
      state.seen.add(once);
      logDiscovery(quests, FLAVOR[target.id]);
    }
    playSound(state.audio, 'click');
  }
}

export function recomputeRoute(state) {
  const { quests, player, world } = state;
  let target = null;
  if (state.waypoint) target = { x: state.waypoint.x, y: state.waypoint.y };
  else {
    const objective = currentObjective(quests);
    if (objective) target = objectivePosition(world, objective);
  }
  if (!target) {
    state.route = [];
    state.routeAhead = [];
    state.routeLength = 0;
    return;
  }
  state.route = findRoute(state.graph, player, target);
  state.needsFord = player.mode === 'foot' && routeNeedsFord(world, state.route);
  state.routeLength = routeLength(state.route);
  state.routeAhead = routeAhead(state.route, player.x, player.y);
  state.routeTimer = 0.5;
}

function cameraTarget(state) {
  const { player, truck, view } = state;
  const driving = player.mode === 'truck';
  // The faster the pickup rolls, the further the camera frames the road ahead.
  const targetZoom = state.mapOpen ? CAMERA.mapZoom : driving ? CAMERA.truckZoom - CAMERA.speedZoom * Math.min(1, Math.abs(truck.speed) / TRUCK.maxSpeed) : CAMERA.footZoom;
  let tx = player.x;
  let ty = player.y;
  if (driving) {
    tx += Math.cos(truck.heading) * truck.speed * CAMERA.lookAhead;
    ty += Math.sin(truck.heading) * truck.speed * CAMERA.lookAhead;
  }
  let centerX = view.w / 2;
  if (state.mapOpen) centerX = (view.w - 760 - 32) / 2;
  else if (state.journalOpen) {
    // With the journal open the walker sits low in the free half, so the landmark in front rises clear of it.
    centerX = (32 + 560 + view.w) / 2;
    ty -= CAMERA.journalLift / targetZoom;
  }
  tx -= (centerX - view.w / 2) / targetZoom;
  return { x: tx, y: ty, zoom: targetZoom };
}

/** Put the camera straight on its target: used at start and by the screenshot poses, which get few frames. */
export function snapCamera(state) {
  const t = cameraTarget(state);
  state.camera.x = t.x;
  state.camera.y = t.y;
  state.camera.zoom = t.zoom;
}

function updateCamera(state, dt) {
  const t = cameraTarget(state);
  if (state.freezeActors) {
    state.camera.x = t.x;
    state.camera.y = t.y;
    state.camera.zoom = t.zoom;
    return;
  }
  const k = 1 - Math.exp(-dt * CAMERA.follow);
  state.camera.x += (t.x - state.camera.x) * k;
  state.camera.y += (t.y - state.camera.y) * k;
  state.camera.zoom += (t.zoom - state.camera.zoom) * (1 - Math.exp(-dt * 3));
}

function viewRectOf(state) {
  const { camera, view } = state;
  const z = camera.zoom;
  return { x0: camera.x - view.w / 2 / z, y0: camera.y - view.h / 2 / z, x1: camera.x + view.w / 2 / z, y1: camera.y + view.h / 2 / z };
}

export function update(state, input, dt) {
  state.elapsed += dt;
  advanceTime(state.time, dt);
  const light = lightParams(state.time.hour);
  const { player, truck, world } = state;

  if (consumePress(input, 'KeyM')) {
    state.mapOpen = !state.mapOpen;
    if (state.mapOpen) state.journalOpen = false;
    playSound(state.audio, 'click');
  }
  if (consumePress(input, 'Tab')) {
    state.journalOpen = !state.journalOpen;
    if (state.journalOpen) state.mapOpen = false;
    playSound(state.audio, 'click');
  }
  if (consumePress(input, 'Escape')) {
    if (state.waypoint) {
      clearWaypoint(state);
      recomputeRoute(state);
    } else {
      state.mapOpen = false;
      state.journalOpen = false;
    }
  }
  if (player.mode === 'truck' && consumePress(input, 'KeyL')) truck.lightsForced = !truck.lightsOn;
  if (player.mode === 'truck' && consumePress(input, 'KeyH')) playSound(state.audio, 'horn');
  if (state.mapOpen && input.mouse.clicked) {
    const hit = mapToWorld(state.view, input.mouse.x, input.mouse.y);
    if (hit) {
      setWaypoint(state, hit.x, hit.y);
      recomputeRoute(state);
      playSound(state.audio, 'click');
    }
  }

  if (!state.freezeActors) {
    if (player.mode === 'foot') {
      const result = updateOnFoot(player, input, dt, world);
      if (result.stepped) {
        player.stepTimer = 0.32;
        if (result.wading) {
          emit(state.particles, 'splash', player.x, player.y, { count: 3, speed: 40, jitter: 6 });
          playSound(state.audio, 'splash');
        } else {
          emit(state.particles, 'dust', player.x, player.y, { count: 1, speed: 12, jitter: 3 });
          playSound(state.audio, 'step');
        }
      }
    } else {
      const result = updateTruck(truck, input, dt, world, light);
      player.x = truck.x;
      player.y = truck.y;
      player.heading = truck.heading;
      if (result.dust) emitTruckDust(state);
      if (result.skid && (state.skidTick = (state.skidTick ?? 0) + 1) % 4 === 0) playSound(state.audio, 'skid');
      // A dead stop against a tree or a wall shakes the world in proportion to the speed you brought.
      if (result.hit) {
        state.shake = Math.min(9, 3 + result.hit / 40);
        playSound(state.audio, 'crash');
      }
    }
    if (!truck.occupied) {
      const result = updateTruck(truck, input, dt, world, light);
      if (result.dust) emitTruckDust(state);
    }
  } else {
    truck.lightsOn = truck.lightsForced === null ? light.isNight : truck.lightsForced;
    truck.wheelSpin += (truck.speed / 12) * dt;
    truck.dustTimer -= dt;
    if (Math.abs(truck.speed) > 70 && truck.dustTimer <= 0) {
      truck.dustTimer = 0.05;
      emitTruckDust(state);
    }
  }

  const near = nearestInteractable(state);
  state.prompt = near;
  if (near && consumePress(input, 'KeyE')) interact(state, near);

  for (const l of world.landmarks) {
    if (state.discovered.has(l.id)) continue;
    if (Math.hypot(l.x - player.x, l.y - player.y) < DISCOVER_RANGE) {
      state.discovered.add(l.id);
      logDiscovery(state.quests, `Found: ${l.name}. ${l.blurb}`);
      announce(state, 'DISCOVERED', l.name.toUpperCase(), l.blurb);
      playSound(state.audio, 'pickup');
    }
  }
  for (const s of world.waystones) {
    if (state.waystones.has(s.id)) continue;
    if (Math.hypot(s.x - player.x, s.y - player.y) < WAYSTONE.range) {
      state.waystones.add(s.id);
      logDiscovery(state.quests, `${s.name} wakes under your hand (${state.waystones.size} of ${WAYSTONE.total}).`);
      announce(state, `WAYSTONE AWAKENED · ${state.waystones.size} / ${WAYSTONE.total}`, s.name.toUpperCase());
      emit(state.particles, 'spark', s.x, s.y - 22, { count: 30, speed: 90, jitter: 6 });
      playSound(state.audio, 'waystone');
    }
  }
  const region = regionAt(world, player.x, player.y);
  if (region !== state.region) {
    state.region = region;
    if (!state.freezeActors) {
      const name = REGIONS.find((r) => r.id === region).name.toUpperCase();
      announce(state, 'REGION', name, REGION_LINES[region]);
    }
  }
  // A posed frame keeps its toast, dialogue and banner on screen for the shutter.
  if (!state.freezeActors) {
    state.toastTime += dt;
    state.dialogueTime += dt;
  }
  state.shake *= Math.exp(-dt * 7);

  state.routeTimer -= dt;
  if (state.routeTimer <= 0) recomputeRoute(state);
  state.routeAhead = routeAhead(state.route, player.x, player.y);
  if (state.waypoint && Math.hypot(state.waypoint.x - player.x, state.waypoint.y - player.y) < 60) {
    clearWaypoint(state);
    logDiscovery(state.quests, 'You reach the waypoint.');
    recomputeRoute(state);
  }

  updateCamera(state, dt);
  updateParticles(state.particles, dt, state.time.elapsed);
  updateAmbient(state.particles, world, viewRectOf(state), light, state.time.elapsed, dt);

  if (state.banner && !state.freezeActors) {
    state.bannerTime += dt;
    if (state.bannerTime > 5.2) state.banner = null;
  }
  updateAudio(state.audio, truck, light, dt);
}

function emitTruckDust(state) {
  const { truck } = state;
  const back = -TRUCK.length / 2 + 12;
  for (const side of [-1, 1]) {
    const x = truck.x + Math.cos(truck.heading) * back - Math.sin(truck.heading) * side * 12;
    const y = truck.y + Math.sin(truck.heading) * back + Math.cos(truck.heading) * side * 12;
    emit(state.particles, 'truck-dust', x, y, { count: 1, speed: 18, jitter: 4, angle: truck.heading + Math.PI, spread: 0.8 });
  }
}
