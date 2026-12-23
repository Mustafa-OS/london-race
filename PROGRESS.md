# Part A · 23 December 2026

Branch `run/day-1`. Await Mustafa's **go** after Part A. The launch brief and later instructions in `docs/prompts/` take precedence over the plans. Use longitude −0.176 to −0.072 and latitude 51.498 to 51.516. Keep the larger source grid for skyline and later expansion. Start Job 1 at Westminster Bridge after go.

## A1 · Tools

Git 2.56.1.windows.2, Node 26.15.1, Python 3.13.17, Blender 5.3.1, Chrome 159.0.8154.113 and Codex CLI 0.180.0-alpha.5. The initial storage check found 153.6 GB free. Mustafa freed space, taking it to 332 GB. The later check passed with 329.7 GB free.

## A2 · Packages and comparison material

- Exact JS dependencies in `package-lock.json`. npm ran with a project-local cache and lifecycle scripts disabled. Offline npm dependency inspection passed. Node loaded Three r188, initialized Rapier 0.21.0 and read the Blender proof with glTF-Transform.
- Windows blocked ensurepip in its private temporary directory. Used command-local TEMP and TMP under ignored `checks/out/`, and uv 0.14.0 from the official PyPI Windows wheel verified against the index SHA-256. All Python wheels came from the official PyPI index and installed into `.venv/`. See `requirements.lock` for all 22 versions. The plan pins Python 3.13 and names the packages without individual versions.
- See [credits](CREDITS.md). Verified Poly Haven downloads against publisher file sizes and digests. Converted the 95 MB tree buffer and its textures into a 24.7 MB compressed GLB and reopened it. Original tree files stay in ignored raw storage. Stored four CC0 Kenney interface effects.
- Fetched origin and merged its main commit 39ede7c at 4a78ee6. Confirmed 102 photos across ten folders plus SOURCES.md and VISUAL-NOTES.md. Read the notes before selecting more references. Aim for a pink-orange sunset after rain, cooler shadows and broken wet reflections. Photos are for comparison only. Keep logos out of the game.
- Commons search returned busy errors. Used article and category listings to locate Commons files and included the Wikimedia thumbnail host. Downloaded one photo at a time, six per additional landmark. All 162 JPEGs decode, have distinct hashes and have source records. The 60 additions have individual author and licence links in each folder.

## A3 · Map data verified

- `npm run fetch` runs `pipeline/fetch.py` with the project Python. Downloads are limited to two workers. The first process ended early. Resuming from the manifest preserved completed files. After HTTP 429 responses, increased the retry allowance and backoff, including the service's numeric Retry-After. Recovered all nine gaps from the full pass.
- Verified all 301 checksums on a second run without downloads. The 1,389,692,573 bytes include 150 DTM and 150 DSM squares at 1 m resolution in EPSG:27700. Read every raster and verified each extent. All 48 launch-area rasters are present. Osmium read 2,249,652 ways in the Greater London extract with replication timestamp 2026-12-22 21:21:12 UTC. No partial files remain.
- Raw inputs and their dated manifest stay in ignored `data/raw/`. The full grid supports the smaller playable rectangle and future expansion. Preserve the building-count check against the full source area when clipping the playable map.

## A4 · Partial sandbox proof

- The host session already had full access and approval_policy set to never. The launcher limits full-access project work to Git status, diff, log, add, commit, switch, branch, fetch and merge. It uses process-local author and committer variables for Mustafa-OS. No active project hooks were present. The earlier scratch proof used an isolated Git identity under checks/out. Two consecutive prompt-free commits edae539 and f51d0cf saved the instructions. This launcher convention applies to this session. Keep Git configuration and hooks untouched.
- The plain CLI failed to inherit the registered app identity. Used the packaged app context to invoke the Windows restricted-token sandbox with the project as working directory. Verified a restricted token. The managed sandbox service was unavailable to the CLI. A sandbox scratch commit worked. The project Git directory denied writes, hence the agreed Git exception. The offline proxy still permits direct sockets. After go, use only local resources and perform no internet requests, including fetch.
- Blender rendered a 640 × 360 PNG with Cycles OptiX on the RTX 5060 Ti. Moved the fallback OptiX cache under checks/out and set OPTIX_CACHE_PATH there for subsequent commands. Blender also exported a 1,936-byte GLB. Vitest 5.1.2 passed the PNG check using its thread pool after Windows denied the fork pool. Fixed the scratch PNG test to resolve the image relative to its module when launched from the project root. The separate Chrome diagnostic retains its image-size assertion and still fails at browser startup. Python imported pyproj 3.8.0, rasterio 1.5.2, shapely 2.2.0 and osmium 4.4.0. Pytest 9.2.0 passed the coordinate, geometry and terrain check.
- **Initial launch failure** Chrome via Playwright failed to spawn with EPERM. Direct headless Chrome failed to create its Mojo channel with Windows access denied, including with a project-local profile, TEMP and TMP. The subsequent CDP proof is recorded below. Keep both sandboxes active. Proof files, scripts and logs are under ignored `checks/out/`.

## A5 · Handoff

AC sleep is set to Never. The Windows Update pause could not be verified. System settings have been left to Mustafa. Internet use ends at go by instruction. Wait for go before any game jobs.

## Chrome follow-up · Hardware WebGPU passed twice

