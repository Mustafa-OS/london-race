# Racing friends

Choose **Multiplayer** from the title. Pick a car, enter a driver name and choose a track and weather. Select **Create room**. Give the seven-character code to a friend playing on the same game server.

The other drivers choose **Multiplayer**, enter their names and code, then select **Join room** and **Ready up**. The host selects **Start race** when everyone is ready. Two drivers make a head-to-head race. Drivers can join until the start, up to eight total. No computer cars fill the empty seats.

Watch the course tour or press Enter to skip it. The countdown starts together when every driver has loaded and finished or skipped the tour. The race clock and weather keep running in the pause menu. Other drivers see a stationary car and a Paused label. **Leave race** retires your car, and the host can choose **Rematch** after the other drivers finish or leave. Starting positions rotate. In the lobby, the host can use **Change event** to switch tracks and weather without creating another room. Each guest must ready up again after a change.

Open **Garage** in the lobby to change car or paint before the next start. If you are ready, select **Cancel ready** first. The colour by each car matches its paint. Gold counters next to names show races won in this room. A new room starts a fresh score.

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Accelerate / brake | W / S or up / down | RT / LT |
| Steer | A / D or left / right | Left stick |
| Drift | Space | A |
| Boost after collecting a lightning pad | Hold Shift | Hold RB |
| Look back | V | Click right stick |
| Recover | X | Y |

## Local play and hosting

A localhost URL only reaches the computer running the game. For a local check, open the same address in two browser windows. Only the focused window receives keyboard input. The room code identifies a race on that server. It cannot connect two separate copies of the server.

For multiplayer on separate devices, everyone needs the same reachable game origin. A static file host does not run the room service. The development server, preview server and standalone Node build all serve both the client and the room endpoint. The [public game](https://london-race-apex.captivatingcrumb128.chatgpt.site/) runs the same race rules with a shared room database. Use this link on each device. Room codes expire after 90 seconds without updates or two hours in total. The server removes empty rooms on leave and clears expired rows when a new room is created.

Run `npm.cmd run build:friends` in the prepared repository to create a new standalone folder under `checks/out`. Keep `server.mjs` and its sibling `game` directory together. Run `node server.mjs` from that folder with the project's Node version. It defaults to `http://127.0.0.1:5265/`. The process reads `GAME_HOST` and `PORT` at launch. No network settings need to change for local checks.

For a standalone Node deployment, use a shared HTTPS origin with a single Node instance and preserve the request Host header. Keep the room endpoint uncached. In the Node build, rooms live in memory for up to two hours. A process restart ends them. Server time determines the finish, so connection delays can affect close races. Car physics and collisions run on each client with bounded prediction. Play with trusted friends. This is not a ranked service.

## Checks

- `npm.cmd test -- checks/rooms.test.ts` covers room capacity, permissions, timing, equal distances, host transfer and rematches.
- `node checks/friends.mjs duel` runs two isolated Chrome contexts on the local test server.
- `node checks/friends.mjs full 6 moving` adds six scripted drivers and checks both browsers agree on all eight results. Omit `moving` to test six departures.
- `node checks/friends.mjs circuit 0 leave 11` drives two laps of Two Bridges with changing weather, including a pause, shared finish order and a car change. Use a track number from 1–12.
- `node checks/fleetRooms.mjs group 8 4` uses eight independent Chrome contexts on one machine, four on each renderer, then runs a rematch after the host leaves.
- `node checks/paired.mjs compiled 5265` drives the standalone build with keyboard events. These browser tests use the project Chrome instance on port 9222.
