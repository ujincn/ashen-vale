// quest-data.js — the words of the Vale: five tasks, six objectives, the hints that point the way and the lines the
// journal keeps. Kept apart from the state machine so the writing is easy to read and tune.
import { interactableById, landmarkById } from './world.js';

export const QUESTS = [
  {
    id: 'letter',
    title: 'The Quarry Letter',
    target: 'quarry',
    hint: 'South, over the railway bridge',
    intro: 'Task 1. The chapel notice board asks for a runner: the quarry office holds a sealed letter.',
  },
  {
    id: 'countersign',
    title: 'The Windmill Countersign',
    target: 'windmill',
    hint: 'North-west, where the pines thin out',
    intro: 'Task 2. Carry the countersign to the miller.',
  },
  {
    id: 'signal',
    title: 'The Bridge Signal',
    target: 'bridge',
    hint: 'The quarry road, south of the chapel',
    intro: 'Task 3. The miller\'s lamp must burn on the railway bridge.',
  },
  {
    id: 'reading',
    title: 'Crater Lake Reading',
    target: 'crater',
    hint: 'East, up the ridge road past the Colossus',
    intro: 'Task 4. Take the thermometer to the crater shore.',
  },
  {
    id: 'delivery',
    title: 'The Colossus Keeper',
    target: 'colossus',
    hint: 'Below the crater, on the ridge road',
    intro: 'Task 5. Only the Keeper will know what the water means.',
  },
];

export const OBJECTIVES = [
  { quest: 0, interact: 'quarry-letter', objective: 'Fetch the sealed letter from the quarry office', done: 'Letter in hand. It names the Windmill and a countersign: “EMBER”. The foreman waves at the garage: “Take the pickup.”' },
  { quest: 0, interact: 'quarry-keys', objective: 'Take the pickup keys from the quarry garage', done: 'Keys in pocket. Press E beside the pickup to drive it.' },
  { quest: 1, interact: 'windmill-miller', objective: 'Bring the countersign to the miller at the Windmill', done: 'The miller nods at “EMBER” and hands you a signal lamp: “The bridge has gone dark again.”' },
  { quest: 2, interact: 'bridge-signal', objective: 'Repair the signal lamp on the railway bridge', done: 'The lamp burns green over the deck. The miller spoke of boiling water up on the ridge.' },
  { quest: 3, interact: 'crater-reading', objective: 'Take a water reading at the crater shore', done: '87 °C at the shore, and rising. Only the Keeper at the Colossus will know what that means.' },
  { quest: 4, interact: 'colossus-keeper', objective: 'Deliver the reading to the Keeper of the Colossus', done: 'The Keeper studies the thermometer and nods once. “The Vale is yours to roam.”' },
];

export const DISCOVERIES = {
  'chapel-bell': 'The chapel bell answers with one clear note and then silence.',
  'lighthouse-door': 'From the lamp room you can see every landmark of the Vale laid out below.',
  'observatory-scope': 'The telescope lens is cracked. A name is etched on the rim: “The Keeper”.',
};

/** Where an objective happens, in world coordinates. */
export function objectivePosition(world, objective) {
  const spot = interactableById(world, objective.interact);
  return spot ? { x: spot.x, y: spot.y, label: spot.label } : { x: 0, y: 0, label: '' };
}

/** Where a quest points on the map: its landmark. */
export function questTarget(world, quest) {
  const landmark = landmarkById(world, quest.target);
  return landmark ? { x: landmark.x, y: landmark.y, label: landmark.name } : { x: 0, y: 0, label: '' };
}