- Launching a Node child with inherited output worked. A single piped stdout or stderr reproduced EPERM, as did the two extra control pipes. Playwright's first pipe is stdout. In a matching Win32 probe, CreateNamedPipeA succeeded and CreateFileA on its client end returned Windows error 5, access denied. The probe path was `\\?\pipe\uv\18446744073709551615-15860`. The PID varies. This isolates the Node spawn failure before Chrome starts. Direct Chrome processes launched but failed in their own Mojo channel setup.
- Playwright's installer hit the same fork error. Downloaded Playwright's exact Chrome for Testing build 161.0.8219.4 (revision 1260) from its reported CDN URL into ignored `checks/out/pw-browsers/`. Local TEMP, TMP and private profile directories did not resolve the launch failure. The optional PowerShell signature check was unavailable. Verified the downloaded version and ZIP extraction.
- Mustafa launched separate Chrome 159.0.8154.113 with a blank profile and loopback debugging on port 9222. Leave that instance running for visual checks. From the restricted sandbox, run `node checks/graphics/prove.mjs`. Playwright connects over CDP and opens only local diagnostic pages. The server binds to 127.0.0.1 and serves a fixed file list. The command closes its own test tabs and disconnects.
- Two consecutive 1920 × 1080 captures passed on NVIDIA GeForce RTX 5060 Ti, driver 32.0.16.2147. Three.js used WebGPU, vendor nvidia, architecture blackwell, isFallbackAdapter false. No console errors. Windows Chrome warned that powerPreference is ignored. Actual hardware was verified independently. Inspected both PNGs at full size. Different gold knot orientations, reflected light, textured road and plinth were visible. Local evidence in `checks/out/webgpu-1.png`, `webgpu-2.png` and matching JSON files.
- This resolves the visual-check blocker via CDP. Direct sandbox launches still fail. A4 remains partial for the agreed Git exception and network isolation limits. Wait for go.

## Continuation · preflight

The [continuation brief](docs/prompts/2026-12-23-continuation.md) supersedes the previous wait for go. Start Job 1 only when all checks pass. The workspace-write sandbox is active. Verified a project-local write and read under checks/out. Started on a clean run/day-1 at 124bec8 with all 162 reference JPEGs, both prior WebGPU captures, the local Python environment and JS dependencies present. Recomputed all 301 SHA-256 digests against the raw manifest with no discrepancies. The first check commit saved the brief at 5691b19. This second commit records the handoff before the Blender, Vitest and Chrome checks. No remote operations.

## Go · 23 December 2026

Mustafa explicitly approved Full access for this run only, superseding all earlier sandbox requirements. The [exact limits](docs/prompts/2026-12-23-run.md) apply. Only game work with Chrome, Blender, Node, Python and Git, project-only writes except normal tool caches and temp, loopback only, no settings changes, installs, publication or history rewrites. Leave Mustafa's Chrome running. The previous restricted session timed out on 9222 even after config changes. Both Git commits, Blender OptiX and Vitest passed. Inspected checks/out/webgpu-preflight.png at 1920 × 1080. Hardware WebGPU on RTX 5060 Ti confirmed via CDP, no fallback or errors. Starting Job 1.

## Job 1 · passed

Red timing test, then npm run check passed on both hardware backends. Inspected the temporary bridge blockout in checks/out/1797996588399. Invalid initial data offered Retry, resizing preserved aspect. The first GPU test serialized CPU and GPU with a full fence every frame and missed 120/60 at 71.7/54.7. Pipelining up to three submissions and waiting for each completion gave 2346/131.6 at 1080p on the simple blockout. These are uncapped throughput numbers, distinct from monitor presentation. Heap sample 33 MB, local development transfer 21.2 MB. Broader memory and drive tests remain. Next, real geometry.

## Job 2 · passed

npm run map generated 272 playable 250 m tiles in three GLB levels and collision data, 128.27 MB total public content. 131,968 intersecting OSM outlines across the larger source area, 144,850 height evaluations with parts, 28,217 local pieces in and around the strip. 2,153 simplified skyline buildings. OSM timestamp and EA sources as in A3. Routes use the largest connected street component (20,378 points, 21,549 edges). Found 30 mapped subway station nodes and 140 entrances, 149 bike points, 24 pier records including duplicates. Full source count preserved. Westminster's scanned crown is 10.59 m OD, water 1.2 m OD chosen for an intermediate tide. Westminster deck rendered separately from tiles. Early pipeline stopped at pending tile writer, completed it. npm run check passed on retry following a CDP connection timeout. General tunnels and bridge ramps still need visual QA. Next, tile streaming.

## Job 3 · passed

Red streaming tests then npm run check passed after fixing a camera.position type error. Two 7 km simulated crossings at 30 m/s with retries, bounded collision residency and a 9 km precision check. Inspected checks/out/1797997005767 WebGPU and WebGL2 pictures. Simplified terraces line up on both, plain bridge pending art. Heap 49 MB in opening browser scene. Crossing memory is currently the Node test process RSS, full browser soak outstanding. A GPU completion throughput test is not display fps. Next, fixed-step driving.

### Job 4 · performance investigation

The car passed unit tests. First two Chrome runs missed the strict >60 low (59.32 and 59.91). Moving presentation to a separate copy while benchmarking full-resolution rendering exposed a WebGPU read/write conflict. Fix the target lifetime and abort on recurring console errors. Keep all thresholds. The continuation brief permits a different approach after three failures.

