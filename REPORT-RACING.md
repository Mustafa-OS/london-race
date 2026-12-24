# London Race

[Play in Chrome](https://london-race-apex.captivatingcrumb128.chatgpt.site/) · [Credits](https://london-race-apex.captivatingcrumb128.chatgpt.site/credits.txt)

[Eight 1080p screenshots](checks/out/london-race-demo.zip) · [Westminster Bridge](checks/out/london-race-demo/01-westminster-boost.jpg) · [Rain at St Paul’s](checks/out/london-race-demo/03-cathedral-run.jpg) · [Two Bridges finish](checks/out/london-race-demo/06-two-bridges.jpg)

## First drive

Select **Race events** and start **Clockwork**. This short run from Big Ben towards the London Eye puts all eight cars on Westminster Bridge. Aim for a blue lightning pad, brake for the bend and hold Shift as you accelerate out. The gauge stores two charges. Boost increases acceleration up to the existing 30 m/s speed cap. A full bar lasts five seconds under load.

For a longer demo, choose **Cathedral Run** in Afterglow to race from St Paul’s to Tower Bridge. Try **Royal Circuit** for two laps around the Palace and St James’s Park, or **London Grand Tour** to cross the city. Pick a car from the event screen, change the weather, or switch from Club to Expert, Pro or a solo time trial.

| Action | Keyboard |
| --- | --- |
| Accelerate, brake and steer | WASD or arrows |
| Drift and boost | Space and Shift |
| Recover to a recent safe spot, restart event | X and R |
| Change view | B |
| Look left, right, behind | Q, C, V |
| Tracks, garage, map | T, G, M |
| Pause | Esc |

Driving also supports gamepad sticks and triggers, A for drift, RB for boost and Y for recovery. Gamepad recovery and touch controls were tested with emulation in Chrome. Physical controllers and phones still need testing. Use desktop Chrome with hardware acceleration for the best experience.

## What's in the build

- Twelve courses through central London. The event map previews the route, length, lap count, medals and local best.
- Twelve original sports cars. Change paint, drag to orbit, and compare launch, braking, turn-in and drift.
- Seven computer drivers plus the player. The side leaderboard shows positions and gaps. Racing is non-contact. Cars that overlap in tight spaces can temporarily disappear. This is a single-player game.
- Free drive stays in the car. Street-level Tube entrances are scenery. A red T marks stations on the race maps.
- Afterglow, Clear day, Downpour, Midnight and Changing conditions. Detailed materials stream as you play. Some distant buildings and off-route streets are simplified.
- Times, settings, selected car and personal ghosts are local to the browser. A private window starts fresh.

## Verification

### Version 6 on the public site

The [anonymous Chrome test](checks/out/live-6/log.json) loaded the title in 6.1 seconds with 20.62 MB transferred. The grid appeared at 12.9 seconds, including the time spent choosing events. The test switched between Royal Circuit and Clockwork, verified all eight positions, collected a 2.5 second charge, used boost, paused, resumed, and finished the 664 m race with keyboard input in 32.71 seconds. The results showed three sectors, eight drivers and a new personal best. Returning to the event list worked. Chrome logged no HTTP or JavaScript errors. The served script, Flux model and credits matched the local production files byte for byte.

An earlier version returned HTML for the entry script on one launch. The new [retry screen](checks/out/boot-2/retry.jpg) recovered from this failure in a local test. Network speed and hardware will affect loading times.

### Driving and performance

The [final local drive](checks/out/final-grid/runs.json) used the same game code as the release with a scripted driver providing steering, braking, throttle and boost. It completed 12 courses with 12 different cars across five weather settings and three difficulty levels. All seven opponents raced each time. The runs covered 42,383 m, passed 319 gates and collected 229 boosts. No car exceeded 30 m/s. The player recorded no barrier contacts or falls. The test driver won every race, so this run does not establish human difficulty.

At Normal 1080p in Chrome with WebGPU on the RTX 5060 Ti, course averages ranged from 59.90 to 59.97 fps. The slowest 1% ranged from 53.28 to 59.17 fps. The longest interval between frames during racing was 33.5 ms.

The [production performance check](checks/out/release/report.json) measured a different case. The first six seconds of Free drive averaged 59.46 fps with a 26.76 fps slowest 1%, below the 45 fps target. The short hitch occurs while detail streams in. Rendering throughput was 145.16 fps at Normal 1080p and 129.56 fps at Ultra 1440p. These throughput numbers measure capacity, separate from frame delivery to the window.

### Fixes checked

- Two Bridges used to lead some cars too close to a lamp at the Charing Cross exit. Moving the suggested line inward cleared 216 combinations of car, pace, grip and boost. A new [recovery prompt](checks/out/recover-1/keys.jpg) helps when a driver is pinned against a barrier.
- A cabin lining protruded through the door of the Flux E. Compare [before](checks/out/door-1/flux.jpg) and [after](checks/out/door-3/flux.jpg). The new geometry test checks both doors on all 12 cars.
- The street camera caught an iron fence intersecting the Tower Bridge deck. Compare [before](checks/out/sight-1/opening.jpg) and [after](checks/out/sight-2/opening.jpg).
- TypeScript, 299 Vitest tests, 40 Python tests, WebGL 2, WebGPU, desktop and emulated touch layouts, the production build and the release checks passed. Vite warns about the size of the main JavaScript bundle.

The public release is a separate compiled static bundle. It includes game artwork and compressed city tiles. Source checkout files, local saves, browser data, reference photos and review images are excluded. No YC application was submitted.
