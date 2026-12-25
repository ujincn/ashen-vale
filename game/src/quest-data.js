// quest-data.js — the words of the Vale: eight tasks, nine objectives, the hints that point the way and the lines
// the journal keeps. Kept apart from the state machine so the writing is easy to read and tune.
import { interactableById, landmarkById } from './world.js';

export const QUESTS = [
  { id: 'letter', title: 'The Quarry Letter', target: 'quarry', hint: 'South, over the railway bridge',
    intro: 'Task 1. The chapel notice board asks for a runner: the quarry office holds a sealed letter.' },
  { id: 'countersign', title: 'The Windmill Countersign', target: 'windmill', hint: 'North-west, where the pines thin out',
    intro: 'Task 2. Carry the countersign to the miller.' },
  { id: 'signal', title: 'The Bridge Signal', target: 'bridge', hint: 'The quarry road, south of the chapel',
    intro: 'Task 3. The miller\'s lamp must burn on the railway bridge.' },
  { id: 'reading', title: 'Crater Lake Reading', target: 'crater', hint: 'East, up the ridge road past the Colossus',
    intro: 'Task 4. Take the thermometer to the crater shore.' },
  { id: 'delivery', title: 'The Colossus Keeper', target: 'colossus', hint: 'Below the crater, on the ridge road',
    intro: 'Task 5. Only the Keeper will know what the water means.' },
  { id: 'springs', title: 'The Sulfur Springs', target: 'springs', hint: 'Far east: the last road on the ridge',
    intro: 'Task 6. The Keeper wants a second reading, from the springs that used to scald.' },
  { id: 'warning', title: 'The Old Pier', target: 'pier', hint: 'The Ford Trail on foot: the pickup cannot cross the river mouth',
    intro: 'Task 7. Carry the Keeper\'s warning to the fisher at the Old Pier.' },
  { id: 'bell', title: 'The Chapel Bell', target: 'chapel', hint: 'Home, at the crossroads of the Vale',
    intro: 'Task 8. Ring the chapel bell: the Vale must gather.' },
];

export const OBJECTIVES = [
  { quest: 0, interact: 'quarry-letter', objective: 'Fetch the sealed letter from the quarry office',
    done: 'Letter in hand. It names the Windmill and a countersign: “EMBER”. The foreman waves at the garage: “Take the pickup.”' },
  { quest: 0, interact: 'quarry-keys', objective: 'Take the pickup keys from the quarry garage',
    done: 'Keys in pocket. Press E beside the pickup to drive it.' },
  { quest: 1, interact: 'windmill-miller', objective: 'Bring the countersign to the miller at the Windmill',
    done: 'The miller nods at “EMBER” and hands you a signal lamp: “The bridge has gone dark again.”' },
  { quest: 2, interact: 'bridge-signal', objective: 'Repair the signal lamp on the railway bridge',
    done: 'The lamp burns green over the deck. The miller spoke of boiling water up on the ridge.' },
  { quest: 3, interact: 'crater-reading', objective: 'Take a water reading at the crater shore',
    done: '87 °C at the shore, and rising. Only the Keeper at the Colossus will know what that means.' },
  { quest: 4, interact: 'colossus-keeper', objective: 'Deliver the reading to the Keeper of the Colossus',
    done: '“87 and rising,” the Keeper says. “East, past the crater, the Sulfur Springs used to scald. Read those for me.”' },
  { quest: 5, interact: 'springs-reading', objective: 'Take a second reading at the Sulfur Springs',
    done: '61 °C. A week ago these pools blistered. The heat has left the ridge and gathered under the bay.' },
  { quest: 6, interact: 'pier-fisher', objective: 'Carry the warning to the fisher at the Old Pier',
    done: 'The fisher hears you out and starts hauling his boat up the sand. “The lighthouse will need oil. Ring the chapel bell.”' },
  { quest: 7, interact: 'chapel-bell', objective: 'Ring the chapel bell to call the Vale in',
    done: 'The bell rolls over the Vale. From the tower you count lanterns gathering on every road.' },
];

export const DISCOVERIES = {
  'chapel-notice': 'The notice board: “Runner wanted. The quarry office holds a letter for the miller. Ask the warden.”',
  'lighthouse-door': 'From the lamp room you can see every landmark of the Vale laid out below.',
  'observatory-scope': 'The telescope lens is cracked. A name is etched on the rim: “The Keeper”.',
  'lookout-ladder': 'From the platform the pines run unbroken to the mill, and the observatory\'s split dome stands out on the ridge.',
  'farm-cider': 'The cider press is dry. Barlow\'s chalk mark on the beam: “Back for the harvest.”',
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