## Job 4 · passed

npm run check passed (7 Vitest, 3 Python, WebGL2 and WebGPU) after explicitly unbinding both output targets, correcting JSON camera syntax and retrying CDP. checks/out/1797997262476. 35.86 MB transfer and 62 MB heap sample. The 45 s scripted crossing uses a 5 s warmup and measures completed 1080p GPU frames in a pipelined queue, with a separate presentation copy at monitor refresh. The reported 2258/758 throughput is unusually high, not a display rate. Physical driving uses a deterministic 60 Hz kinematic model with a 5-step cap and surveyed height/collision queries. Chose this over rigid-body tumbling to keep the car upright. Inspect bridge ramps and recovery during wider testing. Next, Westminster five-round comparisons.

## Westminster · lighting and architecture (Tasks 8–9)

Compared checks/out/west-00 (six baseline views) with bridge photos 05, 06, 07, 13, 14, Big Ben 03, 05, 08 and wet streets 01, 03, 05. Round 1 replaced the blank sky with a Blender-baked, graded Poly Haven sky and 234 lighting samples. west-01 was pale, west-01b had a variable collision causing streaks, fixed in west-01c. Round 2 replaced the striped blocks with three compressed Blender levels, four running game-time clock faces, pinnacles and window tracery. See west-02/bridge-low.png, parliament.png and aerial.png. Source geometry ties to the OSM tower centre and palace frontage. npm run check passed with 47.05 MB transfer. Room to improve lighting variation and distant terrain. No outside references fetched. Original comparison set marked approved for comparison only. Next, bridge and surface details.

## Westminster · bridge and wet surfaces (Tasks 10–11)

Round 3 compared west-02 to bridge 02, 05 and 13. Added seven ribbed arches, stone piers, green pierced iron, bollards, cycle lanes and triple octagonal lanterns. west-03 showed the granite pier heads crossing the carriageway so moved those below deck. Round 4 compared the smooth river and dry road to the visual notes and wet streets 01/03/05. Blender resized licensed material maps. Added independent TSL reflections, ripples, angular wetness and pavement. Inspected west-04/bridge-west.png, bridge-low.png, lamp.png and river.png. npm run check passed, 52.46 MB transferred. At glancing angles road reflections still need breakup and the banks need work. Next, surroundings and traffic.

## Westminster · surroundings and traffic (Task 12)

Round 5 compared west-04 with the Parliament, bus and dusk pictures. Rebuilt County Hall and Portcullis House, added river walls, sparse lamps, a double-decker, separated the continuous window bands, extended the river and filled out the skyline. Reviewed all six west-05 views. Aerial still shows the skyline transition. Parking clearance test passed, as did npm run check. 57.76 MB development transfer. Replace clumped tree forms and improve contact shadows in next pass. Wheel will use one consistent rotating model shared with the landmark pass.

## Westminster · driving and settings (Task 13)

Round 6 compared west-05 to wet streets 04/06 and the bus and clock at dusk. Replaced round canopies with Blender-rendered local Poly Haven foliage. Added the original hatch, spinning and steering wheels, tyre spray, red light streaks, speed-sensitive view, adjustable blur, pause, quality, credits and synthesized audio gated on Play. Round 7 fixed a cropped vehicle and overlapping controls in west-06. Tested actual Play and steering input, four quality levels and persistence. npm run check passed at 58,362,441 bytes WebGPU. The benchmark presentation copy is lighter than the real view. Speed represents uncapped render throughput. Mac/older laptop tests remain unverified. London Race remains a placeholder title. Shadows are contact approximations and the light probe field is sparse. The last word on launch quality is Mustafa's.

### Westminster review picks (1920 × 1080, local and Git-ignored)

- checks/out/1797998213972/webgpu.png — title
- checks/out/1797998213972/driving.png — chase camera after Play
- checks/out/west-07/title.png — unobstructed sunset and hatch
- checks/out/west-07/bridge-west.png and bridge-low.png — wet road, bus and clock
- checks/out/west-07/river.png and parliament.png — arch ribs, frontage and reflections
- checks/out/west-07/lamp.png and aerial.png — close detail and geography
- checks/out/west-00/ — original six baselines. Comparison rounds west-01 through west-07.
  
The introductory lighting and landmark standard is set. Continue with the M map.

## Job 5 · map

npm run check passed, inspected checks/out/1797998380493/map.png. Added a key for the marker colours and clipped exterior parks after inspection. All 17 places passed projection, route and open dry arrival tests. Map has 30 station nodes. Launch bounds exclude Canary Wharf, so four in-area initial discoveries plus proximity discoveries. Road routing loads on opening M. Deferred far detail until play and unused Westminster levels until needed, reducing pre-play transfer to 51.86 MB. Only the two requested lines will be playable. Next, E transport.

## Job 6 · transport

npm run check passed, 52 MB, plus node checks/play.mjs through E in Chrome. Screenshots in checks/out/play/. Bike crosses Millennium Bridge, car stopped, boat tested on ten spans. First boat capture was occluded by a pier. Moved moorings to a clear patch and aligned the camera upriver, then recaptured and inspected it. Four unbranded club models use different dimensions, acceleration, turn response and braking. Instant transfers at 17 landmark bays, 149 bike points and deduplicated pier areas. Pier transfers cover up to 78 m to connect roads and jetties without walking. Parked vehicles are illustrative at each bay. Next, the two lines.

