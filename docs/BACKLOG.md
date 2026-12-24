# London Race · work queue

## Racing build

1. Smooth the first seconds of Free drive while the city streams in. The compiled Normal 1080p opening sample measured 25.02 fps in the slowest 1%. Investigate the busy starts of Clockwork and Gallery Row, which measured 38.08 and 43.80 fps in the last mixed run. Keep the 45 fps target.
2. Test multiplayer across separate machines. The last eight-client race and seven-driver rematch agreed on all positions on one PC with four WebGPU and four WebGL 2 windows. Check close passes, latency, host changes and recovery after connection loss on actual devices.
3. Review difficulty with human players across all three levels. Check two-wide racing around Admiralty Arch and the north end of Waterloo Bridge. The revised lines passed 36 automated trials and both full Pro events.
4. Improve distant office variation, shadows under elevated roads, close pavement seams and pedestals at hand-built bridge approaches. Check for spectators close to the results camera.
5. Test on physical phones, gamepads, integrated GPUs and slower connections. Compare street echoes and crash dynamics on headphones and speakers.

## Archived ten-hour exploration build

The older brief and queue below predate the switch to a car-only racing game. Tube travel and leaving the vehicle have been retired.


Read [the ten-hour brief](prompts/2026-12-23-ten-hour-build.md) and [progress](../PROGRESS.md) after every context summary. PC start 08:25:54.673 UTC, 23 December 2026. Feature freeze 17:55:54.673. Earliest finish 18:25:54.673 UTC. Use the PC clock.

1. Improve the two lowest-rated views by fixing shared systems. Break up repeated floors, office grids, shelves and rooflines on streets 02, 05, 08, 09 and the Westminster station exterior, then match the station arcade and shop bays more closely. Give West Carriage Drive and the other park paths a richer verge, proper tree roots, shrubs and cycle markings. Vary drainage, wetness, parked cycles and wear across the ordinary streets.
2. Improve close faces, hair, hands, foot contact, posture, varied gaits and group movement. Avoid feet crossing and the walker clipping the tree on Long Lane. Recheck the railing gap by Belfast, bridge landing doors on Lower Thames Street, the turning car on Regent Street St James’s and clipped highlights in the cycle divider at Westminster.
3. Trace the intermittent hitch immediately after Play. The Ultra sample fell to 7.92 fps in its slowest 1%. Instrument the work between the click and the first responsive frame, particularly material and pipeline preparation. Profile Tower to Westminster near (1201, −1285) at 92 s and the longer race near (1741, 91) at 201 s. Visible callback lows were 44.67 and 45.42. Five of seven long intervals on the Tower route had no pending tile work at the callback. Trace render submission, worker completion and garbage collection before attributing them to loading. Recheck the Tube return to the surface. Improve architectural depth and contrast, including irregularities in the roofline.
4. Recheck County Hall from the boat after the roof rebuild. Steep mesh folds at the edges of underpasses and embankments (bank-rail, bank-lamp). Some park pavilions and long terraces repeat too closely, especially the upper storeys. Improve the skyline and age variation. Allow for exact grade and clearance across entire fixtures, not just each origin. Model the low-light differences between small streets and large plazas.
5. Resolve persistent traffic queues on narrow approaches, particularly with a parked obstruction. Vary bus destinations and schedules. Improve physical contact on the river if a player deliberately cuts across a yielding ferry. Refine the skyline visible from the decks.
6. Walking polish. Handle foot placement on large slopes and precise bridge portals. Parked vehicles persist only in-session. Improve contact with plinths and gates, including foot placement at St Paul’s and Trafalgar Square, and check 42 residual steep path segments spanning bridges. Refine sculptures and landmark approach routes. The Piccadilly archer is 13 m east of the surveyed site. Animate jets, displays and static park birds. Avoid pedestrians wading in the Diana fountain.
7. Improve weathering and bike wheel clearance. Improve the Tube scene join, vary layouts at the smaller stops and give each platform passenger a persistent path if the player waits through multiple services.
8. Navigation. Route updates when reopening M. Consider automatic rerouting on deviation, complex via-way turn restrictions, and live obstructions. Make bay labels follow every individual parked ride, beyond the 17 club locations.
9. Repeat blind reviews of all 30 locked views. Fix the lowest-scoring faults across the game. Play for ten minutes in every second round.
10. Test both backends on a Mac and older laptop when available. Continue to measure the long routes on the benchmark PC after any content changes.
