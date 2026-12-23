# London race game: design

Working title: **Beat the Tube** (a placeholder only). The final name and web address are Mustafa's choice, must be settled before launch, and should avoid "Tube" unless its use is confirmed to be allowed, since it may be protected by TfL.
Status: first version approved by Mustafa on 23 December 2026, then widened to an open world at his request the same day. Nothing has been built.

Items marked **[call]** were chosen by the author, not by Mustafa, and can be changed.

## 1. Intent

A browser game set in an accurate, exceptionally good-looking modern London. The player gets from A to B as fast as possible using any mix of transport: car, hire bike, Tube, boat and on foot. It is an open world: the player roams London freely, opens the map with **M**, and finds races and challenges at real places.

The purpose is to be listed on Y Combinator's Astra Games gallery (https://astra-games.ycombinator.com), and to rank well there. It has to earn that through a strong clip, instant play and a reason to come back.

### Success
- Listed in the gallery. Stretch goal: top 25, which took about 115 likes on 22 December 2026.
- A first-time player is racing within 30 seconds of the page opening on a 50 Mbps connection.
- Mustafa would happily post an unedited clip of it.

### Goals
- Exceptional graphics for a browser game. This outranks map size and feature count.
- Real geography: true positions, street layout, river, bridges and building heights at 1:1 scale.
- Races where no single form of transport always wins.
- Child friendly throughout.
- Work that can run unattended overnight and be judged in the morning.

### Non-goals for the first release
London beyond the map area, Tube stations outside it, Wembley and Tottenham stadiums, golf, go-karts, live multiplayer, phone play, black cab mode, building interiors (other than stations and stadium bowls), and weather or time-of-day changes.

### Anti-goals
- A huge, bland map.
- A beautiful scene with nothing to do.
- Weapons, blood, injured pedestrians, theft, gambling, chat, or adverts.
- A game that only runs well on a high-end PC.

## 2. Constraints

- **YC's rule:** entries must be made with Astra, Codex or ChatGPT. **Codex writes the game's code, models and tools.** Claude helps with planning and review, and does not write game code. The submission says so plainly: "Planned with Claude, built with Codex."
- **One listing per link.** Later updates go to the same link.
- **Machines:** the build machine is Mustafa's PC (Ryzen 5 7600, 32 GB RAM, RTX 5060 Ti 16 GB, Windows), which can run around the clock from a separate non-admin account. His MacBook Pro (Apple M6, 24 GB) is for reviewing and for speed checks. A private GitHub repository links them.
- **Plan:** ChatGPT Pro at £89 a month, bought after this design is approved. No extra credits are bought automatically.
- **Other spending [call]:** £0. Anything paid needs Mustafa's yes first.
- **Assets [call]:** Codex builds the landmarks, buildings, vehicles and stations. Free assets whose licence allows this use are fine for generic things: base human bodies, motion capture, trees, surface materials, skies and sounds. No paid models and no AI image-to-3D services.
- **Date [call]:** no fixed launch date; quality decides. See the cut order in section 6.
- **Prompts:** YC asks for the prompt or transcript if possible. Every task prompt is saved in the repository from the first day, including who wrote it.
- **Reference photos:** openly licensed photos, such as Wikimedia Commons, with the source recorded, plus any Mustafa takes. Mustafa approves the reference set for each landmark before it is modelled.
- **Map sources:** never copy, trace or extract from Google 3D Tiles or Street View.
- **Brands:** no TfL roundel, Lime branding, real car makes, football clubs or sponsor logos. Real place and station names are fine. Own-brand signs, bikes, cars and teams are used instead.

## 3. Approaches considered

| Approach | Trade-off | Outcome |
|---|---|---|
| Browser, Three.js | One-click play and code Codex can edit and test; needs disciplined graphics work | **Chosen by Mustafa** |
| Unreal Engine 5 | Best graphics; big download and harder to automate | Kept only as a last resort: it would mean giving up one-click play |
| Google 3D city in the browser | Instant realism; licence bans offline use and extraction, poor up close | Rejected |

For size, Mustafa first chose a detailed central strip, then widened it to **one open-world map of inner London with detailed landmarks**. Streets between landmarks are accurate but less detailed than the landmarks.

## 4. The first release

### 4.1 Map

One continuous map from Chelsea to the O2, and from the Oval to Holloway. Bounds: longitude -0.195 to 0.006, latitude 51.480 to 51.557. That is about 13.9 by 8.6 km, or 120 km². On 23 December 2026, OpenStreetMap held 131,021 building outlines and 96 Tube stations inside it.