## Tube

Jubilee and Piccadilly directions and stop ordering pass. E at mapped entrances selects direction. Departures are on a 30 s cycle with 8–25 s legs. E requests a stop or exits during dwell, and the end stop exits automatically. Return on a hire bike. Custom patterned fabric, split doors, rails, lit ceiling and next-stop board in the carriage. Compared local Tube references 01–09 with checks/out/play/station.png, train.png and waterloo.png. Chrome drove the Westminster → Waterloo transfer via the actual controls. Added clear-street exit orientation after seeing a wall at Waterloo. npm run check passed. Next, separate model files for the 13 landmark areas.

## Job 7 · thirteen launch areas

Integrated the three independent Blender batches with the revolving Eye and two parks. Rebuilt the tiles with masks for ordinary buildings and surface markings. Repositioned all 10,066 mapped trees on sampled ground, added park entrances, seating, lake reflections and a western tree belt. Added cached near shadows and asphalt grit to the wider city. The Shard export winding was fixed. The Big Ben check initially measured Victoria Tower, then local compressed coordinates. It now measures the actual world-space finial with the original tolerance. Heights and positions passed. Inspected all 13 in Chrome. Improved the obstructed Piccadilly and St Paul's views, Abbey framing and empty lakes. Full PNGs under checks/out/landmarks3/ and checks/out/parks/, including menu.png, bridge-west.png, parliament.png and river.png in landmarks3. Tracked JPGs in checks/landmarks/. The buildings are stylised, background blocks and distant textures remain much plainer. The park gates are illustrative.
 
npm run check passed with 54.80 MB transfer, 436.61 MB public, 553/137 offscreen average/slowest percent and zero Chrome errors. Next fix road crossings identified in the race route survey and build the five races.

## Job 8 · five races

Red Vitest suite first. Resolved blocked passages under eight building pieces, including Admiralty Arch. The first two Tower pier approaches hit a wall. Used the measured gap and passed. Driven on mapped roads with the actual 60 Hz car/bike control loop and collision, plus a Tower Pier → Westminster Pier boat run with two transfers. Fastest seconds in order 29.45, 45.65, 304.43, 147.40, 146.45. The last one was the boat. Medal thresholds +5%, +20%, +50%. Free route, F near start or M → Race list → choose → Start race. Timed to the street entrances, with 28 m finish radius. Map travel disabled during races. R restarts. Personal times and ghosts stay local.
 
npm run check passed 14 Vitest, 3 Python and Chrome, 54.95 MB transfer, 437.76 MB public, 636/149 uncapped, with zero browser errors. node checks/events.mjs verified the entire Big Ben race with recorded inputs, gold at 29.47 s, Again, replay, pause, map lock, river recovery and out-of-bounds protection. Fixed a capture that had raced the restart. Inspected checks/out/races/. The replay shows unwanted blue shadow planes. Fix in Job 10 along with soak and release report.

## Job 10 · drive, diagnostics and repairs

Ran the real-time Chrome drive on this PC, recorded in checks/out/soak/summary.json. Browser time 3,619.29 seconds, 216,000 ticks at 60 Hz, 60 random starts, 14.21 km, max 30 m/s. No console errors or unrecovered falls. 16 river recoveries and 15 scripted resets after 12 seconds of failed manoeuvres. Browser memory rose from 190 MB to 1.87 GB. The hour ran on the initial finish build. Do not describe it as a clean hour after the fixes.

- A 4.93 m drop at tick 462 of leg four reproduced in the offline driver. Buried footpaths could win surface selection. Added an elevation condition, a regression at St Paul's and a shared random input sequence for browser and standalone replay.
- The tile mesh itself retained listeners on shared materials after its geometry was disposed. Added a failing test and disposed both. Shared the dock geometry and disposed parked clones. Ran 216,000 steps again in accelerated Chrome. The route diverges as collisions influence steering and random choices. 60 regions, 14.58 km, 5 river recoveries, 20 driver resets, peak UA memory 258 MB, tracked GPU allocations 343 MB. Mean buffer use in legs 13–24 and the last twelve was 237 and 183 MB. See checks/out/simulation/summary.json and checks/out/replay.json.
- Removed square effects on ghost vehicles, checked the ghost in Chrome and finished the live Big Ben race again at 29.47 s. Camera occlusion, materials, windows and mapped lights refined. Added distance for remote labels. Several car bays had a parked vehicle overlapping the player or a pedestrian span. Moved props and corrected visibility.
- Checked all 17 arrivals and all five start cameras. Fixed a view underneath Westminster and multiple bad arrivals. The first approach check failed with a 3.59 m step. The first fix exposed a smaller 0.48 m discontinuity on the eastern road. Tied four approach surfaces into the street mesh and added the missing Millennium landings. Height and collision checks pass. Closest street corners and tunnels remain imperfect.
- Rechecked E switching, the boat, Tube carriage and disembarkation in Chrome. Saved the 1920 × 1080 morning gallery. All comparison photos stayed outside game assets.

### Morning review · final Westminster picks

