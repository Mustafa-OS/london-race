# London Race

London Race is a browser racing game set on the streets of central London. Pick one of twelve original sports cars, race a field of eight, or challenge friends to a private race. Use the city's landmarks to read the course and decide where to spend your boost.

## Play the demo

[Open London Race](https://london-race-apex.captivatingcrumb128.chatgpt.site/) in desktop Chrome. Press **Enter** for a race from Tower Bridge to Embankment. Watch the flyover or press **Enter** again to skip it. Drive with **WASD** or the arrow keys. Collect a lightning pad and hold **Shift** for boost.

## Optional local copy

1. Extract **London-Race-YC.zip**. Keep `server.mjs` and the `game` folder together.
2. With Node.js available, open a terminal in that folder and run `node server.mjs`. The demo was tested with Node.js 26.15.1.
3. Open [London Race](http://127.0.0.1:5265/) in desktop Chrome with hardware acceleration. Keep the terminal open while playing. The ZIP contains the city, cars and audio. No package installation or account is required.
4. Press **Enter** for Quick Play. Watch the three aerial views or press **Enter** again to skip to the countdown.

## First race

**The Embankment** is a 4.10 km sprint. Launch north on Tower Bridge and turn west through the City of London. Follow Queen Victoria Street past City of London School. Look left at the school to see Millennium Bridge, which is for pedestrians only. Stay on the north bank through Blackfriars to the finish at Embankment.

Drive with **WASD** or the **arrow keys**. Collect a blue lightning pad and hold **Shift** on a straight. Brake before tight corners. **Space** initiates a drift. Deep cuts cost speed on Expert and Pro. Stay off the course for five seconds and you rejoin behind the field.

Drag the mouse to look around. **B** changes the camera, **X** recovers the car, **R** retries, **U** toggles game audio and **Esc** opens settings. Ultra is the default. Choose a lighter preset if the frame rate dips. Turning off camera motion also disables the flyover.

## Next drive

Choose **Select race** to switch routes, weather or competition. Try **Clockwork** for a Westminster run or **Royal Circuit** for two laps past the Palace. Time trial saves a personal ghost in the browser.

For head-to-head play, open **Multiplayer**, choose a name and create a room. Up to seven friends can join with the code on the same server. A local demo can use two browser windows. Playing from separate computers requires a shared host. Each player can skip the tour independently. The countdown waits for the group.

The preview uses real map data with simplified scenery and race-specific changes. See `game/credits.txt` for licences and attribution.
