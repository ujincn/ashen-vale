# ASHEN VALE

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ujincn/ashen-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ujincn/ashen-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open world game for the desktop browser: **4 regions, 8 landmarks, 12 waystones to wake, a 5-task
chain, and a valley you cross on foot or by pickup truck.** Static files, zero dependencies, no network request —
every tree, sound and landmark is drawn or synthesised by the game's own code from a seed.

![Cover: the big map, the route to the quarry, the walker and the pickup](screenshots/1-cover-map-route.jpg)

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in Chrome (Node 22.18 or later; nothing to install). To hand the game in the way the
make.fun grader does: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## The world

Ashen Vale is a valley around a sleeping volcano, grown from a single seed (3200 × 3200 units):

| Region | Colour | What you find |
|---|---|---|
| Tidal Coast (west) | sea-grey and sand | the Old Lighthouse, the surf, the Ford Trail |
| Pine Forest (north-west) | deep green | the Windmill, dense pines cut by trails |
| Volcanic Ridge (east) | ochre and lava rock | Crater Lake, the Observatory Ruin |
| Ashen Vale (centre) | grey-gold | Vale Chapel, the Colossus, the Quarry, the Railway Bridge |

Eight named landmarks: Old Lighthouse, Windmill, Observatory Ruin, The Colossus, Crater Lake, Railway Bridge, Quarry
and Vale Chapel. Walking into one discovers it: a toast names it, the journal keeps its line, and until then its map
icon is a question mark.

The ground has relief — rolling hills that climb from the shore to the volcano's cone, a gorge along the river —
hillshaded so you can read a slope from the map or the road, with the elevation in the tracker. Twelve **waystones**
stand a short detour off the roads and trails (pines, the rim of the crater, the shore…). Walk up to one to wake it:
its rune glows teal, it lights the night, and the compass and the map keep count. Trunks always leave a walker a
gap, however closed the forest looks.

## The five tasks

1. **The Quarry Letter** — fetch a sealed letter from the quarry office and take the pickup keys from the garage.
2. **The Windmill Countersign** — carry the countersign *EMBER* to the miller, who hands you a signal lamp.
3. **The Bridge Signal** — repair the signal lamp on the railway bridge.
4. **Crater Lake Reading** — take a water reading at the crater shore.
5. **The Colossus Keeper** — deliver the reading to the Keeper.

Each task names the direction of the next; the tracker shows a compass bearing and distance, the compass strip along
the top carries every landmark and sleeping waystone ahead of you, the ground shows amber chevrons along the road
route, and the big map (M) draws the route as a dashed red line. Click the map to set your own waypoint. The people
you meet answer in a dialogue panel as well as in the journal.

## On foot or by truck

- **On foot**: WASD or arrows, Shift to run. You can take narrow trails and ford the river anywhere (slower in the water).
- **By pickup**: press E beside it once you have the keys. It is fast and heavy — it drifts wide, brakes hard and only
  fits on roads and clearings; trees stop it dead (with a shake), and the river can only be crossed on the railway
  bridge. The faster it rolls the further the camera frames the road. L toggles the headlights, H sounds the horn.
- **Day and night**: a deterministic clock. At dusk the headlights come on by themselves; the lighthouse beam turns,
  the chapel and quarry lamps glow, fireflies rise in the pines.
- **Keys**: E interact, M map, Tab journal, Esc close or clear the waypoint.

## Screenshots

| Driving across the railway bridge | Night on the ridge road, Crater Lake discovered | A task completed at the Windmill |
|---|---|---|
| ![](screenshots/2-vehicle-bridge.jpg) | ![](screenshots/3-night-headlights.jpg) | ![](screenshots/4-quest-complete.jpg) |

Each screenshot is the game's own render of a `?shot=` pose (`map`, `vehicle`, `night`, `quest`); `tools/shoot.sh`
takes them in headless Chrome.

## Structure

```
game/index.html              the page
game/src/main.js             boot and the fixed-step loop
game/src/constants.js        every tunable number
game/src/seeded-random.js    deterministic PRNG and hashes
game/src/noise.js            value noise and fbm
game/src/world.js            the seeded world: regions, relief, river, roads, landmarks, waystones, props, collision
game/src/map.js              road graph, routes, waypoint
game/src/quests.js           the task-chain state machine
game/src/quest-data.js       the words: tasks, objectives, hints
game/src/player.js           movement on foot
game/src/vehicles.js         the pickup: keys, lights, driving physics
game/src/time.js             the day/night clock and light parameters
game/src/input.js            keyboard and mouse
game/src/particles.js        dust, sparks, embers, steam, smoke, fireflies, foam
game/src/audio.js            WebAudio synthesis (no audio files)
game/src/render-terrain.js   the hillshaded ground layer
game/src/render-props.js     trees, undergrowth, rocks, waystones, poles, signposts, landmarks
game/src/render-actors.js    the traveler, the pickup, the NPCs
game/src/render-hud.js       tracker, compass, toasts, dialogue, minimap, clock, big map, journal, banner
game/src/render.js           frame composition and night lighting
game/src/poses.js            ?shot= poses
main.ts                      hands game/ and screenshots/ to the grader
serve.ts                     local static server
tests/run.mjs                16 logic tests: determinism, drivable roads, reach on foot, the task chain
```

`node tests/run.mjs` runs the tests (no browser needed).

## License

MIT — see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