- [Title](checks/out/morning/menu.png) · [Evening drive](checks/out/races/race.png)
- [Big Ben and Westminster Bridge](checks/out/morning/bridge-west.png) · [Wet road](checks/out/morning/bridge-low.png)
- [River view](checks/out/morning/river.png) · [Parliament](checks/out/morning/parliament.png) · [Lanterns](checks/out/morning/lamp.png)
- [Before](checks/out/west-00/bridge-west.png) · [After](checks/out/morning/bridge-west.png)
- Other checks in checks/out/arrivals/, checks/out/races/ and checks/out/play/. Full-size tracked JPGs in checks/landmarks/.

### Release build and performance

npm run check passed 19 Vitest and 3 pytest cases, WebGL 2 Retry, WebGPU, both screenshots, sizes and the existing GPU thresholds. Development report checks/out/1798004166951/report.json, 495.93 fps throughput and 128.30 fps slowest percent. Production build succeeded. Vite warns about the single 1.05 MB minified JS chunk. The whole dist folder is 438,891,661 bytes.

The built preview on 127.0.0.1 passed checks/release.mjs, 28,281,671 bytes to ready. Inspected normal-title.png and normal-drive.png at 1080p and ultra-title.png and ultra-drive.png at 1440p in checks/out/release/. Throughput measured 558.16/136.55 and 474.84/125.18. Separate visible frame callback samples were 59.38/24.92 and 59.77/31.35. Keep this distinction prominent. 120 fps visible on this display is unverified and the observed frame rates missed the stated targets. Kept the original budgets, Chrome settings and security settings unchanged.

The host blocked a detached preview launch. Used an attached local Vite session serving dist over 127.0.0.1:4173 and verified its index against the production bundle. No external traffic, push, Git settings changes or installs. The Chrome process on 9222 remains open.

## Job 10 · local candidate ready for review

Final accelerated run after the approach fixes passed, checks/out/final-drive/summary.json. 216,000 control steps, 60 starts, 14.58 km, 20 scripted resets and 5 river recoveries. Sampled page memory peaked at 256 MB and tracked GPU allocations at 344 MB. No Chrome errors. Inspected the six capture points. All local report and progress links were present. [Launch report](REPORT.md) includes controls, measured performance, limitations and every landmark. Review the presentation hitches, occasional stuck vehicles and the difference between Westminster and the surrounding streets before any public release. The full real-time hour preceded the repairs. No publication or push.

## Ten-hour build · 23 December

PC start 2026-12-23T08:25:54.6733763+00:00. Stage 0 begins here. Freeze features at 2026-12-23T17:55:54.6733763+00:00. Earliest finish 2026-12-23T18:25:54.6733763+00:00.

Full access only within the limits of [the brief](docs/prompts/2026-12-23-ten-hour-build.md). No external access except the permitted CC0 sources. Same project, same branch. Earlier launcher and design instructions read.


### Stage 0 · baseline

Started from 52646d1 on run/day-1 with no outstanding local edits. Isolating acquisition in a single art worker to maintain one 6 GB ceiling. Preserve all 30 original camera positions and the date seed 20261223. Only use local scripts and game tabs for all testing.

08:30 UTC. Captured the complete [before set](checks/review/before) via CDP in Chrome at Normal 1920×1080, with no page errors or failed requests. Fixed player eye height 1.64 m, a 6 × 2 seeded sample for the 12 streets, two actual entrances and two interiors. Piccadilly’s entrance is partly occluded and will stay in the same test. TypeScript passed and 20 Vitest checks passed including the view definition digest and all JPEG dimensions.

08:37 UTC. Original Normal 1920×1080 on nvidia blackwell WebGPU. The longest event finished in 304.52 s (18,266 control steps), 59.92 fps average, slowest 1% 39.94 by callback time. 29 frames exceeded 25 ms, three browser long tasks of 146, 64 and 85 ms. Only one of those 29 frames still had outstanding tile requests at the callback. Profile tile installation, repeated lamp work and scene changes before attributing all hitches to network activity. Raw data in checks/out/original/profile.json. The first dev transfer measured 55,508,097 bytes.

08:39 UTC. Stage 0 complete. Twenty sets of CC0 colour, normal and roughness maps and ten fully rigged characters prepared for local use. Approx. 563 MB original assets retained plus under 40 MB for acquisition tests and licence checks, well inside 6 GB. Local optimisation of downloaded street props and trees continuing. [Sources](CREDITS.md). No further downloads. Both new asset tests passed. Pedal clip faces +Z with saddle at (0, .82, -.17), grips (±.255, 1.105, .465), left pedal (+.12, .31+.17 cos θ, .17 sin θ). Seated offset (0, .45, -.38).

### Stage 1 · rendering

Start 08:39 UTC. Chrome CPU samples on our local page traced 140 ms of the 165 ms peak to switching.update → safeSpotNear → surface. The next two slowest callbacks repeated that lookup. The renderer spends about half its active time in mirrored rendering. Fix the search and move tile preparation off the main thread, then measure the same stretch. Diagnostic commands are node checks/visible.mjs trace-original 3 90 --cpu and node checks/tasks.mjs trace-original.