Three levels of detail:

1. **Hero:** the landmarks below, their surroundings and the central riverfront. Individually modelled and checked against photos.
2. **Kit:** all other streets on the map. Real footprints and heights, dressed with a reusable London kit: Georgian brick, Portland stone, Victorian shopfronts, modern glass, council blocks, plus street furniture and trees.
3. **Skyline:** everything outside the map that can be seen from it. Simple shapes, never reachable.

**Landmarks:**

| Group | Places |
|---|---|
| Westminster | Big Ben and Parliament, Westminster Abbey, Buckingham Palace, London Eye, Trafalgar Square |
| West End | Piccadilly Circus, Harrods, Selfridges |
| City and river | St Paul's, Tate Modern, the Shard, Tower of London |
| East | Canary Wharf, the O2 |
| Parks | Hyde Park, St James's Park, Regent's Park |
| Bridges in full detail | Tower, London, Millennium, Blackfriars, Westminster, Lambeth |
| Football grounds | Arsenal's, Chelsea's and West Ham's |
| Cricket grounds | Lord's, the Oval |
| Train stations | King's Cross, St Pancras, Euston, Paddington, Victoria, Waterloo, London Bridge, Liverpool Street |

Piccadilly Circus, Tate Modern, the Tower of London and Buckingham Palace were added by the author **[call]**. All other bridges on the map are correct in position and shape. Buildings keep their real look but carry no real shop, club or sponsor signs.

**World map.** M opens a full-screen map with zoom and pan. It shows the player, roads, the Tube network, races, challenges, docks, car bays, piers and discovered landmarks, with filters. The player can set a marker, which appears in the world, or fast travel to a discovered place. Fast travel is off during races.

**Edges [call]:** roads leaving the map end in roadworks with diversion signs. Boats meet a line of buoys. There are no invisible walls in open space.

**Accuracy rule:** roads, river, bridges, footprints and heights follow the data. Shopfronts, windows, parked cars and trees may be invented where data is missing. Road rules such as one-way streets are drawn but not enforced on the player.

### 4.2 Look

- One fixed moment: golden hour just after rain. Low warm sun, wet roads, glowing river, lit windows.
- Realistic, not cartoon. Reference standard: the Old Street exterior in Tubegate for close-up quality.
- The fixed sun lets lighting be calculated in Blender beforehand. Moving objects receive matching light and cast live shadows nearby.
- Reflections matter most on the river and wet roads.
- Driving adds motion blur, spray and a speed-sensitive chase camera. All three can be turned down in settings, and reduced motion is respected.

### 4.3 Getting around

Movement feels arcade-like and forgiving. Starting values below are **[call]**, to be tuned in play.

| Mode | Top speed | Strength | Weakness |
|---|---|---|---|
| On foot (run) | 7 m/s | Goes anywhere, stairs, footbridges | Slowest |
| Hire bike | 13 m/s | Parks, cycle lanes, squeezes past traffic | Slower on long roads |
| Car | 30 m/s | Fastest on open roads | Traffic, no parks or footpaths |
| Boat | 25 m/s | Clear run along the river | Only between piers |
| Tube | Timetabled | Ignores everything above ground | Waits, fixed stops |

- **Switching:** one key gets on or off. Bikes are at docks, cars at marked car club bays, boats at piers. Nothing is ever stolen.
- **Where cars can go:** real-looking railings, bollards, steps and trees keep cars out of most parks and footpaths. Where a car does get onto grass, it slows sharply. There is no reset and no penalty. Bikes pass through gates and bollards freely.
- **Same conditions for everyone:** in a race, traffic, train times and closures follow a fixed pattern that starts with the clock. Luck never decides a leaderboard. Free roam varies.
- **Vehicles you leave** stay put until you are far away.
- **Crashes** are bouncy. Pedestrians always dodge. Falling in the river puts you back on the nearest bank with a small time penalty.
- **Controls:** keyboard and mouse, plus gamepad.
- **Third-person view** throughout, with first person optional on foot.

**First release vehicles [call]:** one hatchback and one sports car, one hire bike, one speedboat, one train. Red buses, black cabs and cars appear as traffic only.

### 4.4 Tube

Every Underground station inside the map area (96 on 23 December 2026) is in its real position, on its real lines, in the real order. Lines that continue beyond the map end at the last station inside it, and stations beyond appear greyed out on the Tube map. The DLR, Elizabeth line and Overground come later.

Stations share one kit of entrance, ticket hall, escalators, platform and tunnel, varied by line and age. Westminster, King's Cross and Canary Wharf get their own interiors **[call]**. The walk from entrance to platform is shortened to about 15 seconds.

