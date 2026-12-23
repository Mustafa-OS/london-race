# Setup and Westminster Bridge Test: Implementation Plan

> **Updated 23 December 2026: do not start here.** The game is now an open world built on Mustafa's PC. Start with `2026-12-23-first-24-hours.md`. Tasks 1 to 5 are now covered there. Tasks 6 and 7 are dropped. **Tasks 8 to 14 are the guide for the Westminster quality stage that follows**; where they mention the Mac as build machine, use the PC.

> **For the builder:** this plan is carried out by **Codex on Mustafa's Mac** (MacBook Pro, M6, 24 GB), one task at a time and in order. YC's rule requires the game to be made with Astra, Codex or ChatGPT, so Claude must not write its code. Steps use checkboxes for tracking.

**Goal:** A web page where you drive a car across a beautiful, accurate Westminster Bridge at golden hour, plus an overnight system that can be trusted to improve it.

**Architecture:** Python turns open map data into one plain data file. Blender scripts turn that into 3D files. A Three.js page loads and plays them. A separate runner feeds Codex small jobs overnight, checks the results itself and keeps only what passes.

**Tech stack:** three 0.188, Rapier (`@dimforge/rapier3d-compat`) 0.21, TypeScript 7.1, Vite 8.4, Vitest 5.1, Playwright 1.66, glTF-Transform 4.5, Blender 5.3, Python with pyproj, rasterio, shapely and pytest. Pin exact versions at install. Versions checked 23 December 2026.

**Spec:** `docs/superpowers/specs/2026-12-23-london-race-game-design.md`. This plan covers its stages 0, 1 and 2 only. Later stages get their own plans after the decision in Task 14.

## Global constraints

- Codex builds landmarks, buildings and vehicles. Free licensed assets only for generic things. £0 extra spending.
- Never copy, trace or extract from Google 3D Tiles or Street View.
- No TfL roundel, Lime branding, real car makes or sponsor logos.
- Golden hour just after rain, one fixed sun. Realistic, not cartoon.
- Car top speed 30 m/s. Crashes are bouncy and nobody is hurt.
- Download before play: 60 MB at most. Browser memory: 3 GB at most.
- Speed: Mac, normal, 1080p: 60 fps average, 1% lows above 45. PC, ultra, 1440p: 60 fps average, checked at the end on Mustafa's PC. Five-year-old laptop with built-in graphics, low, 900p: 30 fps average.
- Every third-party asset and data source gets a line in `CREDITS.md` with its link and licence.
- Every prompt is saved in `docs/prompts/`, with its author.
- Units are metres. x = east, y = up, z = south. The origin is British National Grid E 530500, N 179650, near the middle of the bridge. Heights are above Ordnance Datum.

## Review focus

Likely real-world failures, each with a test in the task named:

1. The browser has no WebGPU: the game falls back to WebGL 2 and still plays (Task 1).
2. An asset fails to download: a clear message and a Retry button, not a black screen (Task 1).
3. The player switches tab while holding accelerate: no stuck key and no huge jump on return (Task 4).
4. The car goes into the river: back on the nearest bank within 2 seconds (Task 4).
5. The window is resized or moved to a high-density screen: the picture stays sharp and in proportion (Task 1).

## Files

| Path | Responsibility |
|---|---|
| `AGENTS.md` | Standing rules for Codex: the constraints above and how to run checks |
| `pipeline/` | Map data download, coordinates, heights, `area.json` |
| `blender/` | One script per model, plus shared materials and export |
| `src/render/`, `src/world/`, `src/drive/`, `src/ui/` | Drawing, loading, car and camera, menus |
| `src/debug.ts` | The `window.__game` hook used by tests |
| `checks/` | Budgets, fixed cameras, screenshots and speed measurement |
| `night/` | Overnight queue, runner and report |
| `references/` | Licensed photos, sources and the approved list |

---

## Part A: Before Codex starts (Mustafa, by hand)

Already on the Mac: Codex (signed in), Node, Git, Python and Chrome.

