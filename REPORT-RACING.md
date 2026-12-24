# London Race

[Play London Race](https://london-race-apex.captivatingcrumb128.chatgpt.site/) · [Race friends](docs/FRIENDS.md) · [Progress](PROGRESS.md)

[Demo guide](docs/YC-DEMO.md) · [Tower Bridge](docs/demo/tower-bridge.jpg) · [Flyover](docs/demo/flyover.jpg) · [City of London School](docs/demo/school.jpg)

[Previous title and controls](checks/out/knock-final/cover.jpg) · [Street names and arrival cards](checks/out/street-1/6-location-2.jpg) · [Wet Westminster Bridge](checks/out/reflection-1/blocked.jpg) · [Room garage](checks/out/long-duo-2/swapped.jpg) · [Eight drivers](checks/out/eight-4/results-0.jpg)

Public version 7 includes the Queen Victoria Street course, racing physics, audio and private rooms. A fresh Chrome session reached the menu in 9.5 seconds and drove on Tower Bridge within 28 seconds on the test machine. Two anonymous clients verified the shared start on the public service.

## First drive

Press **Enter** for Quick Play from Tower Bridge. The 4.10 km Embankment route follows Queen Victoria Street past City of London School and stays north of the Thames through Blackfriars. Look left at the school to see the pedestrian bridge. Watch the three aerial shots or press Enter to skip. Ultra is the default. Expert and Pro drivers brake later, and cutting the inside of a bend now costs speed.

For a second drive, choose **Select race** and start **Clockwork**. Race from Big Ben across Westminster Bridge past the London Eye, then take Waterloo Bridge to finish on Strand. Aim for a blue lightning pad, brake for the bend and hold Shift as you accelerate out. The gauge stores two charges. Boost increases acceleration up to the existing 30 m/s speed cap. A full bar lasts five seconds under load.

For a longer demo, choose **Cathedral Run** in Afterglow to race from St Paul’s to Tower Bridge. Try **Royal Circuit** for two laps around the Palace and St James’s Park, or **London Grand Tour** to cross the city. Pick a car from the event screen, change the weather, or switch from Expert to Club, Pro or a solo time trial.

| Action | Keyboard |
| --- | --- |
| Accelerate, brake and steer | WASD or arrows |
| Drift and boost | Space and Shift |
| Recover to a recent safe spot, restart event | X and R |
| Change view | B |
| Look left, right, behind | Q, C, V |
| Orbit and raise the chase camera | Drag either mouse button. Release to centre. |
| Tracks, garage, map | T, G, M |
| Toggle audio | U |
| Pause | Esc |

Driving also supports gamepad sticks and triggers, A for drift, RB for boost and Y for recovery. Gamepad recovery and touch controls were tested with emulation in Chrome. Physical controllers and phones still need testing. Use desktop Chrome with hardware acceleration for the best experience.

## What's in the build

- Twelve courses through central London. The event map previews the route, length, lap count, medals and local best.
- Twelve original sports cars. Change paint, drag to orbit, and compare launch, braking, turn-in and drift.
- Seven computer drivers compete in Club, Expert and Pro. Expert is the default on a fresh save. They collect boost, brake and contest passing lanes. Cars stay visible during contact. Impacts can knock you off line.
- The off-course clock warns for five seconds. Going over the limit moves you back to a safe point behind the field, bounded by the start. A separate recovery helps cars pinned on the course under throttle.
- Private multiplayer for two to eight drivers on the public site or on one Node server. Pick a course, set weather, create a room and share its code. No bots fill vacant seats. The [room guide](docs/FRIENDS.md) covers rematches and hosting.
- 972 street plates for 630 mapped names, 113 Underground entrance signs and 277 direction signs. Area boundaries and post locations are approximations. The 17 illustrated location cards use the game's map artwork.
- Eight Sound recordings cover idle, two combustion engines, electric drive, spray, skidding, boost and crashes. Seven engine profiles change with the selected car. Rival engines pan with the camera. Buildings add short stereo echoes. Door taps are shorter and quieter than head-on impacts. No music.
- Free drive stays in the car. Street-level Tube entrances are scenery. A red T marks stations on the race maps.
- Afterglow, Clear day, Downpour, Midnight, River fog, Sun shower and Changing conditions. Detailed materials stream as you play. Some distant buildings and off-route streets are simplified.
- Times, settings, selected car and personal ghosts are local to the browser. Each browser origin has separate storage. The compiled game on port 5266 starts with its own records. Existing times on [port 4173](http://127.0.0.1:4173/) stay there.

## Longer races and breakable street furniture

The title and loading screens show an [unedited in-game capture](public/art/launch-london.jpg) of the Kestrel at Westminster Bridge on Normal. The [capture script](checks/frontCover.mjs) uses the game’s photo camera.

All 12 events pass the [one-minute check](checks/raceLength.test.ts) at the 30 m/s speed limit, allowing for grid positions and checkpoint widths. The five revised courses have separate records so an older, shorter run cannot win a medal on a longer course.

| Event | Length | Automated finish with seven rivals |
| --- | ---: | ---: |
| The Mall | 1,964 m | 1:24.04 |
| Clockwork | 2,284 m | 1:43.07 |
| Regent Rush | 2,132 m | 1:50.10 |
| Gallery Row | 2,477 m | 1:57.19 |
| Park Lane | 2,402 m | 2:09.29 |

The [five timed drives](checks/out/longer-streets/runs.json) used boost in Chrome on Normal at 1080p. They were recorded before the street furniture changes. Visible frame rates averaged 59.2–60 fps, with 1% lows of 29.4–58.6 fps during development.

Cars can knock down [lampposts](checks/out/knock-final/fall-1.jpg), bollards, [signs](checks/out/knock-gl/fall-3.jpg), bins, benches and planters. Knocked-down lamps lose their glow. Debris clears after about five seconds and the objects stay down until the next race or restart. Buildings, tree trunks and protective railings stay solid. In multiplayer each browser resolves prop damage locally from visible cars, so distant impacts can differ between players.

### Tower Bridge build

The static and standalone builds passed with Vite's chunk-size warning. The [local delivery archive](checks/out/London-Race-YC.zip) includes the generated city tiles, eight audio files and the room server. See the [demo guide](docs/YC-DEMO.md).

- TypeScript, 400 Vitest tests and 40 pipeline tests passed. The route suite checks all twelve flyovers. The revised Embankment passed [four accelerated runs](checks/out/qvs-drive/corner.json). The [school entrance](docs/demo/school.jpg) and [footbridge flyover](checks/out/qvs-opening/crossing.jpg) show the new course.
- Before the route change, the [paired test](checks/out/qc-pair-3/grid.jpg) joined two Chrome clients to the built server. Only the host skipped the tour. Both clients received the same countdown, moved, reported their opponents' progress and handled a pause and departure.
- Before the route change, [WebGPU and WebGL 2](checks/out/1798152518930/report.json) passed on the RTX 5060 Ti. The startup transfer was 57.34 MB. The first throughput run with multiple games open missed budget at 103 fps with a 47 fps low. After throttling inactive menu rendering and restarting Chrome, the rerun reached 211.9 fps with a 99.5 fps low. These figures measure offscreen throughput at Normal. Visible Ultra gameplay was not benchmarked. An additional check held the WebGPU request open until WebGL 2 took over, then verified that the tour could be skipped and the car accelerated.
- Tested browser output for engine, boost and impact sounds, resume after suspension and the U shortcut. Physical speaker output remains unverified.

### Previous measurements

The following measurements describe the earlier build. TypeScript, 382 Vitest tests, 40 Python tests, the static build and the standalone server build passed. [Two Chrome clients](checks/out/compiled-longer/boost.jpg) joined a private race on port 5266, accelerated, boosted, paused and left. Vite warns about the main bundle size (548 kB compressed).

The [initial benchmark](checks/out/1798148201545/report.json) fell below budget during concurrent work. The [isolated Chrome check](checks/out/1798148291389/report.json) passed both renderers with a 57.25 MB opening transfer. WebGPU throughput was 130.91 fps with a 69.91 fps 1% low. These figures measure rendering capacity. The timed drives above measure the visible game.

[On-course recovery](checks/out/both-railings/notice.jpg) freed the car after holding the accelerator against the north rail. A right turn broke a bollard and reached the [outer parapet](checks/out/both-railings/parapet.jpg). The car [returned in eighth](checks/out/both-railings/penalty.jpg) after 5.003 seconds off course. Keyboard and emulated gamepad recovery also passed.

## Previous build measurements

### Play and difficulty

An [automated keyboard driver](checks/out/keys-2/keyboard.json) finished all 12 courses across the seven weather settings, reaching 30 m/s with boost in every race. It won three of four on Club, two of four on Expert and none on Pro. The tracks differed between levels, so the results cannot predict human win rates.

[The fast Expert run](checks/out/expert-2/runs.json) completed all 12 courses in a Raptor LM on clear roads. The automated driver won six races, all on longer routes. It averaged 59.88–59.97 fps with 1% lows of 51.45–59.49 at Normal 1080p on this machine. Earlier changing-weather trials fell below 45 fps on some busy starts. Camera sweeps used real mouse events while driving. [WebGPU](checks/out/orbit-1/performance.json) measured 59.97 fps with a 59.52 fps 1% low. [WebGL 2](checks/out/orbit-gl/performance.json) measured 59.87 with a 52.20 fps 1% low. Both returned to chase view when the driver released the mouse.

In the [final mixed calendar](checks/out/endurance-11/runs.json), the Pro driver got stuck on two courses. I moved the line in from the kerb at Admiralty Arch and the north end of Waterloo Bridge. [36 corner trials](checks/out/ties-2/corner.json) passed, then [both original cases](checks/out/ties-real/runs.json) passed again in real time, with the same cars and conditions. The Nimbus missed the podium by 0.03 s on [The Mall](checks/out/ties-real/9-2-end.jpg). The Meridian finished second on [Two Bridges](checks/out/ties-real/6-11-end.jpg).

Combining the ten clean finishes and the two reruns gives 42,383 m, 319 gates and 229 boosts collected. The per-course average was 59.63–59.97 fps. The 1% low fell below 45 fps on Gallery Row (43.80) and Clockwork (38.08). An isolated [Clockwork repeat](checks/out/clockwork-repeat/runs.json) on the same settings reached 48.17. The dip is intermittent. All twelve races kept seven rivals and stayed at or below 30 m/s.

### Contact and recovery

The [impact test](checks/out/contact-final/impact.jpg) kept all seven rivals visible and slowed the striking car from 23 to 10.16 m/s. Pausing froze the [warning](checks/out/contact-final/warning.jpg). After five seconds of active off-course time, the [driver rejoined in eighth](checks/out/contact-final/penalty.jpg). The [keyboard](checks/out/rescue-final/keys.jpg) and [emulated gamepad](checks/out/rescue-final/pad.jpg) recovery controls passed. Holding the throttle against the barrier triggered [automatic recovery](checks/out/auto-final/moving.jpg). A parked car stayed put.

Holding Shift while braking showed [Release brake](checks/out/mix-final/blocked.jpg). Lifting the brake while still holding Shift [activated boost](checks/out/mix-final/burst.jpg). Pausing silenced the output.

### Sound and multiplayer

The [stereo check](checks/out/stereo-final/output.json) measured 811 frames of the game output in Chrome. Both channels peaked below 0.34, with separate left and right signals. All six loops, boost and impact played. Physical speakers were not evaluated.

[Two Bridges](checks/out/long-duo-2/finish-0.jpg) ran for two laps with a guest pause and shared weather. Both drivers saw identical results. The [eight-window test](checks/out/eight-4/session.json) used four WebGPU and four WebGL 2 contexts with automated driving. All eight finished Clockwork and agreed on the result. When the host left, all seven remaining drivers finished [The Mall at midnight](checks/out/eight-4/results-1.jpg). Eight simultaneous WebGPU contexts on this PC stalled on loading the sixth window. Separate machines and internet play remain unverified.

The [compiled head-to-head race](checks/out/compiled-final/boost.jpg) ran with keyboard controls on a local Node server. Both clients saw the same start and the host’s boost. The guest paused, the host saw the stopped car and both could leave the race.

### Production build

TypeScript, 353 Vitest tests, 40 Python tests, [WebGL 2 and WebGPU](checks/out/1798135385221), the production build and the standalone multiplayer build passed. Vite flags the large main JavaScript bundle, 545 kB compressed. Opening transfer measured 25.82 MB on the compiled game. The cap is 60 MB.

[Chrome release checks](checks/out/release/report.json) on the RTX 5060 Ti passed the existing throughput and download budgets. The first six seconds of Free drive still have short hitches as detail streams in. The table separates measured frame delivery to the window from rendering capacity.

| Preset | Visible fps | Visible 1% low | Throughput fps |
| --- | ---: | ---: | ---: |
| [Normal 1080p](checks/out/release/normal-drive.png) | 59.38 | 25.02 | 133.24 |
| [Ultra 1440p](checks/out/release/ultra-drive.png) | 59.41 | 26.46 | 119.17 |

## Restart the updated game

The [local build](checks/out/club-1798153571729/) contains the server and game together. From the project directory, use the following PowerShell commands to restart it after shutdown.

```powershell
$env:PORT = '5266'
$env:GAME_HOST = '127.0.0.1'
node checks/out/club-1798153571729/server.mjs
```

## Next checks

1. Measure streaming and graphics compilation on cold launches in Free drive, Gallery Row and Clockwork. Bring the slowest 1% above 45 fps in those scenes.
2. Test the room service on separate physical machines with real latency. The local address works only on this PC.
3. Playtest the difficulty with human drivers across repeated courses. Check touch controls and physical controllers before claiming mobile support.