08:44 UTC. Safe locations now project onto eligible roads before trying a fallback search. Queried road grids retain crossing order. Worker unpacks collision and mesh data, uses the GLB bounds instead of a main-thread position scan and transfers buffers. Deduplicated tile requests and queued near uploads. Page still initiates fetches so the 60 MB limit counts tile bytes. All 23 Vitest, 5 Python and browser checks passed, including Retry and WebGL 2 on the RTX 5060 Ti. Opening 55.54 MB, throughput 412/109.7. CPU profile over the same 90 s showed no long tasks (previous peak 165 ms, now 40). 1% callback result with profiler running 37.91 fps. Slowest samples now in rendering repeated passes.

08:48 UTC. Inspected full-sized Big Ben and street-03 views in checks/out/tone. Corrected dark cool shadows. Replaced the canvas filter and its blur control with a scene-linear split tone, GTAO and bloom before ACES, 4× MSAA. The first offscreen test was invalid because Three cached the post pass for multiple draws. Fixed this by stepping the renderer per draw (frameAutoUpdate off only during offline measurement). Both browser backends passed and the corrected result was 162.62/78.64 fps, opening 55.76 MB. No change to a test or threshold.

08:48 UTC. Art preparation complete. Thirteen local props with two distances for each tree. Independent embedded asset checks and deterministic repeat bake passed. Total new art 22,790,431 bytes. Chrome review to follow on placement. Lamp centre 3.32 m, wall lamp +Z, seat faces +Z. No more downloads planned.

08:53 UTC. Stream normal, colour and roughness in 18 layers after Play. Rain depth varies in world space. All near asphalt, including ramps, participates in the local road reflection. A rolling field gives lamps and shop points a warm or cool pool. Shop data will be hooked up during extraction. Inspected the original, checks/out/scanned, film and stain at full size. The first pass doubled the sky and the second was too smooth. Current [bridge](checks/out/stain/big-ben.jpg) and [street](checks/out/stain/street-03.jpg) show patchy reflections. A single plane approximates slopes. Chrome passed WebGL 2 and WebGPU, 54.75 MB opening, 153.98/86.66 throughput. Two more tests cover material indices, UVs and repeatable water.

09:06 UTC. The full 304.45 s visible race with the rain shader measured 59.96/45.06, 13 frames over 25 ms, no long tasks (checks/out/rain). To create more headroom, batched the same triangles by physical finish, kept skyline out of shallow mirrors and limited local water passes to actual shores. At Big Ben, main/mirror submissions fell from 267/552 to 167/242 in the draw diagnostic. Added directional haze, stone, iron, oxidation and tide staining. Both bridge decks and nearby pavements now reflect through their own roughness. Reviewed full-size Chrome examples in checks/out/pavement, including [Big Ben](checks/out/pavement/big-ben.jpg), [Tower Bridge](checks/out/pavement/tower.jpg) and [Piccadilly](checks/out/pavement/piccadilly.jpg). Stage 2 still needs to remove featureless small extrusions, repair the gaps between road pieces and add close detail. All checks passed (25 Vitest, 5 Python, both browser backends, 54.66 MB, 239.10/92.81 throughput).

09:07 UTC. Confirmed both post-Play renderers in the local Chrome, including [WebGL 2](checks/out/rain-fallback/webgl2-drive.jpg) on RTX 5060 Ti and [WebGPU](checks/out/rain-fallback/webgpu-drive.jpg). Zero new material requests before Play on either, then 54 on each, including material workers. Both drove over 15 m/s and reloaded around Piccadilly without page errors. Stage 1 ready to advance. Recheck frame times with actual high-detail streets.

### Stage 2 · streets and buildings

Start 09:07:45 UTC. Choose Jermyn Street and its Regent Street junction against supplied references. First build that stretch in isolation, then use the same systems on other tiles.

09:12 UTC. Re-extracted the local PBF with cache versioning. 49,046 points including 3,344 crossings and 1,177 signal points in the launch area, 2,240 shop or hospitality polygons and 98 Tube route relations in source coverage. Both new extraction and width tests pass. Mapped one-way primary and tertiary road widths by lane count. Nothing regenerated in public yet. Reference 05 shows a narrow commercial street, pale stone, inset dark timber shopfronts, tall gridded windows, a raised crossing and double yellow lines. Use the actual tagged axis, approximately x −1319 to −915.

09:25 UTC. First Jermyn pilot. Seven views in checks/out/pilot-start and checks/out/pilot-first. Local generation command .venv\Scripts\python.exe pipeline/build_tiles.py --pilot writes twelve tiles only. Concrete and stone, glass, brick and stucco families use material, location, period, street, use, mapped floors and surface height profiles. Ground now uses a trimmed sample and joined streets share a triangle boundary with the kerb and paint. Near and mid use the same wall profiles. Worker prepares separate glazing and distance-limited physical trim, including entrances, balconies and ironwork. No art download on the title. 15 Python and 11 focused Vitest passed. Measured 158 main submissions, 67 reflection submissions, 557 MB GPU allocation at Jermyn. Correct count for -4_-4 is 58 commercial fronts including inferred retail from street or neighbouring premises. Inspected [east](checks/out/pilot-first/east.jpg) and [window](checks/out/pilot-first/window.jpg) full size. The same bright orange shop interior repeats in every bay, upper glazing is too dark and blue, and the silhouette is much too uniform compared to street photo 05. Street furniture still to place. Final bridge grade and raised table updates await the next bake. Some short pedestrian landings have steep grades.

