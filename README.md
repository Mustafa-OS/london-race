# London Race

Race across central London in a browser. Twelve courses link streets and landmarks on both sides of the Thames. Pick a sports car, collect boost and fight through seven rivals, chase a personal ghost or race friends in a private room.

![An eight-car race launching across Tower Bridge at sunset](docs/demo/tower-bridge.jpg)

## Play

**[Play London Race in your browser](https://london-race-apex.captivatingcrumb128.chatgpt.site/)**. Open in desktop Chrome with hardware acceleration and press **Enter** for Quick Play. No install or account is required.

The [demo guide](docs/YC-DEMO.md) covers the self-contained local build. Extract the supplied ZIP, run `node server.mjs` and open [the local game](http://127.0.0.1:5265/). The server includes the multiplayer room service. For a shared race, all players need to reach the same server.

Press **Enter** for The Embankment, a 4.10 km sprint from Tower Bridge. The flyover previews three places on the route. Follow Queen Victoria Street past City of London School, then keep west through Blackfriars. Look left at the school to see the pedestrian approach to Millennium Bridge.

![The bird's-eye tour above the starting grid](docs/demo/flyover.jpg)

| Action | Control |
| --- | --- |
| Quick Play or skip flyover | Enter |
| Steer, accelerate and brake | WASD or arrows |
| Drift | Space |
| Use collected boost | Hold Shift |
| Look around or change view | Mouse drag or B |
| Recover or retry | X or R |
| Tracks, garage and map | T, G and M |
| Toggle sound or open settings | U or Esc |

## Source

The browser client uses TypeScript, Three.js and WebGPU with a WebGL 2 fallback. The Node server supports [private races](docs/FRIENDS.md) for two to eight people. The city streams in tiles around the driver.

Generated city tiles and raw geodata stay outside Git. Use the standalone demo to play without the asset pipeline. In a prepared checkout with the local toolchain and source data, `npm run map` generates tiles, `npm run dev` starts the development server, `npm test` runs Vitest and `npm run build:friends` builds the game and room server together.

![City of London School on Queen Victoria Street](docs/demo/school.jpg)

Map © OpenStreetMap contributors. Contains Environment Agency data. See the [credits and licences](CREDITS.md).