Trains come every 30 seconds in each direction. A ride takes 8 to 25 seconds between stops, depending on the real distance, with the player free to walk about the carriage. The clock always runs, including while waiting. The line colours and names appear on our own sign design.

### 4.5 Races

Races start at real places on the map: go there, or pick one on the M map and travel to it.

A race sets a start, a finish and starting conditions. The route is always free. Before the start, the player sees the map, nearby transport and medal times.

First twelve **[call]**:

1. Big Ben to the big wheel (tutorial)
2. Buckingham Palace to Trafalgar Square
3. Piccadilly Circus to Covent Garden
4. Tate Modern to St Paul's
5. Soho to Waterloo, with one bridge closed
6. Serpentine to the Strand university campus: make your lecture
7. Trafalgar Square to the Shard
8. Tower of London to Westminster
9. Hyde Park Corner to Tower Bridge (the flagship, 5.4 km in a straight line)
10. Grand tour: five landmarks in any order
11. Tower Bridge to Canary Wharf
12. Regent's Park to St Paul's

Races 1 to 4 are short starters of about 30 seconds to 2 minutes. Races 5 to 8, 11 and 12 should last 2 to 5 minutes. The flagship may take up to 7, and the grand tour up to 8.

**Balance rule:** scripted test drivers run every race by every sensible transport mix. In at least five of the eight longer races (5 to 12), the two best mixes must finish within 10% of each other. The short starters are exempt. Across all twelve, car, bike, boat and Tube must each be part of the fastest mix at least once. Medal times are set from these runs and then adjusted by hand.

**Replay value:**
- Bronze, silver and gold medals.
- Your own best run and one online run appear as see-through ghosts.
- One daily race: a new start, finish and closure each day, the same for everyone. It resets at midnight UK time.
- A leaderboard for each race and for the daily.
- A one-click "share my run" image and link to that race.

### 4.6 Side activities

- **Football grounds:** walk onto the pitch, kick a ball about, then try penalties, free kicks or a dribbling course. Our own team names and colours.
- **Cricket grounds:** batting challenges against a bowling machine, scored on timing and distance.
- **Park kickabout:** a free ball and goals in Hyde Park and Regent's Park.
- **Thames slalom:** a timed speedboat run through gates under the bridges, with its own leaderboard.

All races, activities and free roam are open from the start.

### 4.7 First 30 seconds

The page opens on a live view of Westminster Bridge with one large **Play** button. Play drops the player beside a bike, a car and a pier, with Big Ben ahead and race 1 ready. Prompts appear only when needed. Free roam and the race list sit in the menu.

Phones get the trailer, a short explanation and a link to send to a computer.

### 4.8 Sound

Engines, tyres on wet road, bike bell, river, crowds, station announcements and interface sounds. **No music in the trailer.** The game itself also ships without music **[call]**. Announcements use original wording and a voice that does not imitate a real person.

### 4.9 Privacy and safety

No accounts, chat, free text, adverts or behavioural tracking. Leaderboard names are picked from generated word pairs, such as "Speedy Pigeon". The server stores the name, time, race and ghost path only. Impossible times are rejected by checking the path against speed limits and the finish.

## 5. How it is made

Decided with Mustafa: a browser game in Three.js, Blender for models, Codex as builder, the PC as build machine, the Mac for review, and a private GitHub repository to link the two. The remainder is **[call]**.

### 5.1 Parts

1. **Map pipeline.** Turns open data into map tiles. Input: OpenStreetMap (roads, footprints, parks, river, stations) and Environment Agency 1 m laser scans (ground and building heights). Repeatable from one command, with source dates recorded.
2. **Asset pipeline.** Scripted Blender: landmarks, kit, vehicles, people, lighting calculations and compressed export. Source files are kept.
3. **Game.** TypeScript and Three.js, using WebGPU with WebGL 2 as fallback, and Rapier for physics. Separate modules for streaming, movement, Tube, races, activities, interface and sound.
4. **Online service.** Leaderboards, ghosts and the daily race. The game must remain fully playable if it is down, minus online features.
5. **Test drivers.** Scripted players that can drive, cycle, sail, ride and walk any race.

### 5.2 Loading

The map is cut into 250 m tiles, each with several detail levels. Tiles load ahead in the direction of travel, further ahead at higher speed. Westminster loads first, and the rest arrives while playing. Positions are stored relative to their tile, so distant parts of the map do not shake.

### 5.3 Budgets

