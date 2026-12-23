# London Race · Westminster launch build

23 December 2026 · local build on `run/day-1`

[![Westminster Bridge at sunset](checks/landmarks/menu.jpg)](checks/landmarks/bridge-west.jpg)

## Start here

Open [the running game](http://127.0.0.1:4173/) in Chrome. If the preview has stopped, in PowerShell open `C:\Users\builder\london-race` and run the local preview from the project folder.

```powershell
.\node_modules\.bin\vite.cmd preview --host 127.0.0.1 --port 4173
```

If the port is occupied use the local address printed by Vite. The ready-to-play files are in `dist`. Opening the HTML directly from disk will break asset loading. Use `npm.cmd run dev` for source changes. Saved settings, discoveries and race times belong to the browser origin, so keep the port consistent.

| Action | Control |
|---|---|
| Drive, reverse and steer | W A S D or arrows. Gamepad steering and triggers also work |
| Handbrake | Space |
| Map | M. Drag to move, scroll to zoom, select a destination to route or travel |
| Switch or board | E at a car bay, dock, pier or Tube entrance. Choose a ride or direction |
| Leave the Tube | E requests the next stop. During a stop, E exits onto a bike |
| Start a race | M → Race list → select a route → Start race. Or drive to a red start and press F |
| Retry | R or Again |
| Pause and options | Esc while driving. Leave race, quality, sound, spray, camera, blur and credits |

For a short first run, take the Big Ben race, then try the Jubilee line from Westminster to Waterloo. For the long return from the Tower, using the two piers beat the road driver.

## What is playable

- The requested area spans longitude −0.176 to −0.072 and latitude 51.498 to 51.516. The pipeline retains the wider source bounds. It creates 272 tiles at 250 metres per side with three detail levels, a 20,378-node street graph, terrain, bridge surfaces and a simplified outer skyline.
- The M map has 17 destinations. Discover them within 150 m. Big Ben, Hyde Park, St Paul's and Tower Bridge are initially unlocked. Fast travel faces the destination from an open approach. The route is advisory. Fast travel is disabled during a race.
- Four original vehicles include a balanced hatchback, a quick-turning sports car, an electric SUV with stronger lift-off braking and a tight-turning London taxi. The hire bike fits pedestrian spans. A speedboat can transfer at piers. No walking.
- Piccadilly serves Hyde Park Corner, Green Park and Piccadilly Circus. Jubilee serves Green Park, Westminster, Waterloo, Southwark and London Bridge. Both directions work. Service uses a 30-second cycle and shortened trips. Other station markers provide map context only.
- All five starts use a three-second countdown. A route inset, finish beam, direct distance and running time guide the player. Vehicle changes and train waits count. The finish is a 28 m zone on a nearby street, so cars can finish at pedestrian sites. Personal bests and a replay ghost stay on this machine.

## Race checks

The driver uses the same fixed-step handling, speed limits and world collision as play. It follows a street route with a look-ahead steering controller. Times are in seconds. Medals allow 5%, 20% and 50% over the fastest tested time. These times provide a starting point for tuning. Faster routes may exist.

| Route | Hatchback | Bike | Pier transfers | Gold |
|---|---:|---:|---:|---:|
| Big Ben → London Eye | 29.45 | 51.67 | — | 30.92 |
| Buckingham Palace → Trafalgar Square | 45.65 | 88.28 | — | 47.93 |
| Hyde Park Corner → Tower Bridge | 304.43 | 499.40 | — | 319.66 |
| Trafalgar Square → The Shard | 147.40 | 280.70 | — | 154.77 |
| Tower of London → Westminster | 178.95 | 307.97 | 146.45 | 153.77 |

[Sports car](checks/landmarks/sport.jpg) · [Electric SUV](checks/landmarks/electric.jpg) · [Taxi](checks/landmarks/taxi.jpg) · [Hire bike](checks/landmarks/bike.jpg) · [Speedboat](checks/landmarks/boat.jpg)

## Pictures

The tracked images below are Chrome captures. The [progress log](PROGRESS.md) links the work to seven rounds of Westminster comparisons. The full-resolution PNGs under `checks/out` are local and ignored by Git.

- [Westminster Bridge and Big Ben](checks/landmarks/bridge-west.jpg) · [Iron arches](checks/landmarks/river.jpg) · [Parliament](checks/landmarks/parliament.jpg)
- [Westminster Abbey](checks/landmarks/abbey.jpg) · [London Eye](checks/landmarks/eye.jpg) · [Buckingham Palace](checks/landmarks/palace.jpg)
- [Trafalgar Square](checks/landmarks/trafalgar.jpg) · [Piccadilly Circus](checks/landmarks/piccadilly.jpg) · [St Paul's](checks/landmarks/pauls.jpg)
- [Tate Modern](checks/landmarks/tate.jpg) · [Millennium Bridge](checks/landmarks/millennium.jpg) · [The Shard](checks/landmarks/shard.jpg)
- [Tower of London](checks/landmarks/fortress.jpg) · [Tower Bridge](checks/landmarks/towerbridge.jpg) · [Tower Bridge roadway](checks/landmarks/deck.jpg)
- [Hyde Park](checks/landmarks/hyde.jpg) · [St James's Park](checks/landmarks/james.jpg) · [Hyde Park Corner](checks/landmarks/arrival-16.jpg)
- [Race start](checks/landmarks/countdown.jpg) · [Racing](checks/landmarks/race.jpg) · [Ghost](checks/landmarks/ghost.jpg) · [The Tube](checks/landmarks/train.jpg)

## Release checks

Chrome 159 used hardware WebGPU on NVIDIA Blackwell. The WebGL 2 fallback identified the GeForce RTX 5060 Ti. All 19 Vitest tests, three Python tests, both browser backends, the build and the automated production checks passed. Chrome reported no page errors during the production drive. The 1.05 MB minified JavaScript bundle triggered Vite’s size warning. It compresses to about 296 kB with gzip.

| Measurement | Normal · 1920 × 1080 | Ultra · 2560 × 1440 |
|---|---:|---:|
| Production transfer through ready | 28.28 MB | 28.28 MB |
| Visible Chrome frame callbacks, average | 59.4 fps | 59.8 fps |
| Visible Chrome frame callbacks, slowest 1% | 24.9 fps | 31.3 fps |
| Uncapped render throughput, average | 558.2 fps | 474.8 fps |
| Uncapped render throughput, slowest 1% | 136.5 fps | 125.2 fps |

**The visible run fell short of the requested frame rates.** The 120 fps Normal target with lows above 60 and the 60 fps Ultra target passed only in the separate throughput benchmark. The visible sample measured frame callbacks during a six-second first drive, ignoring the first 0.8 seconds. It ran close to 60 Hz and showed hitches. It cannot establish 120 fps presentation. Chrome settings were left alone.

The throughput run drives for 45 seconds after five seconds of warmup, submitting full-resolution offscreen frames with up to three in flight. It waits on GPU completion and copies an image to the window separately at display refresh. The large rates measure rendering capacity under that harness. They are unusually high and should be interpreted cautiously. The benchmark copy also appears brighter than normal gameplay. See the [production measurements](checks/out/release/report.json).

The local `dist` build contains 1,133 files totalling 438.89 MB. Public map and game assets total 437.84 MB, under 2 GB. The development startup transferred 55.51 MB against the same 60 MB budget. See [the development check](checks/out/1798004166951/report.json).

## Reliability

- The [real-time drive](checks/out/soak/summary.json) ran for 3,619 seconds in Chrome across 60 random street starts. At 60 updates a second it logged 216,000 control steps, 14.21 km, 16 river recoveries, 15 resets by the driver and zero browser errors. It obeyed the 30 m/s ceiling. A reset happens after repeated failed attempts to move away from a wall. These counts are for a random controller, not a human lap.
- This hour exposed rising browser memory, from 190 MB to 1.87 GB, and large vertical jumps. Evicted meshes now release renderer event listeners as well as geometry. Surface selection rejects tunnels at incompatible elevations. Camera clearance, parking positions and approach geometry were also corrected. Automated checks now cover these regressions.
- The [first accelerated retest](checks/out/simulation/summary.json) repeated 216,000 steps. Sampled page memory peaked at 258 MB. Average backing storage for steps in legs 13–24 was 237 MB, then 183 MB in the final twelve. This addressed the earlier growth. The seeded driver reacts to obstacles, so the paths diverge after a collision changes. The 3 GB check measures the page, with GPU allocations sampled separately. It does not measure total system or browser-process memory.
- The [final accelerated drive](checks/out/final-drive/summary.json) after bridge and appearance changes completed all 216,000 steps over 60 starts. It covered 14.58 km, stayed at or below 30 m/s, recovered five river entries and needed 20 scripted resets. Peak sampled page memory was 256 MB and peak tracked renderer allocations were 344 MB. No browser errors. The fixes were verified in accelerated runs. The original build received the full real-time hour.

## Limits and decisions for review

- The landmark models are original, stylised Blender work. The best views are around Westminster. Plain roofs, repeated shopfronts, crossed tree cards, approximate entrances and visible changes between distant and local buildings still stand out. Some walls, curbs and paving meet poorly. Park gates, street furnishings and lamps are illustrative. Photos were used only for comparison.
- The terrain and streets come from local survey data. The map remains an approximation of London. Traffic is sparse, with a scripted double-decker on Westminster Bridge and parked vehicles at transfer points. Routing is advisory and can suggest turns against one-way flow. Tunnels are represented below ground but have incomplete entry transitions. The bridge ramps are interpolated. The car can drive through some small decorative objects.
- Handling uses a deterministic 60 Hz kinematic model. There is no rigid-body damage or full Rapier simulation. Collision and recovery favour keeping the player upright. If stuck, reverse while turning, use a discovered destination outside a race, or retry the race with R.
- Sounds are synthesised and simplified. The weather and time of day are fixed. Train travel uses a detailed carriage and shortened timetable. The real stations are represented by entrance markers and stop names. There are no walking sections or station interiors.
- Treat this as a local candidate for playtesting. A human playthrough, Mac performance, the older integrated laptop target and a judgement on visual fidelity remain open. Decide whether the first tuning pass should focus on medal difficulty or on the hardest city turns after trying both the short and long routes. No network services or accounts are required.

## Reproduce the checks

Run `npm.cmd run check` with the local debugging Chrome on port 9222. For the test driver, transfers, arrivals and the hour-long run, use `node checks/events.mjs`, `node checks/play.mjs`, `node checks/arrivals.mjs` and `node checks/soak.mjs`. For accelerated coverage run `node checks/soak.mjs --accelerate` or `node checks/replay.mjs` for physics alone. Build with `npm.cmd run build` and verify the production output with `node checks/release.mjs`. All browser tests use the existing Chrome via local Playwright CDP. Only the test tabs are closed.

Raw inputs, generated tiles, local screenshots and `dist` stay outside Git. This PC already has them. If rebuilding from the local inputs, run `npm.cmd run map` before building. The original scripts and packed art are tracked. See [credits and licences](CREDITS.md) and the [run log](PROGRESS.md).