- [ ] Install Blender 5.3: `brew install --cask blender`.
- [ ] Try Task 1 on the current ChatGPT plan. Buy ChatGPT Pro 100 (£89 a month) if limits get in the way, and in any case before Task 7.
- [ ] Before Task 7, create a **separate standard macOS account** named `builder`, without admin rights or personal files. Overnight work runs here, so a mistake can't reach your own documents. Install and sign in to Codex there. Daytime tasks run in your normal account.
- [ ] For nights: plugged in, lid open, logged in to `builder`, automatic macOS updates off.
- [ ] Optional: a private GitHub repository named `london-race` as a backup. It becomes necessary if the PC joins in later.
- [ ] If possible, photograph the bridge: both ends, the lamps, the parapet, the road surface, Big Ben from the bridge, and the river. Overcast light is best for surfaces, sunset for mood.

---

## Part B: Foundations

### Task 1: A page that draws

**Files:** create `package.json`, `AGENTS.md`, `CREDITS.md`, `docs/prompts/README.md`, `index.html`, `src/main.ts`, `src/render/renderer.ts`, `src/ui/loadError.ts`, `src/debug.ts`. Test: `tests/e2e/start.spec.ts`.

**Produces:**
- `createRenderer(canvas: HTMLCanvasElement, opts: { forceWebGL: boolean }): Promise<WebGPURenderer>`, imported from `three/webgpu`. The page option `?webgl=1` sets `forceWebGL`.
- `showLoadError(retry: () => void): void`
- `window.__game: { ready: boolean; backend: 'webgpu' | 'webgl2'; adapter: string }`, extended by later tasks.
- Commands: `npm run dev`, `npm test` (Vitest), `npm run e2e` (Playwright using installed Chrome).

- [ ] **Step 1: Write failing tests**

```ts
for (const [query, backend] of [['', 'webgpu'], ['?webgl=1', 'webgl2']])
  test(`starts on ${backend}`, async ({ page }) => {
    await page.goto('/' + query)
    await page.waitForFunction(() => window.__game?.ready)
    const g = await page.evaluate(() => window.__game)
    expect(g.backend).toBe(backend)
    expect(g.adapter).not.toMatch(/swiftshader|llvmpipe|basic render/i)
  })

test('failed asset offers retry', async ({ page }) => {
  await page.route('**/*.glb', r => r.abort())
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
})

test('resize keeps proportions', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => window.__game?.ready)
  await page.setViewportSize({ width: 900, height: 700 })
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('canvas')!
    return Math.abs(c.width / c.height - 900 / 700)
  })).toBeLessThan(0.01)
})
```

- [ ] **Step 2:** Run `npm run e2e`. Expected: all fail.
- [ ] **Step 3:** Build the page with one placeholder `.glb` cube. Cap device pixel ratio at 2. Error copy: "London didn't finish loading." Write `AGENTS.md` from the global constraints, adding: *do not use `ShaderMaterial`, `onBeforeCompile` or `EffectComposer`, because WebGPURenderer doesn't support them; use node materials (TSL).*
- [ ] **Step 4:** Run `npm run e2e`. Expected: all pass.
- [ ] **Step 5:** Commit: `add page with WebGPU and WebGL 2 rendering`.

### Task 2: Real London data

**Files:** create `pipeline/coords.py`, `pipeline/fetch.py`, `pipeline/requirements.txt`. Test: `pipeline/tests/test_coords.py`, `pipeline/tests/test_fetch.py`.

**Produces:**
- `to_local(lon: float, lat: float) -> tuple[float, float]` returning `(x, z)`
- `python pipeline/fetch.py` writes `data/raw/osm.json`, `data/raw/dsm.tif`, `data/raw/dtm.tif` and `data/raw/sources.json` (URL, date and licence for each). `data/raw/` is not committed.

**Fixed values:** the test area is latitude 51.4990 to 51.5025, longitude -0.1290 to -0.1165.

| Data | Source |
|---|---|
| Buildings, `building:part`, roads, water, trees, lamps | Overpass API, `https://overpass-api.de/api/interpreter` |
| Surface heights | Environment Agency WCS, coverage `9ba4d5ac-d596-445a-9056-dae3ddec0178__Lidar_Composite_Elevation_LZ_DSM_1m` |
| Ground heights | Environment Agency WCS, coverage `13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m` |

