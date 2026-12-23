# London Race · Ten-hour build

23 December 2026 · `run/day-1` · Windows, Chrome, GeForce RTX 5060 Ti

**Result.** You can leave a car, walk, switch to a bike, ride the Tube and return to the parked car. All five races remain playable. The biggest visual gains are the street depth, wet roads and train interiors. At walking speed, people and repeated buildings still make it look like a prototype. I would keep this as a local playtest build. Both long drives averaged 59.97 fps, but the Tower return fell just short of the 45 fps low target and startup can hitch.

The final independent scores were **4.93/10 for realism, 6.00/10 for accuracy and 5.87/10 for detail**. [Compare all 30 views](#before-and-after) or open the [three faults per view](docs/reviews/final.md). For a quick comparison, see [Westminster before](checks/review/before/big-ben.jpg) and [after](checks/review/after/big-ben.jpg), [Long Lane before](checks/review/before/street-12.jpg) and [after](checks/review/after/street-12.jpg), or the [Jubilee carriage before](checks/review/before/jubilee.jpg) and [after](checks/review/after/jubilee.jpg).

## Play the local build

From `C:\Users\builder\london-race`, run the following in PowerShell and use the local address Vite prints. The production files are in `dist`. Use the same port for previously saved race records and settings.

```powershell
.\node_modules\.bin\vite.cmd preview --host 127.0.0.1 --port 4173
```

For a quick tour, start on Westminster Bridge, press **E** to leave the hatchback, turn back and re-enter it. Follow the river to a hire rack or go to the Westminster entrance and ride to Waterloo. At Green Park you can switch between the Jubilee and Piccadilly lines.

| Action | Controls |
|---|---|
| Drive or ride | WASD or arrows. Space for the handbrake in a car. |
| Leave or board | E stops and parks a vehicle if there is safe ground. On foot, approach a stationary club vehicle, bike or boat and press E. Moving traffic stays locked. On water, look for a landing. |
| Walk | WASD, Shift to run, Space to jump. Drag to look, scroll for camera distance. |
| Tube | E at the entrance, choose a direction. WASD takes control of walking, G resumes guidance, F sits, E requests the stop, T changes lines at Green Park. |
| Map and races | M opens the map. Search, zoom, set a route or open the race list. F starts an event at a start marker. R retries. Esc pauses. |

## What changed

- The old city shader is gone. Colour, normal and roughness textures stream after Play. The sunset uses depth-based ambient occlusion, anti-aliasing, restrained bloom and colour grading. Rough puddles reflect street fronts. There is no whole-screen motion blur.
- Eight façade families use mapped footprints, tags, heights, local context and measured terrain. The street work began with the Jermyn Street corridor and junction. It now includes joined surfaces, kerbs, paint, furniture, glazed shops, volumetric planting, turn restrictions and traffic on the left.
- Four original cars, the bus, bicycle and launch have rebuilt bodies, interiors, wheels or propulsion, lighting and sound. The driver can leave the vehicle and come back to the same place during the session. The bike has a pedalling rider.
- Seven stations share two rideable lines and 20 entrances. The walk includes stairs, gates, escalators, platforms, opening doors, boarding and the exit. The map displays eleven lines in the area, including services beyond those you can ride. It offers car, bicycle, walking and Tube routes.
- Parliament’s spire and stone, the Abbey, St Paul’s, the Palace forecourt and memorial, the National Gallery, the Piccadilly curve, Wellington Arch, park bridges and the South Bank all received geometry work. Five additional road and pedestrian crossings close gaps along the Thames.

See [the work log](PROGRESS.md) for the iterations and [credits](CREDITS.md) for downloaded CC0 assets. The photographic references were used for comparison only. Generated city tiles and the production directory stay local. The source, generation pipeline and review images are in Git. The previous launch report is preserved in commit `6ac7edd`.

## Test results

I recorded the PC start at **08:25:54 UTC** and froze features at **17:55:55 UTC** on 23 December 2026. Verification continued beyond the ten-hour mark at 18:25:54 UTC, with the last visible race finishing at **18:52:11 UTC**. The release checks found three issues. The placement pass had dropped too many mapped fixtures, the fifth race started facing past a short bend, and offscreen throughput fell below budget. All three checks now pass.

### Visible Chrome performance

The target was steady 60 fps with the slowest 1% above 45 in a visible Normal 1920 × 1080 window. The low figure divides the number of frames in the slowest 1% by their total time. The long tests use real elapsed time between animation callbacks with a recorded control stream. No screenshots were taken during those drives.

| Run | Average fps | Slowest 1% fps |
|---|---:|---:|
| Original Hyde Park Corner → Tower Bridge | 59.92 | 39.94 |
| Final Hyde Park Corner → Tower Bridge | 59.97 | 45.42 |
| Final Tower of London → Westminster | 59.97 | 44.67 |

**The target was met on the longest route and missed on the return from the Tower.** The longest race finished all 18,266 inputs in 304.45 seconds. Twelve intervals exceeded 25 ms, with a worst interval of 45 ms. The original build had 29 intervals over 25 ms. The Tower return finished in 178.96 seconds, with seven intervals above 25 ms and a worst interval of 39 ms. Both drives stayed visible with no page errors. Two of the seven long intervals on the return coincided with active or queued tile work. I moved decoding and texture packing to workers, reused nearby tile data for longer, spread geometry uploads over frames and preloaded the material combinations that caused the largest stalls.

**Live controls.** Both even-numbered review rounds included over ten minutes of unaccelerated keyboard play across foot, road, bicycle, river and Tube, including races. Round 4 took 871 seconds. Walking, boarding, changing modes and leaving the train worked, but the 1% target was inconsistent. The timed bike, hatchback and boat trips needed no recoveries.

| Round 4 keyboard trip | Average fps | Slowest 1% fps |
|---|---:|---:|
| Westminster Bridge on foot | 59.97 | 49.61 |
| Westminster → Waterloo by Tube | 59.91 | 56.50 |
| Trafalgar Square → Shard by bicycle | 59.93 | 44.89 |
| Tower of London → Westminster by car | 59.88 | 42.93 |
| Tower Millennium Pier → Westminster Pier by boat | 59.92 | 44.50 |

### Production and automated checks

The release build in `dist` passed **260 Vitest tests, 39 Python tests**, TypeScript, the Chrome end-to-end suite and the production throughput test. Both WebGPU and WebGL 2 loaded the game on the RTX 5060 Ti. The Chrome connection occasionally timed out on the first attempt and succeeded on retry. Vite warned that some chunks exceed 500 kB. The production opening transferred 25.31 MB locally. The larger development opening measured 55.79 MB against the unchanged 60 MB cap. The development check reported 670.56 MB memory and 528.52 MB map data.

| Production WebGPU | Visible opening fps | Visible slowest 1% | Offscreen fps | Offscreen slowest 1% |
|---|---:|---:|---:|---:|
| Normal 1920 × 1080 | 59.95 | 48.66 | 130.33 | 83.37 |
| Ultra 2560 × 1440 | 55.08 | 7.92 | 122.40 | 78.31 |

**Startup still hitches.** The visible opening numbers sample six seconds of driving after the world reports ready, excluding the first 0.8 seconds. The Ultra result includes a severe pause. An earlier Normal build also had a low near 8 fps on this short test. An instrumented Ultra launch found long frames during loading, including one of 2.19 seconds before the timed drive. The same stall did not recur during that instrumented drive. The offscreen test measures completed GPU work independently of screen refresh. Its pass does not guarantee smooth starts.

Two development throughput attempts fell short of the 120 fps minimum at 118.80 and 117.17. I split the static bridge ironwork and banks into sections so the camera and reflection passes can skip offscreen parts. A regression test preserves triangle winding, multiplicity and shared vertices. This reduced the Big Ben view from 8.34 million submitted triangles to 7.61 million. The final development check reached 125.25 fps and 76.67 for its slowest 1%.

The fifth race originally placed the hatchback about 9.35° off the recorded driving line. A long segment after a short bend pulled the start heading towards the inside wall. The starting direction now follows the first eight sampled intervals on the road. The same 10,737 inputs reached Westminster after the fix. The par time, medal thresholds, inputs and finish condition are unchanged.

### World and play checks

- The original count of 47,899 fixtures failed the requirement of more than 48,000. Restoring surveyed positions near walls brought the count to **48,378**. Every tested origin has a supporting triangle within tolerance. All 323 collision tiles matched the production files.
- The game found access, safe exits and a return to the same ride for 2,792 bikes and 808 cars. All 20 Tube entrances passed. All five races finished with both a hatchback and bicycle in the collision simulation. The tests retain the boat shortcut and existing medal times.
- Chrome checks covered all 17 landmark arrivals, five race grids, the map at desktop and compact sizes, search and routing across all four modes, all six rides, stopping, walking, jumping, reboarding, all three street thresholds, platform movement, sitting, alighting, a transfer from Piccadilly Circus via Green Park to Waterloo, sound and replay. The traffic audit observed no contacts at nine sites, although one site had 18 long waits and two sites saw no traffic.
- A 3,641.91-second real-time stress run on the earlier street build completed 216,000 simulation steps in 60 visible drives. The corrected city passed a separate accelerated 216,000-step test over 11.63 km. It recorded 29 scripted resets, two water recoveries, a peak of 46 loaded tiles, 1.14 GB estimated GPU use, 2.84 MB of buffer growth between comparison windows and no browser errors. The maximum speed remained 30 m/s.

## Known faults and next work

1. **Start with the weakest street views.** West Carriage Drive needs planted verges, more convincing tree bases and legible cycle markings. The Westminster entrance needs a more accurate arcade and recognisable neighbours. Vary shop depth and upper floors across districts before adding detail to individual shots. On Lower Thames Street the bridge supports are visible but the landing still looks detached.
2. **Fix the people at walking distance.** Walkers can cross their feet, clip trees or look detached from the ground. Faces and hands are angular. The pedalling rider, drivers and train passengers share these limitations. Improve avoidance, group movement and contact shadows alongside the models.
3. **Improve sustained frame pacing.** Profile the heaviest frames in the two long visible runs and repeat on a second machine. Worker decoding and shader preloading removed several large stalls. Tile uploads, dense blocks, shadows, sunlight on wet dividers and repeated distant glazing still merit attention.
4. **Check navigation and traffic in use.** The traffic simulation can form persistent queues. There are occasional awkward turns and parking positions. Collision tests cover named routes and vehicle access. A fixture can pass a centre-height test and still clip a slope at its edge. Bridge approaches and embankments need more on-foot coverage.
5. **Close the remaining gaps in the Tube and map.** The direction selector and a short fade connect street stairs to a compressed station scene. Several halls share a layout. Repeated adverts and blank stretches on route strips are visible. The map can crowd the Westminster labels and clip the Abbey. Reopen M to update routes. They do not respond to live traffic or all complex turn bans.
6. **Refine the landmarks.** Bring back relief and tracery, improve the statuary and match the immediate surroundings. Some dimensions were inferred. The archer is about 13 m east of its surveyed site, some jets and birds are static, and London street façades are procedural interpretations. Parked vehicle positions last for the session. Hardware other than this PC remains untested.

The [ordered backlog](docs/BACKLOG.md) gives the next investigations. No test or performance limit was relaxed.

## Review method

The baseline was taken before changing the game. The fixed [camera list](checks/views.json) uses seed 20261223 for a 6 × 2 geographic sample of ordinary streets, with street eyes 1.64 m above ground. The other views cover ten landmarks, two entrances, two carriages, two vehicles and two map scales. All 60 captures were checked for valid 1920 × 1080 JPEG data. They were captured through Chrome at Normal quality. Moving people, passing traffic and streamed shadows can differ between exposures. The rated images show the corrected city before the final race heading and off-camera culling fixes. I also inspected the resulting grid and production bridge view at full resolution in Chrome.

Each round used a fresh reviewer who saw the pictures and local reference photos without code or prior scores. Marks are subjective against a modern commercial open-world game. The reviewers differed, so small shifts are inconclusive. Round 1 measures the game after stages 0–8. Only the images document the original baseline. Street scores reflect resemblance to similar London streets. Most addresses lack an exact photographic match. The Westminster entrance, original hatchback and maps lack exact photographic matches. The map grades describe clarity and visible relationships. Coordinates were outside the scope of the photographic review.

| Independent review | Realism | Accuracy | Detail |
|---|---:|---:|---:|
| [Round 1](docs/reviews/round-1.md) | 4.80 | 5.77 | 5.67 |
| [Round 2](docs/reviews/round-2.md) | 5.00 | 5.67 | 5.70 |
| [Round 3](docs/reviews/round-3.md) | 5.77 | 6.23 | 5.97 |
| [Round 4](docs/reviews/round-4.md) | 5.17 | 6.07 | 6.00 |
| [Round 5](docs/reviews/round-5.md) | 5.53 | 5.83 | 6.03 |
| [Final](docs/reviews/final.md) | 4.93 | 6.00 | 5.87 |

## Before and after

Select a picture to open its full-size JPEG. Each row gives the final scores for **realism / accuracy / detail**, out of ten.


### Landmarks

Group averages were 5.00 / 6.50 / 6.00.

| View and scores | Before | After |
|---|---|---|
| Elizabeth Tower<br>6 / 8 / 7 | [![before Elizabeth Tower](checks/review/before/big-ben.jpg)](checks/review/before/big-ben.jpg) | [![after Elizabeth Tower](checks/review/after/big-ben.jpg)](checks/review/after/big-ben.jpg) |
| Palace of Westminster<br>5 / 7 / 6 | [![before Palace of Westminster](checks/review/before/parliament.jpg)](checks/review/before/parliament.jpg) | [![after Palace of Westminster](checks/review/after/parliament.jpg)](checks/review/after/parliament.jpg) |
| Westminster Abbey<br>5 / 7 / 6 | [![before Westminster Abbey](checks/review/before/abbey.jpg)](checks/review/before/abbey.jpg) | [![after Westminster Abbey](checks/review/after/abbey.jpg)](checks/review/after/abbey.jpg) |
| Buckingham Palace<br>5 / 7 / 6 | [![before Buckingham Palace](checks/review/before/palace.jpg)](checks/review/before/palace.jpg) | [![after Buckingham Palace](checks/review/after/palace.jpg)](checks/review/after/palace.jpg) |
| Trafalgar Square<br>5 / 6 / 6 | [![before Trafalgar Square](checks/review/before/trafalgar.jpg)](checks/review/before/trafalgar.jpg) | [![after Trafalgar Square](checks/review/after/trafalgar.jpg)](checks/review/after/trafalgar.jpg) |
| Piccadilly Circus<br>5 / 6 / 6 | [![before Piccadilly Circus](checks/review/before/piccadilly.jpg)](checks/review/before/piccadilly.jpg) | [![after Piccadilly Circus](checks/review/after/piccadilly.jpg)](checks/review/after/piccadilly.jpg) |
| St Paul’s Cathedral<br>5 / 6 / 6 | [![before St Paul’s Cathedral](checks/review/before/pauls.jpg)](checks/review/before/pauls.jpg) | [![after St Paul’s Cathedral](checks/review/after/pauls.jpg)](checks/review/after/pauls.jpg) |
| Tower Bridge<br>5 / 6 / 6 | [![before Tower Bridge](checks/review/before/tower.jpg)](checks/review/before/tower.jpg) | [![after Tower Bridge](checks/review/after/tower.jpg)](checks/review/after/tower.jpg) |
| London Eye<br>5 / 7 / 6 | [![before London Eye](checks/review/before/eye.jpg)](checks/review/before/eye.jpg) | [![after London Eye](checks/review/after/eye.jpg)](checks/review/after/eye.jpg) |
| Hyde Park<br>4 / 5 / 5 | [![before Hyde Park](checks/review/before/hyde.jpg)](checks/review/before/hyde.jpg) | [![after Hyde Park](checks/review/after/hyde.jpg)](checks/review/after/hyde.jpg) |

### Ordinary streets

Group averages were 4.42 / 5.42 / 5.25.

| View and scores | Before | After |
|---|---|---|
| 01 · West Carriage Drive<br>4 / 5 / 4 | [![before 01 · West Carriage Drive](checks/review/before/street-01.jpg)](checks/review/before/street-01.jpg) | [![after 01 · West Carriage Drive](checks/review/after/street-01.jpg)](checks/review/after/street-01.jpg) |
| 02 · South Street<br>5 / 6 / 5 | [![before 02 · South Street](checks/review/before/street-02.jpg)](checks/review/before/street-02.jpg) | [![after 02 · South Street](checks/review/after/street-02.jpg)](checks/review/after/street-02.jpg) |
| 03 · Regent Street St James's<br>5 / 6 / 6 | [![before 03 · Regent Street St James's](checks/review/before/street-03.jpg)](checks/review/before/street-03.jpg) | [![after 03 · Regent Street St James's](checks/review/after/street-03.jpg)](checks/review/after/street-03.jpg) |
| 04 · Victoria Embankment<br>5 / 6 / 6 | [![before 04 · Victoria Embankment](checks/review/before/street-04.jpg)](checks/review/before/street-04.jpg) | [![after 04 · Victoria Embankment](checks/review/after/street-04.jpg)](checks/review/after/street-04.jpg) |
| 05 · Lawrence Lane<br>4 / 5 / 5 | [![before 05 · Lawrence Lane](checks/review/before/street-05.jpg)](checks/review/before/street-05.jpg) | [![after 05 · Lawrence Lane](checks/review/after/street-05.jpg)](checks/review/after/street-05.jpg) |
| 06 · Lower Thames Street<br>4 / 5 / 5 | [![before 06 · Lower Thames Street](checks/review/before/street-06.jpg)](checks/review/before/street-06.jpg) | [![after 06 · Lower Thames Street](checks/review/after/street-06.jpg)](checks/review/after/street-06.jpg) |
| 07 · Brompton Road<br>5 / 6 / 6 | [![before 07 · Brompton Road](checks/review/before/street-07.jpg)](checks/review/before/street-07.jpg) | [![after 07 · Brompton Road](checks/review/after/street-07.jpg)](checks/review/after/street-07.jpg) |
| 08 · Stratton Street<br>4 / 5 / 5 | [![before 08 · Stratton Street](checks/review/before/street-08.jpg)](checks/review/before/street-08.jpg) | [![after 08 · Stratton Street](checks/review/after/street-08.jpg)](checks/review/after/street-08.jpg) |
| 09 · Whitehall Court<br>4 / 5 / 5 | [![before 09 · Whitehall Court](checks/review/before/street-09.jpg)](checks/review/before/street-09.jpg) | [![after 09 · Whitehall Court](checks/review/after/street-09.jpg)](checks/review/after/street-09.jpg) |
| 10 · Hercules Road<br>4 / 5 / 5 | [![before 10 · Hercules Road](checks/review/before/street-10.jpg)](checks/review/before/street-10.jpg) | [![after 10 · Hercules Road](checks/review/after/street-10.jpg)](checks/review/after/street-10.jpg) |
| 11 · Lavington Street<br>4 / 5 / 5 | [![before 11 · Lavington Street](checks/review/before/street-11.jpg)](checks/review/before/street-11.jpg) | [![after 11 · Lavington Street](checks/review/after/street-11.jpg)](checks/review/after/street-11.jpg) |
| 12 · Long Lane<br>5 / 6 / 6 | [![before 12 · Long Lane](checks/review/before/street-12.jpg)](checks/review/before/street-12.jpg) | [![after 12 · Long Lane](checks/review/after/street-12.jpg)](checks/review/after/street-12.jpg) |

### Tube

Group averages were 5.25 / 6.25 / 6.50.

| View and scores | Before | After |
|---|---|---|
| Westminster entrance<br>4 / 4 / 5 | [![before Westminster entrance](checks/review/before/westminster-entry.jpg)](checks/review/before/westminster-entry.jpg) | [![after Westminster entrance](checks/review/after/westminster-entry.jpg)](checks/review/after/westminster-entry.jpg) |
| Piccadilly Circus entrance<br>5 / 5 / 5 | [![before Piccadilly Circus entrance](checks/review/before/circus-entry.jpg)](checks/review/before/circus-entry.jpg) | [![after Piccadilly Circus entrance](checks/review/after/circus-entry.jpg)](checks/review/after/circus-entry.jpg) |
| Jubilee carriage<br>6 / 8 / 8 | [![before Jubilee carriage](checks/review/before/jubilee.jpg)](checks/review/before/jubilee.jpg) | [![after Jubilee carriage](checks/review/after/jubilee.jpg)](checks/review/after/jubilee.jpg) |
| Piccadilly carriage<br>6 / 8 / 8 | [![before Piccadilly carriage](checks/review/before/piccadilly-train.jpg)](checks/review/before/piccadilly-train.jpg) | [![after Piccadilly carriage](checks/review/after/piccadilly-train.jpg)](checks/review/after/piccadilly-train.jpg) |

### Vehicles

Group averages were 5.00 / 5.50 / 6.00.

| View and scores | Before | After |
|---|---|---|
| Hatchback<br>5 / 6 / 6 | [![before Hatchback](checks/review/before/hatch.jpg)](checks/review/before/hatch.jpg) | [![after Hatchback](checks/review/after/hatch.jpg)](checks/review/after/hatch.jpg) |
| Hire bike<br>5 / 5 / 6 | [![before Hire bike](checks/review/before/bike.jpg)](checks/review/before/bike.jpg) | [![after Hire bike](checks/review/after/bike.jpg)](checks/review/after/bike.jpg) |

### Map

Group averages were 7.00 / 7.00 / 7.50.

| View and scores | Before | After |
|---|---|---|
| Whole map<br>7 / 7 / 7 | [![before Whole map](checks/review/before/atlas.jpg)](checks/review/before/atlas.jpg) | [![after Whole map](checks/review/after/atlas.jpg)](checks/review/after/atlas.jpg) |
| Local streets<br>7 / 7 / 8 | [![before Local streets](checks/review/before/local.jpg)](checks/review/before/local.jpg) | [![after Local streets](checks/review/after/local.jpg)](checks/review/after/local.jpg) |
