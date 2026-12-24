// poses.js — ?shot=<name> freezes the game at a decisive moment for a screenshot, using the game's own state,
// simulation and render: start (the chapel at the beginning), map (cover: big map open, route, walker and pickup),
// vehicle (the pickup crossing the railway bridge at golden hour), night (on foot up the ridge road as Crater
// Lake comes into view) and quest (a task just completed at the Windmill, the miller speaking, journal open).
import { TRUCK } from './constants.js';
import { setHour, lightParams } from './time.js';
import { setWaypoint } from './map.js';
import { recomputeRoute, snapCamera } from './game.js';
import { logForStep } from './quests.js';
import { QUESTS, OBJECTIVES } from './quest-data.js';
import { emit, updateParticles, updateAmbient } from './particles.js';

export const POSE_NAMES = ['start', 'map', 'vehicle', 'night', 'quest'];

/** Put the chain at an objective index (0..5) and derive every quest's status from it, as completeObjective would. */
function setStep(state, step) {
  const q = state.quests;
  q.step = step;
  const questOfStep = [0, 0, 1, 2, 3, 4];
  const active = step >= questOfStep.length ? -1 : questOfStep[step];
  q.status = QUESTS.map((quest, i) => (i < active || active < 0 ? 'done' : i === active ? 'active' : 'locked'));
  q.completed = q.status.filter((s) => s === 'done').length;
  q.keys = step >= 2;
  q.signalLit = step >= 4;
}

/** Let the world breathe for `seconds` before the shutter: the ambient emitters spawn and every particle moves on. */
function letAir(state, seconds) {
  const { player } = state;
  const view = { x0: player.x - 760, y0: player.y - 520, x1: player.x + 760, y1: player.y + 520 };
  const light = lightParams(state.time.hour);
  for (let t = 0; t < seconds; t += 1 / 60) {
    updateAmbient(state.particles, state.world, view, light, state.time.elapsed + t, 1 / 60);
    updateParticles(state.particles, 1 / 60, state.time.elapsed + t);
  }
  state.time.elapsed += seconds;
}

/** The pickup's dust trail, laid down along the road it has just covered. */
function dustTrail(state, seconds) {
  const { truck } = state;
  const back = -TRUCK.length / 2 + 12;
  for (let t = 0; t < seconds; t += 0.04) {
    const ago = seconds - t;
    const hx = truck.x - Math.cos(truck.heading) * truck.speed * ago;
    const hy = truck.y - Math.sin(truck.heading) * truck.speed * ago;
    for (const side of [-1, 1]) {
      const x = hx + Math.cos(truck.heading) * back - Math.sin(truck.heading) * side * 12;
      const y = hy + Math.sin(truck.heading) * back + Math.cos(truck.heading) * side * 12;
      emit(state.particles, 'truck-dust', x, y, { count: 1, speed: 16, jitter: 4, angle: truck.heading + Math.PI, spread: 0.8 });
    }
    updateParticles(state.particles, 0.04, t);
  }
}

/** A burst of sparks that has already been flying for a moment. */
function sparkBurst(state, x, y, count) {
  emit(state.particles, 'spark', x, y, { count, speed: 150, jitter: 6 });
  for (let t = 0; t < 0.5; t += 1 / 60) updateParticles(state.particles, 1 / 60, t);
}

export function applyPose(state, name) {
  const { player, truck, world } = state;
  state.freezeActors = true;
  player.mode = 'foot';
  truck.occupied = false;
  switch (name) {
    case 'map': {
      setHour(state.time, 16.4);
      setStep(state, 0);
      state.quests.log = logForStep(0);
      for (const l of world.landmarks) state.discovered.add(l.id);
      for (const id of ['meadow', 'cairn']) state.waystones.add(id);
      // On the Mill Road north of the chapel: the church whole in the left strip, the walker heading down to it,
      // and nothing tall peeking out above the map.
      player.x = 1560;
      player.y = 1550;
      player.facing = -1;
      player.moving = true;
      player.anim = 0.3;
      player.heading = Math.atan2(1720 - 1550, 1560 - 1560);
      truck.x = 1524;
      truck.y = 1596;
      truck.heading = -1.86;
      truck.heading = player.heading;
      truck.speed = 0;
      state.mapOpen = true;
      state.journalOpen = false;
      letAir(state, 4);
      break;
    }
    case 'vehicle': {
      setHour(state.time, 18.8);
      setStep(state, 3);
      state.quests.log = logForStep(3);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill']) state.discovered.add(id);
      state.waystones.add('ford');
      const b = world.bridge;
      truck.x = 1474;
      truck.y = 2060;
      truck.heading = b.angle + 0.08;
      truck.speed = 232;
      truck.throttle = 1;
      truck.occupied = true;
      truck.wheelSpin = 1;
      truck.lightsForced = true;
      player.mode = 'truck';
      player.x = truck.x;
      player.y = truck.y;
      state.mapOpen = false;
      state.journalOpen = false;
      dustTrail(state, 1.3);
      letAir(state, 1.5);
      break;
    }
    case 'night': {
      setHour(state.time, 21.6);
      setStep(state, 4);
      state.quests.log = logForStep(4);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill', 'colossus', 'crater']) state.discovered.add(id);
      for (const id of ['dome', 'shadow']) state.waystones.add(id);
      // The last stretch on foot, the lake ahead and below the toast: the pickup waits on the ridge road with its
      // lights on the road the walker has just left.
      player.x = 2400;
      player.y = 1318;
      player.facing = 1;
      player.moving = true;
      player.anim = 0.55;
      player.heading = Math.atan2(1250 - player.y, 2440 - player.x);
      truck.x = 2300;
      truck.y = 1460;
      truck.heading = Math.atan2(player.y - truck.y, player.x - truck.x);
      truck.speed = 0;
      truck.lightsForced = true;
      state.toast = { eyebrow: 'DISCOVERED', title: 'CRATER LAKE', sub: world.landmarks.find((l) => l.id === 'crater').blurb };
      state.toastTime = 1.4;
      state.mapOpen = false;
      state.journalOpen = false;
      letAir(state, 6);
      break;
    }
    case 'quest': {
      setHour(state.time, 17.1);
      setStep(state, 3);
      state.quests.log = logForStep(3);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill']) state.discovered.add(id);
      for (const id of ['mill', 'pines']) state.waystones.add(id);
      player.x = 1312;
      player.y = 920;
      player.facing = -1;
      player.heading = Math.PI;
      player.anim = 0.1;
      truck.x = 1386;
      truck.y = 934;
      truck.heading = -2.1;
      truck.speed = 0;
      state.banner = { kind: 'quest-complete', quest: 1, title: QUESTS[1].title, next: QUESTS[2] };
      state.bannerTime = 0.9;
      state.dialogue = { who: 'THE MILLER', text: OBJECTIVES[2].done };
      state.dialogueTime = 1.2;
      state.journalOpen = true;
      state.mapOpen = false;
      sparkBurst(state, 1262, 874 - 44, 64);
      letAir(state, 3.5);
      break;
    }
    case 'start':
    default:
      state.freezeActors = false;
      setHour(state.time, 16.2);
      break;
  }
  recomputeRoute(state);
  snapCamera(state);
}