09:31 UTC. Second pilot review. Replaced flat repeated pane drawings with sixteen locally modelled Cycles interiors in a single post-Play atlas (3.77 MB). Adjustable parallax, slatted blinds, animated-by-view reflections of an approximate opposite street. Reduced the cyan pavement glow. Checked [close display](checks/out/pilot-glass/window.jpg), [Regent St](checks/out/pilot-glass/regent.jpg) and [fallback arrival](checks/out/pilot-glass-gpu/webgl2-arrival.jpg) at 1920×1080. Both graphics backends on the RTX passed drive and arrival with 57.65 MB opening and 55 post-Play art requests. The view from Piccadilly reveals two overlapping window grids and tiny structures, and the street needs cornice height changes and fittings.

09:34 UTC. Third pilot review [junction](checks/out/pilot-arch/junction.jpg), [Regent](checks/out/pilot-arch/regent.jpg). The street edge on a 64 m block measured 22 m above the pavement against a 28 m upper roof. Surveyed these height changes across the pilot, stepping the upper structure back below a dressed slate roof where supported. Cut duplicate shells and excluded memorial fountains. Added individual arch stones, round-headed windows, orders of pilasters, balconies and cornice detailing. Initial arch slot 36 broke the kit-ID invariant. Moved arch attributes to 40, reran and passed the two façade tests unchanged. Four architecture generator tests passed. Shots still need street furniture, surface ageing, vegetation and moving life.

09:44 UTC. Fourth and fifth pilot comparisons, checks/out/pilot-street, pilot-shadow, pilot-detail-one/two/rails and pilot-roots. Reviewed original-size [shelter](checks/out/pilot-detail-one/shelter.jpg), [dock](checks/out/pilot-detail-two/dock.jpg), [tree](checks/out/pilot-roots/crossing.jpg), [cycle parking](checks/out/pilot-detail-rails/cycle.jpg), [taxi](checks/out/pilot-detail-rails/taxi.jpg), [street](checks/out/pilot-detail-two/photo05.jpg). Correlated lamp and object heights to the nearest rendered triangle, separated spaces in plan and removed a duplicate bike marker on the road. Replaced crossed tree cards with three grades of volume and fixed bark stretch, dark tree pits and weak foot contact. Seven Vitest and two Python targeted checks passed. The supplemental hatch camera starts within a building, retained it for diagnosis. Shapes of cars and bikes await stage 4. Next address the shop corner facing the junction at photo 05 and street names, then measure the whole corridor.

09:51 UTC. Sixth comparison [Babmaes St](checks/out/pilot-detail-sign/photo05.jpg) with london-streets photo 05. Added angled shop entrances on long paired commercial street fronts and actual street-name plaques from mapped roads. Sources have rectangular corners here so the cuts are inferred. Close comparison retained [the seven common views](checks/corridor.json). Visible Chrome script node checks/corridor.mjs pilot-worker bike 9 drove 449 samples with 0 falls and 0.53 m maximum path error. 59.97 fps average. 1% low 40.87 before, 50.08 after moving floor contact and the lighting field to a worker. Four callbacks exceeded 22.22 ms vs 35 before. [Start](checks/out/pilot-worker/start.jpg) on the RTX at Normal 1920×1080. Three focused tests passed. Began rolling out the same systems over the full launch area at 09:51 UTC.

09:57 UTC. Baked 272 tiles with 86,462 detailed frontages, 9,800 trees, 5,998 lamps, 613 parked cars and 109 docks (149 records). Typecheck, 33 Vitest, 19 Python and Chrome checks passed. First CDP handshake timed out after 6s, retry succeeded. Opening 48,772,199 bytes WebGPU and 48,772,506 WebGL2. 208.11/93.48 offscreen, 359,783,189 bytes GPU, 370,702,504 public bytes. Reviewed 22 outdoor views and [opening](checks/out/1798019664475/webgpu.png). [Street 05](checks/out/streets/street-05.jpg) has a bare party wall and a door opening directly into the road. [Street 10](checks/out/streets/street-10.jpg) looks out on a central reservation of paving and distant featureless blocks. Work on edges, missing racks and repeated blinds next.

10:03 UTC. 304.45 s drive Hyde Park Corner to Tower Bridge at visible Normal 1080p [profile](checks/out/avenues/profile.json). Completed with no page errors or hidden frames. 59.97 average, 46.61 fps slowest percent by actual callback, 59.51 by animation timestamp. Two callbacks over 25 ms, neither while streaming. Peak 751 MB GPU. The full route met the visible target before adding more gameplay.

10:04 UTC. Started a scenery margin of 165 m around the same playable limits. Confirmed the bare wall on Lawrence Lane is a 9 m² sliver of building nearly 10 m wide. Retain exposed window runs and reserve a pedestrian margin before placing doors or railings. For narrow streets with an estimated width, fit it between actual façades, retaining specified widths and lanes. The first small dock test exposed a 2 cm clearance shortfall and an overwritten terrain vector. Moved the narrow base 13 cm towards the road within its clear space, renamed the variable and the three new checks passed. Current layout has 138 full and 8 compact hire sites. Three have no suitable footprint within 12 metres of the source.

