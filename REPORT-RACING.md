# London Race

[Play in Chrome](https://london-race-apex.captivatingcrumb128.chatgpt.site/) · [Credits](https://london-race-apex.captivatingcrumb128.chatgpt.site/credits.txt)

## First drive

Select **Race events** and start **Clockwork**. This short run from Big Ben towards the London Eye puts all eight cars on Westminster Bridge. Aim for a blue lightning pad, brake for the bend and hold Shift as you accelerate out. The gauge stores two charges. Boost increases acceleration up to the existing 30 m/s speed cap. A full bar lasts five seconds under load.

For a longer demo, choose **Cathedral Run** in Afterglow to race from St Paul’s to Tower Bridge. Try **Royal Circuit** for two laps around the Palace and St James’s Park, or **London Grand Tour** to cross the city. Pick a car from the event screen, change the weather, or switch from Club to Expert, Pro or a solo time trial.

| Action | Keyboard |
| --- | --- |
| Accelerate, brake and steer | WASD or arrows |
| Drift and boost | Space and Shift |
| Recover to last gate, restart event | X and R |
| Change view | B |
| Look left, right, behind | Q, C, V |
| Tracks, garage, map | T, G, M |
| Pause | Esc |

Driving also supports gamepad sticks and triggers, A for drift and RB for boost. Touch controls have been checked with Chrome device emulation. Use desktop Chrome with hardware acceleration for the best experience.

## What's in the build

- Twelve courses through central London. The event map previews the route, length, lap count, medals and local best.
- Twelve original sports cars. Change paint, drag to orbit, and compare launch, braking, turn-in and drift.
- Seven computer drivers plus the player. The side leaderboard shows positions and gaps. Racing is non-contact. Cars that overlap in tight spaces can temporarily disappear. This is a single-player game.
- Free drive stays in the car. Street-level Tube entrances are scenery. A red T marks stations on the race maps.
- Afterglow, Clear day, Downpour, Midnight and Changing conditions. Detailed materials stream as you play. Some distant buildings and off-route streets are simplified.
- Times, settings, selected car and personal ghosts are local to the browser. A private window starts fresh.

## Verification

The 1080p WebGPU course test in `checks/out/wave-2` finished all 12 courses with 12 cars across varying weather. It collected 229 pads. Mean frame rates were 59.89–59.97 fps and the slowest 1% ranged from 52.75 to 59.41 fps on the build PC. These measurements are for that local test run. Public loading times depend on the network, browser and GPU.

The test driver exposed abrupt height changes at Waterloo, Tower Bridge and Hyde Park Corner. After correcting the grades, the three affected runs in `checks/out/grade-1` stayed below 7 cm of height change in a frame. A street camera then caught the old iron fence intersecting the replacement Tower Bridge deck. Compare [before](checks/out/sight-1/opening.jpg) and [after](checks/out/sight-2/opening.jpg).

On version 4 a clean Chrome session reached the title in 6.6 seconds with 20.63 MB transferred. It selected a two-lap circuit, changed back to Clockwork, staged all seven opponents, accelerated, collected a charge, braked, used boost and paused. The test recorded no HTTP failures or JavaScript errors. [Public game capture](checks/out/live-4/charge.jpg).

After the grid changes, the 12-course drive in `checks/out/wave-3` covered 42,389 metres with all seven rivals present. All courses finished, with 229 pickups, no falls and no recorded barrier contacts. The test driver won eleven races and came second in Regent Rush. Mean rates ranged from 59.92 to 59.97 fps and the slowest 1% ranged from 54.70 to 59.40 fps. Two long frames in Royal Circuit coincided with first use of the Westminster station materials and the Hyde Park lights.

The standard production test at 1080p averaged 59.96 fps over the first six seconds of Free drive, with the slowest 1% at 39.02 fps. The short opening sample missed the 45 fps target during publishing. WebGPU throughput was 155.06 fps with an 80.87 fps slowest 1%. Throughput measures rendering capacity, separate from frame delivery to the window.

The public release is a separate compiled static bundle. It includes game artwork and compressed city tiles. Source checkout files, local saves, browser data, reference photos and review images are excluded. No YC application was submitted.