| Item | Limit |
|---|---|
| Download before play starts | 60 MB |
| Speed on the Mac, normal settings, 1080p | 60 fps average, 1% lows above 45 |
| Speed on a typical five-year-old laptop with built-in graphics, low settings, 900p | 30 fps average |
| Speed on the PC, ultra settings, 1440p | 60 fps average |
| Browser memory | 3 GB |
| Whole map on the server | 2 GB |
| Visible pop-in at top car speed | None within 150 m |

Settings: low, normal, high and ultra. The trailer is recorded from ultra on the PC.

### 5.4 Hosting

A public web address with game files on storage that doesn't charge per download, such as Cloudflare R2, because a popular launch could move terabytes. Mustafa creates and owns all accounts, and approves any cost first.

### 5.5 Credits and licences

An in-game credits page lists OpenStreetMap contributors, the Environment Agency, and every third-party texture, animation and sound. The repository keeps a licence record for each asset. Only assets that allow this use are accepted. OpenStreetMap's share-alike terms are checked for the processed map data before launch.

## 6. Order of work

Each stage ends with something Mustafa can open and judge.

1. **First 24 hours: the rough whole.** Full map, M map, car, bike, boat, simple recognisable landmarks and five races. Plan: `docs/superpowers/plans/2026-12-23-first-24-hours.md`.
2. **Westminster at final quality.** Big Ben, Parliament, the bridge, river, wet road, bus and car. Uses Tasks 8 to 14 of the Westminster Bridge plan. Mustafa judges it on the Mac at normal settings, then the PC at ultra. If it is exceptional on both, it becomes the standard for everything else. If not after three rounds of improvement, the look changes, for example to night or a more stylised finish. Unreal is considered only if Mustafa gives up one-click play.
3. **People and Tube.** Walking, pedestrians, stations and trains.
4. **Sport.** Football and cricket grounds and their challenges.
5. **Landmarks and districts in batches,** each approved by Mustafa.
6. **Full game.** All races balanced, ghosts, daily race and leaderboards.
7. **Finish.** Speed, first 30 seconds, sound, credits, trailer and testing by people who have never seen it.
8. **Launch.** Mustafa signs in to YC and submits the game with its prompts, posts the clip on X and links the two.

A rough guess is 5 to 8 days of running time, spread over longer if the weekly usage limit is reached.

**Cut order [call]**, if the first release takes too long: online ghosts, then Thames slalom, then cricket, then races 8 and 10, then detail in outer streets. Never cut landmark quality, the flagship race, the Tube or speed.

Later updates, in order: go-karts, golf and universities; Wembley and Tottenham, reached by train; more rail lines and districts; black cab mode; live multiplayer; a phone version.

## 7. Long unattended runs

Codex works through an ordered job list in one long run, instead of using a custom runner.

- **Before leaving it:** packages and map data are downloaded, and Codex proves it can run Blender, Chrome and Git from inside its sandbox. After that, it works without internet access.
- **Each job** has one outcome, a time limit and checks. Passing work is committed on a run branch. Failed work is set aside after three attempts and the next job starts.
- **Always playable:** no job may leave the last committed version broken.
- **`PROGRESS.md`** records what is done, blocked and next, so that a stopped run can be resumed.
- **Limits:** Codex stays inside the project folder with its sandbox on. It never pushes, publishes, spends money, submits to YC or changes accounts.
- **Checks:** unit tests; test drives; speed, memory and size; fixed-camera pictures; no missing files or console errors.

**Who judges the look.** Automated checks catch breakage, not ugliness. Nothing visual counts as finished until Mustafa approves it. The Mac speed check runs before each stage is accepted.

**PC setup.** Separate non-admin account, sleep off, Windows updates paused, at least 200 GB free, and Codex, Blender, Git, Node, Python and Chrome installed.

## 8. Main risks

| Risk | Response |
|---|---|
| Graphics fall short in a browser | Westminster is brought to final quality before any other landmark |
| 131,000 buildings are too much for a browser | Tiles, merged buildings and distance levels, tested on day one |
| Streets cannot load quickly enough at speed | Tested on day one; lower top speed before lowering quality |
| The car always wins | Balance rule, closures and traffic, fixed before art |
| Kit streets look repetitive | More variety on race routes, real heights and footprints everywhere |
| Usage runs out | Small tasks, weekly priorities, Mustafa decides on any upgrade |
| The gallery changes or closes | Launch the first release as soon as it is good; it also stands alone as a public game |

## 9. Left to the builder

File formats, compression, tile internals, physics tuning, exact lighting method, code structure within the parts above, test framework, and the wording of interface text.
