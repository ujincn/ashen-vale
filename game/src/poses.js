// poses.js — ?shot=<name> puts the game into a decisive moment for a screenshot, using the game's own state and
// render: start (the chapel at the beginning), map (cover: big map open, route, walker and pickup), vehicle (the
// pickup crossing the railway bridge at golden hour), night (headlights on the coast road, lighthouse beam) and
// quest (a task just completed at the signal lamp, journal open).
import { setHour } from './time.js';
import { setWaypoint } from './map.js';
import { recomputeRoute, snapCamera } from './game.js';
import { QUESTS } from './quest-data.js';

export const POSE_NAMES = ['start', 'map', 'vehicle', 'night', 'quest'];

const ALL_LOG = [
  'Day 1. You arrive at Vale Chapel with an empty journal and a whole valley ahead.',
  'Task 1. The chapel notice board asks for a runner: the quarry office holds a sealed letter.',
  'Letter in hand. It names the Windmill and a countersign: “EMBER”. The foreman waves at the garage: “Take the pickup.”',
  'Keys in pocket. Press E beside the pickup to drive it.',
  'Task 2. Carry the countersign to the miller.',
  'The miller nods at “EMBER” and hands you a signal lamp: “The bridge has gone dark again.”',
  'Task 3. The miller\'s lamp must burn on the railway bridge.',
  'The lamp burns green over the deck. The miller spoke of boiling water up on the ridge.',
];

// Put the chain at an objective index (0..5) and derive every quest's status from it, as completeObjective would.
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

function warmDust(state, count, x, y, angle) {
  const before = state.particles.list.length;
  const { emit } = state.particleApi;
  emit(state.particles, 'truck-dust', x, y, { count, speed: 22, jitter: 10, angle, spread: 1.2 });
  for (let i = before; i < state.particles.list.length; i++) {
    const p = state.particles.list[i];
    p.age = state.particles.rng() * p.life * 0.85;
  }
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
      state.quests.log = ALL_LOG.slice(0, 2);
      for (const l of world.landmarks) state.discovered.add(l.id);
      player.x = 1615;
      player.y = 1786;
      player.facing = -1;
      player.moving = true;
      player.anim = 0.3;
      player.heading = Math.atan2(426, -201);
      truck.x = 1652;
      truck.y = 1772;
      truck.heading = Math.atan2(426, -201);
      truck.speed = 0;
      state.mapOpen = true;
      state.journalOpen = false;
      recomputeRoute(state);
      break;
    }
    case 'vehicle': {
      setHour(state.time, 18.8);
      setStep(state, 3);
      state.quests.log = ALL_LOG.slice(0, 6);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill']) state.discovered.add(id);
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
      const back = -32;
      warmDust(state, 26, truck.x + Math.cos(truck.heading) * back, truck.y + Math.sin(truck.heading) * back, truck.heading + Math.PI);
      state.mapOpen = false;
      state.journalOpen = false;
      recomputeRoute(state);
      break;
    }
    case 'night': {
      setHour(state.time, 22.3);
      setStep(state, 4);
      state.quests.log = ALL_LOG.slice(0, 7);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill', 'lighthouse']) state.discovered.add(id);
      truck.x = 790;
      truck.y = 2556;
      truck.heading = Math.atan2(2520 - 2556, 560 - 790);
      truck.speed = 214;
      truck.throttle = 1;
      truck.occupied = true;
      truck.lightsForced = null;
      player.mode = 'truck';
      player.x = truck.x;
      player.y = truck.y;
      warmDust(state, 22, truck.x - Math.cos(truck.heading) * 32, truck.y - Math.sin(truck.heading) * 32, truck.heading + Math.PI);
      setWaypoint(state, 560, 2520);
      state.mapOpen = false;
      state.journalOpen = false;
      recomputeRoute(state);
      break;
    }
    case 'quest': {
      setHour(state.time, 15.2);
      setStep(state, 4);
      state.quests.log = ALL_LOG.slice(0, 8);
      for (const id of ['chapel', 'quarry', 'bridge', 'windmill']) state.discovered.add(id);
      player.x = 1522;
      player.y = 2102;
      player.facing = -1;
      player.heading = Math.PI;
      player.anim = 0.1;
      truck.x = 1524;
      truck.y = 1940;
      truck.heading = -1.13;
      truck.speed = 0;
      state.banner = { kind: 'quest-complete', quest: 2, title: 'The Bridge Signal', next: QUESTS[3] };
      state.bannerTime = 0.9;
      state.journalOpen = true;
      state.mapOpen = false;
      const { emit } = state.particleApi;
      emit(state.particles, 'spark', 1532, 2068 - 59, { count: 70, speed: 160, jitter: 6 });
      for (let i = 0; i < state.particles.list.length; i++) {
        const p = state.particles.list[i];
        if (p.kind === 'spark') p.age = state.particles.rng() * 0.5;
      }
      recomputeRoute(state);
      break;
    }
    case 'start':
    default:
      state.freezeActors = false;
      setHour(state.time, 16.2);
      break;
  }
  snapCamera(state);
}