WCS addresses start `https://environment.data.gov.uk/spatialdata/`, followed by `lidar-composite-digital-surface-model-last-return-dsm-1m/wcs` or `lidar-composite-digital-terrain-model-dtm-1m/wcs`. Request `format=image/tiff` with `subset=E(min,max)` and `subset=N(min,max)`. A DSM request in this form was tested and works.

- [ ] **Step 1: Write failing tests**

```python
def test_axes_point_east_and_south():
    x0, z0 = to_local(-0.1219, 51.5009)
    x1, z1 = to_local(-0.1209, 51.5019)
    assert x1 > x0 and z1 < z0

def test_big_ben_to_wheel_distance():
    a, b = to_local(-0.1246, 51.5007), to_local(-0.1196, 51.5033)
    assert abs(math.dist(a, b) - 451) < 10

def test_overpass_busy_is_retried(fake_overpass):      # 504, 502, then 200
    assert fetch_osm(BOUNDS)["elements"]
    assert fake_overpass.calls == 3
```

- [ ] **Step 2:** Run `pytest pipeline -v`. Expected: fail on import.
- [ ] **Step 3:** Implement with pyproj (EPSG:4326 to EPSG:27700). Retry Overpass up to 5 times, doubling the wait from 5 seconds, because its public server is often full. Reuse downloaded files unless `--refresh` is given.
- [ ] **Step 4:** Run the tests, then the fetch. Expected: tests pass, and `osm.json` holds at least 900 `building:part` items (926 were counted on 23 December 2026).
- [ ] **Step 5:** Add OpenStreetMap (ODbL) and Environment Agency (Open Government Licence v3) to `CREDITS.md`. Commit: `add London map and height download`.

### Task 3: A plain, accurate model of the area

**Files:** create `pipeline/heights.py`, `pipeline/build_area.py`, `blender/common.py`, `blender/area_shell.py`, `src/world/loadWorld.ts`. Test: `pipeline/tests/test_heights.py`, `tests/e2e/world.spec.ts`.

**Produces:**
- `building_height(tags: dict, dsm_minus_dtm: np.ndarray) -> float`
- `data/area.json`: `{ buildings, roads, water, trees, lamps, ground }`, all in local metres
- `blender/common.py`: `export_glb(name: str) -> Path`, writing `public/models/<name>.glb`, compressed
- `loadWorld(scene: Scene, onProgress: (loaded: number, total: number) => void): Promise<World>`, where `World = { pieces: number; deckHeight: number; colliders: ColliderSource[]; waterLevel: number; banks: Vector3[] }`

- [ ] **Step 1: Write failing tests**

```python
FLAT = np.full((4, 4), 12.0)
def test_tagged_height_wins():  assert building_height({"height": "96.3 m"}, FLAT) == 96.3
def test_levels_used_next():    assert building_height({"building:levels": "5"}, FLAT) == 16.0
def test_scan_used_last():      assert building_height({}, FLAT) == 12.0
def test_bad_tag_ignored():     assert building_height({"height": "tall"}, FLAT) == 12.0
def test_missing_scan_cells():  assert building_height({}, np.array([np.nan, 12.0])) == 12.0
```

- [ ] **Step 2:** Run `pytest pipeline -v`. Expected: the new tests fail.
- [ ] **Step 3:** Implement. Allow 3.2 m per level; from the scan, use the 90th percentile and ignore missing cells. Where a building has `building:part` pieces, use those and drop the outline. Take the bridge deck's height from the surface scan, because the ground scan has no bridge in it.
- [ ] **Step 4:** Run `blender -b --factory-startup -P blender/area_shell.py`, then add an end-to-end test that `window.__game.world` (set to the loaded `World`) has `pieces > 900` and `deckHeight > waterLevel`. Expected: pass.
- [ ] **Step 5:** Mustafa compares a top-down screenshot with OpenStreetMap. Streets, river and bridge should line up.
- [ ] **Step 6:** Commit: `add accurate plain model of Westminster Bridge area`.

### Task 4: A car that is fun to drive

**Files:** create `src/drive/input.ts`, `src/drive/car.ts`, `src/drive/chaseCamera.ts`, `src/drive/loop.ts`. Test: `src/drive/car.test.ts`, `src/drive/input.test.ts`.

**Consumes:** `World` from Task 3.