10:08 UTC. 323 scenery tiles, same 20,378 graph nodes. 96 full, 50 stepped or compact hire sites. Added a test checking each map marker against physical hire locations and bike stock. TypeScript, 35 Vitest, 22 Python passed. Inspected [Lawrence Lane](checks/out/tail/street-05.jpg), [Hercules Road](checks/out/tail/street-10.jpg), [terraced locks](checks/out/pilot-detail-tail/gradient.jpg). The road-end gap and missing windows have gone. Distant blocks still read as dark silhouettes at the south edge. The nearby park railings are in alternating sections. Fix their joins. New clearance rules left 460 parked cars, 101 shrubs, 7 scaffolds. Two of the remaining three dock points lie in inferred carriageway, the other sits near a wall 32 m from a motor road.

10:10 UTC. Built sixteen more original rooms at 640 × 640 in Blender, 1.28 MB after Play. Window rays intersect the room bounds, blinds and curtains vary with the address. Fixed speckled atlas selection from interpolation by picking suites at vertices. [Full-size close-up](checks/out/lived/street-05.jpg), [WebGL2 drive](checks/out/lived-check/webgl2-arrival.jpg). Both RTX backends passed drive, travel and network checks at 49,349,965 opening bytes, 64 new material requests after Play. Piccadilly still shows a small bare mass at the junction, repeated façades and a simplified sculpture.

10:20 UTC. All 149 hire markers now have a physical rack and usable stock. Placement searches for space in pedestrian squares and across narrow roads within 12 m. 808 parked cars, 13,678 railing sections, 11,888 trees and 7,708 lamps including scenery beyond the playable bounds. Retained the same speed limits and launch area. 8,516 simplified skyline footprints stream after Play. TypeScript, 36 Vitest, 24 Python, WebGL2, WebGPU passed. CDP retry after initial six second timeout. 49.49 MB opening, 195.54 / 95.00 offscreen, 486 MB public. Inspected [south edge](checks/out/rim/street-10.jpg), [railing](checks/out/pilot-detail-joints/gradient.jpg), [kiosk](checks/out/pilot-detail-joints/kiosk.jpg). Last sign row crossed the next atlas region at first, fixed its spacing and rechecked in Chrome. Ticket and newspaper kiosks use a generic retail interior. The bike still looks crude, stage 4. The long hotel block by the docks still needs a different treatment from the smaller terraces.

10:21 UTC. Started the full real-time one-hour random drive with 60 deterministic starts via node checks/soak.mjs --label=city-hour. Keeping the old summary and thresholds. Per-leg visible frame timing now excludes loading the next start, includes streaming during each drive, reports hidden tabs explicitly, and records the camera at the end of each drive for the streets review. Chrome reserved for the soak.

10:29 UTC. In the first seven drives, 59.98–60.00 Hz and 50.79–53.80 slowest percentile, sampled browser memory 521–543 MB. Two automated reverse-cycle resets, no falls. Camera clipped through a cornice at (-868,197), [leg 5](checks/out/city-hour/street-04.jpg). The stops facing walls reveal vehicles entering window sills. Fix collision length and camera sweep in stage 4 while preserving timed race inputs. Prototyped physical porticoes, brass door fittings, awnings, downpipes and repeated terrace doors separately so the active soak keeps its original scene. Three focused frontage tests passed. Not yet integrated or visually approved.

10:39 UTC. Memory has returned from 598 MB to about 520 MB at the quarter mark. No hidden drives, errors or river recoveries in the first 16. The Hyde Park leg [12](checks/out/city-hour/street-12.jpg) shows uniformly flat dark grass up to the water. Prepared a vegetation pass with 3D blade clusters, and an index over the actual surface triangles for slope, clearance, foot and wheel contact. The two integration edits are staged for after the drive along with the entrance details. Actual Lawrence Lane pavement, stacked-level and lawn-edge tests passed. Need to check performance of the grass in a moving view.

10:53 UTC. 30/60 routes with 0 page errors, browser samples ranging 520–627 MB. River recovery fired three times on drive 19. The driver reset 9 times while stuck. Legs 22/23 show clipping through railings, 27 an occluded view. Offline node checks/replay.mjs reproduced six vertical jumps on one street near x 1265.45, z -1557.10. Road used a level 11.52 m centreline while the ground 5 cm away was 9.49 m. Added a red regression test (0.555 m step on the first tested seam, 0.18 m limit) and prepared a grade-aware correction. Keep the live build unchanged through the hour to measure memory consistently.

11:07 UTC. 45/60 drives. No increase in falls since route 19, 18 automatic resets. Memory sampled back down to 534 MB. Visible callbacks on routes 31–45 between 59.98 and 60.00 Hz with 50.72–54.50 slowest percentile. Noted a close obstruction by a parked car (street-30), abrupt shoulder view (street-42), and an unusually large undressed plaza (street-37). Camera should account for physical vehicles and lamp posts as well as walls. Keep this for the vehicle pass.

11:22 UTC. [Real-time Normal 1080p soak](checks/out/city-hour/summary.json) passed at d6585b2. 3,641.91 s in Chrome, 216,000 simulation ticks, all 60 drives visible. 14.71 km, maximum 30 m/s. 59.98–60.00 mean, 47.61–54.50 lowest percentile per drive. Zero browser errors. Sampled 520–627 MB page memory, GPU 783–849 MB, 28–51 resident collision tiles. 445 automatic reversals, 22 scripted resets and 5 recoveries from water, including deliberate full throttle into the Thames. Viewed all 60 endpoints. Next integrate the surface, park and frontage corrections.
