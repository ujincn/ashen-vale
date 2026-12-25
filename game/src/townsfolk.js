// townsfolk.js — the people of the Vale: ten named townsfolk who keep their posts at the landmarks and can be
// talked to, the wanderers who walk the roads and trails between them all day, and what each of them wears and
// says. Where a wanderer stands is a pure function of the clock, so a screenshot can freeze the streets exactly.
const ALONG = 'Fine roads today. The Vale is quiet.';

/** The named townsfolk. `interact` names the quest spot an old hand stands beside; the rest are talk targets. */
export const TOWNSFOLK = [
  { id: 'miller', name: 'the miller', outfit: 'miller', x: 1262, y: 874, facing: 1, interact: 'windmill-miller', landmark: 'windmill',
    lines: ['Flour for the Vale, countersigns for the careful.', 'The pines whisper when the wind comes off the ridge.'] },
  { id: 'keeper', name: 'the Keeper', outfit: 'keeper', x: 2170, y: 1550, facing: -1, interact: 'colossus-keeper', landmark: 'colossus',
    lines: ['The Colossus was raised to watch the mountain. So was I.'] },
  { id: 'foreman', name: 'the foreman', outfit: 'foreman', x: 1332, y: 2502, facing: 1, interact: 'quarry-letter', landmark: 'quarry',
    lines: ['Stone for the chapel came out of this hill. Now it is mail and keys.', 'The crane still lifts. The men never came back after the ash.'] },
  { id: 'warden', name: 'the warden', outfit: 'warden', x: 1684, y: 1748, facing: -1, landmark: 'chapel', label: 'Talk to the warden',
    lines: ['The bell stays tied until the Vale must gather. The notice board has work for a runner.', 'Twelve waystones stand off the roads. Wake six of them and the old vistas open to you.', 'Every road in the Vale meets at this door. You cannot be lost here.'] },
  { id: 'pier-fisher', name: 'the fisher', outfit: 'fisher', x: 612, y: 2280, facing: 1, landmark: 'pier', label: 'The fisher',
    lines: ['Nothing has bitten since the water warmed. Put your hand in and see.', 'One boat left. I keep her pulled up on the sand now.'] },
  { id: 'ranger', name: 'the ranger', outfit: 'ranger', x: 1678, y: 530, facing: -1, landmark: 'lookout', label: 'Talk to the ranger',
    lines: ['Smoke or steam, I ring the bell up there. So far, only steam.', 'From the platform you can count every pine between here and the mill.'] },
  { id: 'bather', name: 'the bather', outfit: 'bather', x: 2698, y: 1546, facing: 1, landmark: 'springs', label: 'Talk to the bather',
    lines: ['A week ago these pools blistered. Now they are merely warm.', 'The Keeper reads water the way the miller reads flour. Take him a number.'] },
  { id: 'farmer', name: 'the farmer', outfit: 'farmer', x: 1026, y: 1638, facing: 1, landmark: 'farm', label: 'Talk to the farmer',
    lines: ['Barlow\'s is the last farm in the Vale. The stripes are barley and roots.', 'When the bell rings I bring the cart in. Until then the harvest waits.'] },
  { id: 'cartographer', name: 'the cartographer', outfit: 'cartographer', x: 2100, y: 700, facing: 1, landmark: 'observatory', label: 'Talk to the cartographer',
    lines: ['Four regions, twelve landmarks, every road and path: I drew them all.', 'The dome split in the last eruption. The stars have not been right since.'] },
  { id: 'railman', name: 'the railman', outfit: 'railman', x: 1548, y: 2088, facing: -1, landmark: 'bridge', label: 'Talk to the railman',
    lines: ['The last ore train crossed in the spring. I keep the lamp in oil all the same.', 'Trucks may use the deck. The river below is deeper than it looks.'] },
];

/** Walkers who pace a stretch of one road or trail, given as a fraction of its length, back and forth all day. */
export const WANDERERS = [
  { id: 'drover', name: 'a drover', outfit: 'drover', route: 'farm-road', from: 0.05, to: 0.95, speed: 40, phase: 0 },
  { id: 'sister', name: 'a sister', outfit: 'sister', route: 'quarry-road', from: 0.62, to: 0.96, speed: 32, phase: 0 },
  { id: 'pilgrim', name: 'a pilgrim', outfit: 'pilgrim', route: 'ford-trail', from: 0.04, to: 0.42, speed: 36, phase: 40 },
  { id: 'shepherd', name: 'the shepherd', outfit: 'shepherd', route: 'mill-road', from: 0.5, to: 0.92, speed: 34, phase: 120 },
  { id: 'tinker', name: 'a tinker', outfit: 'tinker', route: 'ridge-road', from: 0.1, to: 0.6, speed: 38, phase: 0 },
  { id: 'fishwife', name: 'the fishwife', outfit: 'fishwife', route: 'coast-road', from: 0.3, to: 0.8, speed: 37, phase: 20 },
  { id: 'lad', name: 'the miller\'s lad', outfit: 'lad', route: 'pine-trail', from: 0.1, to: 0.75, speed: 44, phase: 90 },
  { id: 'prospector', name: 'a prospector', outfit: 'prospector', route: 'dome-road', from: 0.15, to: 0.8, speed: 35, phase: 30 },
];