**Produces:**
- `type DriveInput = { throttle: number; brake: number; steer: number; handbrake: boolean }`
- `createInput(target: Window): { read(): DriveInput }`, for WASD, arrow keys and gamepad
- `class Car { constructor(physics: RAPIER.World, world: World); step(input: DriveInput): void; position: Vector3; speed: number; reset(): void }`
- `advance(accumulated: number, frameSeconds: number): { steps: number; rest: number }`
- `updateChaseCamera(camera: PerspectiveCamera, car: Car, dt: number): void`

- [ ] **Step 1: Write failing tests**

```ts
// drive(car, input, seconds) steps the car at 60 steps a second
test('stays at or below top speed', () => { drive(car, FULL, 20); expect(car.speed).toBeGreaterThan(28); expect(car.speed).toBeLessThanOrEqual(30) })
test('stops from top speed in under 4 s', () => { drive(car, FULL, 20); drive(car, BRAKE, 4); expect(car.speed).toBeLessThan(0.5) })
test('same input gives same result', () => { expect(replay(INPUTS)).toEqual(replay(INPUTS)) })
test('wall hit never flips the car', () => { driveIntoWall(car, 30); expect(car.up.y).toBeGreaterThan(0.7) })
test('river returns car to a bank within 2 s', () => { dropInRiver(car); drive(car, NONE, 2); expect(car.position.y).toBeGreaterThan(world.waterLevel) })
test('long pause is not caught up', () => { expect(advance(0, 30).steps).toBeLessThanOrEqual(5) })
test('losing focus releases keys', () => { press('w'); window.dispatchEvent(new Event('blur')); expect(input.read().throttle).toBe(0) })
```

- [ ] **Step 2:** Run `npm test`. Expected: fail.
- [ ] **Step 3:** Implement with physics at a fixed 60 steps a second and drawing smoothed between steps. Use Rapier's ray-cast vehicle controller. Put tuning numbers in one exported `CAR_TUNING` object.
- [ ] **Step 4:** Run `npm test`. Expected: pass.
- [ ] **Step 5:** Mustafa drives the bridge both ways and gives notes. Adjust `CAR_TUNING` until he would happily do another lap.
- [ ] **Step 6:** Commit: `add arcade car and chase camera`.

### Task 5: Automatic picture and speed checks

**Files:** create `checks/budgets.json`, `checks/cameras.json`, `checks/shots.ts`, `checks/speed.ts`, `checks/size.ts`. Modify `src/debug.ts`. Also create `checks/memory.ts`. Test: `checks/speed.test.ts`.

**Produces:**
- `window.__game.setCamera(name: string): Promise<void>`, which resolves once the view is fully loaded
- `summarise(frameMs: number[]): { fps: number; low1: number }`
- `npm run check`, which runs unit tests, end-to-end tests, pictures, speed, browser memory and download size, writes `checks/out/<time>/report.json`, and exits non-zero on failure
- `npm run speed -- --machine mac|pc`

**Fixed cameras:** `bridge-west` (driver's view towards Big Ben), `bridge-low` (wheel height on wet road), `river` (from the water under an arch), `parliament` (from the east bank), `lamp` (close-up of a lamp and parapet), `aerial`.

- [ ] **Step 1: Write failing tests**

```ts
test('average and slowest 1%', () => {
  const r = summarise([...Array(99).fill(10), 50])
  expect(r.fps).toBeCloseTo(96.2, 1)
  expect(r.low1).toBeCloseTo(20, 1)
})
```

- [ ] **Step 2:** Run `npm test`. Expected: fail.
- [ ] **Step 3:** Implement. Speed is measured over a scripted 45-second drive across the bridge and back, after a 5-second warm-up, with Chrome visible and its frame limit off. Copy the global limits into `budgets.json`. Any console error fails the check.
- [ ] **Step 4:** Lower the size limit to 1 MB temporarily. Expected: `npm run check` fails and names the size limit. Restore it. Expected: pass.
- [ ] **Step 5:** Commit: `add picture, speed and size checks`.

---

## Part C: The overnight system

### Task 6: The night runner

**Files:** create `night/run.ts`, `night/queue.ts`, `night/codex.ts`, `night/report.ts`, `night/result.schema.json`, `night/queue/README.md`. Test: `night/run.test.ts`, using a fake Codex and a temporary Git repository.

**Produces:**
- Job file `night/queue/NNN-name.md`, with a header `{ id, mayTouch: string[], references: string[], dependsOn: string[] }` followed by the brief
- `runNight(opts: { stopAt: Date; codex: CodexRunner; check: () => Promise<CheckResult>; repo: string }): Promise<NightReport>`
- `type CodexRunner = (prompt: string, timeoutMs: number) => Promise<{ ok: boolean; reason?: 'timeout' | 'usage' | 'error' }>`
- `npm run night -- --stop 07:00`

**Rules:**
- The runner calls `codex exec --sandbox workspace-write -c sandbox_workspace_write.network_access=false --json --output-schema night/result.schema.json -o <file> -`, with the prompt on standard input. **Jobs have no internet at night.** Data and packages are fetched by day.
- The runner, not Codex, does all Git work and runs `npm run check`. It never pushes to GitHub.
- A job fails if it changes anything outside `mayTouch`, or anything in `night/`, `checks/`, `package.json` or `AGENTS.md`.
- Each job gets a branch `task/<id>`. Passing jobs are merged into `night/<date>`. `main` is never touched.
- 90 minutes per attempt, three attempts in total. On timeout, stop only the process tree the runner started.
- The runner keeps the Mac awake with `caffeinate -i` while it works, and lets it sleep afterwards. It runs one heavy job at a time, because memory is shared with graphics.
- Every prompt and final message is saved in `docs/prompts/<date>/`.

- [ ] **Step 1: Write failing tests**

| Test | Assertion |
|---|---|
| passing job | merged into `night/<date>`; `main` unchanged |
| fails twice, then passes | merged; report shows 3 attempts |
| fails three times | branch kept; job marked blocked; next independent job runs |
| job depends on a blocked job | skipped, with the reason in the report |
| touches a file outside `mayTouch` | counted as a failure |
| edits `checks/budgets.json` | counted as a failure |
| three blocked in a row | night stops |
| usage limit reached | night stops at once; job returns to the queue |
| stop time passed | no new job starts |
| uncommitted work at start | refuses to run and changes nothing |

- [ ] **Step 2:** Run `npm test`. Expected: fail.
- [ ] **Step 3:** Implement. Save progress after each step so that a power cut can be resumed.
- [ ] **Step 4:** Run `npm test`. Expected: pass.
- [ ] **Step 5:** Implement the morning report as `night/reports/<date>/index.html`: before and after pictures from each fixed camera, passed, blocked and why, speed, usage if Codex reports it, and decisions needed.
- [ ] **Step 6:** Commit: `add overnight runner`.

### Task 7: Prove it before trusting it

- [ ] **Step 1:** From the `builder` account, confirm that a sandboxed Codex job can run Blender and use the Mac's graphics (Metal). If it can't, Blender jobs use the processor until Mustafa decides otherwise. Do not switch the sandbox off.
- [ ] **Step 2:** Queue three small jobs: add parapet collision, add lamp positions from map data, and one deliberately impossible job.
- [ ] **Step 3:** Run them by day while Mustafa is nearby. Expected: two merged, one blocked, `main` unchanged, readable report.
- [ ] **Step 4:** Run a real night with three to five jobs. Mustafa merges or rejects the result in the morning.
- [ ] **Step 5:** Commit any fixes. Only now are full nights allowed.

---

## Part D: Making it beautiful

These tasks can't be proved by code alone. Each follows the same cycle:

1. Mustafa approves its reference photos.
2. Codex builds a first version.
3. `npm run check` passes.
4. Mustafa compares fixed-camera pictures with the references and gives notes.
5. Notes become night jobs. Repeat until he approves, then commit.

### Task 8: References and light

**Files:** create `references/index.json` (`{ file, source, licence, author, subject, approved }`), `src/render/sky.ts`, `src/render/post.ts`, `src/render/materials.ts`, `blender/bake.py`.

- [ ] Collect 5 to 10 approved photos each for the bridge, Big Ben, Parliament, the river, wet London roads at sunset, and a modern red bus.
- [ ] Set one sun position, matched to a real London golden hour with the sun low over Parliament. Record its angle in `src/render/sky.ts`, for both Blender and the game.
- [ ] Calculate fixed lighting in Blender. Moving objects take light from stored sample points and cast live shadows nearby.
- [ ] Add natural colour grading, soft glow on bright lights and slight haze over distance.
- [ ] **Done when:** a grey car and grey buildings already look believable in this light.

### Task 9: Big Ben and Parliament

**Files:** create `blender/elizabeth_tower.py`, `blender/parliament.py`.

- [ ] Start from the map's real building pieces, then add windows, buttresses, pinnacles, roof detail and four working clock faces. The tower is 96 m tall, within 1 m.
- [ ] Three detail levels per model. Changes between them can't be noticed while driving.
- [ ] **Done when:** approved from `bridge-west`, `parliament` and `aerial`.

### Task 10: The bridge

**Files:** create `blender/westminster_bridge.py`.

- [ ] Seven arches, green ironwork, pierced parapet, triple lamps, pavements, kerbs, road markings, cycle lanes and drains. Position and deck height match Task 3 within 0.5 m.
- [ ] **Done when:** approved from `bridge-low` and `lamp`, the closest views in the game.

### Task 11: River and wet road

**Files:** create `src/render/water.ts`, `src/render/wetRoad.ts`.

- [ ] The river has layered moving waves, muddy Thames colour, sun glints and reflections of the bridge and Parliament.
- [ ] The road has patchy dampness, puddles in believable places, and stretched reflections of lamps and vehicle lights.
- [ ] Reflection quality is adjustable, because it is likely to be the most expensive effect.
- [ ] **Done when:** approved from `river` and `bridge-low`, moving as well as still.

### Task 12: Surroundings and traffic

**Files:** create `blender/east_bank.py`, `blender/embankment.py`, `blender/skyline.py`, `blender/bus.py`, `src/world/traffic.ts`.

- [ ] Build County Hall, the Embankment, trees, railings and signs from the map's positions. Build the big wheel as a distant model without sponsor names.
- [ ] Build an unbranded modern red double-decker. It crosses the bridge at up to 9 m/s and stops for the player's car.
- [ ] Add a test: with the car parked in its lane, the bus stops at least 2 m away.
- [ ] **Done when:** no fixed camera shows a plain grey block or an empty horizon.

### Task 13: The car, movement and settings

**Files:** create `blender/player_car.py`, `src/render/driveEffects.ts`, `src/ui/settings.ts`, `src/render/quality.ts`.

**Produces:** `type Quality = 'low' | 'normal' | 'high' | 'ultra'` and `applyQuality(q: Quality): void`

- [ ] Build an original hatchback: glossy paint, glass, working lights, steering and spinning wheels, and body lean.
- [ ] Add tyre spray, motion blur and a camera that widens with speed. Each can be turned down. If the system asks for reduced motion, blur and camera shake start off.
- [ ] Add engine, tyre, river and city sounds. No music. Sound starts only after the player clicks Play.
- [ ] Add a pause menu with quality, sound, controls and credits. First visit picks quality from a short speed sample.
- [ ] Test that all four quality levels load without errors, and that the choice survives a reload.
- [ ] **Done when:** `npm run check` passes, and the Mac meets its speed limit on normal.

---

## Part E: The decision

### Task 14: Is it exceptional?

- [ ] **Step 1:** Run `npm run speed` on the Mac (normal). Then copy the project to the PC, install Node and Chrome there, and run `npm run speed -- --machine pc` on ultra. Serve it from the PC itself: browsers block WebGPU on plain home-network addresses. Test low on an older laptop if one can be borrowed. If not, record that limit as **untested**.
- [ ] **Step 2:** Record a 20-second unedited drive on each machine.
- [ ] **Step 3:** Show the clip to three people who haven't seen it, without explaining. Write down their first words.
- [ ] **Step 4:** Mustafa judges the Mac on normal first, then the PC on ultra. The question: *would I happily post this clip?*
- [ ] **Step 5:** Record the outcome in `docs/decisions/001-westminster-bridge.md`:

| Result | Next step |
|---|---|
| Yes | The pictures become the quality standard, and stage 3 is planned |
| Not yet | Another improvement round, three at most |
| No, after three rounds | Change the look first. Unreal only if one-click play is given up |

## Not covered here

Walking people, bikes, boats, the Tube, races, leaderboards, street-by-street loading, hosting and the YC submission. Walking people are a known hard part, so they should come early in the next plan.