/** What they wear: a shirt, a second garment, a hat colour and its shape, and what they hold. */
export const OUTFITS = {
  miller: { shirt: '#e8dcc0', over: '#6a4a32', hat: '#5a4a3a', kind: 'cap' },
  keeper: { shirt: '#6f6a60', over: '#4a4640', hat: '#4a4640', kind: 'hood', prop: 'staff' },
  foreman: { shirt: '#3a3a3a', over: '#e08030', hat: '#f0c030', kind: 'hard' },
  warden: { shirt: '#e4ddd0', over: '#9a9284', hat: '#e4ddd0', kind: 'veil', prop: 'book' },
  fisher: { shirt: '#e8c030', over: '#3a5a7a', hat: '#e8c030', kind: 'slicker', prop: 'rod' },
  ranger: { shirt: '#8a6a44', over: '#4a6a3a', hat: '#6a5030', kind: 'brim', prop: 'glass' },
  bather: { shirt: '#d8cabc', over: '#b8aa98', hat: '#e8c09c', kind: 'bald' },
  farmer: { shirt: '#c8503a', over: '#5a4a32', hat: '#d8c070', kind: 'straw', prop: 'fork' },
  cartographer: { shirt: '#6a7aa0', over: '#3a3a4a', hat: '#3a3a4a', kind: 'flat', prop: 'map' },
  railman: { shirt: '#4a4a5a', over: '#8a2a22', hat: '#2a2a30', kind: 'peaked', prop: 'lamp' },
  pilgrim: { shirt: '#8a5a3a', over: '#5a3a2a', hat: '#5a3a2a', kind: 'hood', prop: 'staff' },
  shepherd: { shirt: '#c8b898', over: '#6a5a44', hat: '#c8b898', kind: 'brim', prop: 'staff' },
  tinker: { shirt: '#7a8a5a', over: '#4a4a3a', hat: '#4a4a3a', kind: 'flat', prop: 'map' },
  drover: { shirt: '#a8947a', over: '#6a4a32', hat: '#d8c070', kind: 'straw', prop: 'staff' },
  fishwife: { shirt: '#b84a4a', over: '#3a4a5a', hat: '#e8e0d0', kind: 'slicker', prop: 'basket' },
  lad: { shirt: '#6a8ab0', over: '#8a6a44', hat: '#8a6a44', kind: 'cap' },
  sister: { shirt: '#d8d2c4', over: '#8a8276', hat: '#d8d2c4', kind: 'veil', prop: 'book' },
  prospector: { shirt: '#8a7a5a', over: '#5a4a3a', hat: '#6a5a3a', kind: 'brim', prop: 'staff' },
};

/** Length of a polyline in world units. */
export function pathLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  return total;
}

/** The point `dist` units along a polyline, with the direction of travel there. */
export function pathPoint(points, dist) {
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    if (dist <= len || i === points.length - 2) {
      const t = len > 0 ? Math.min(1, dist / len) : 0;
      return { x: points[i][0] + (points[i + 1][0] - points[i][0]) * t, y: points[i][1] + (points[i + 1][1] - points[i][1]) * t, angle: Math.atan2(points[i + 1][1] - points[i][1], points[i + 1][0] - points[i][0]) };
    }
    dist -= len;
  }
  return { x: points[0][0], y: points[0][1], angle: 0 };
}

/** Everyone in the Vale at the opening of the game: the named at their posts, the walkers on their stretches. */
export function createTownsfolk(world) {
  const routes = [...world.roads, ...world.trails];
  const named = TOWNSFOLK.map((t) => ({ kind: 'npc', ...t }));
  const walkers = WANDERERS.map((w) => {
    const path = routes.find((r) => r.id === w.route).points;
    const total = pathLength(path);
    return { kind: 'npc', id: w.id, name: w.name, outfit: w.outfit, wanders: true, lines: [ALONG], path, lo: w.from * total, hi: w.to * total, speed: w.speed, phase: w.phase, facing: 1 };
  });
  for (const w of walkers) Object.assign(w, placeWanderer(w, 0));
  return [...named, ...walkers];
}

/** Where a walker stands at `seconds` into the game: a triangle wave along their stretch of the path, facing the
 * way they have going. */
export function placeWanderer(walker, seconds) {
  const span = walker.hi - walker.lo;
  const u = (seconds * walker.speed + walker.phase) % (2 * span);
  const back = u > span;
  const p = pathPoint(walker.path, back ? walker.hi - (u - span) : walker.lo + u);
  return { x: p.x, y: p.y, facing: Math.cos(p.angle) < 0 !== back ? -1 : 1 };
}

/** The next thing a townsperson has to say: their lines in turn. */
export function talkLine(npc, heard) {
  return npc.lines[heard % npc.lines.length];
}
