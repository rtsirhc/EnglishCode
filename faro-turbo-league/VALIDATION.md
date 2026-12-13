# Campus Cup verification

Tested on 13 December 2026 using the production gallery build on Linux.

- `npm run build` completed for 60 games. The Faro offline manifest includes both HTML entries, local artwork and bundled scripts and styles.
- `npm run check` validated 60 catalog entries. `npm test` passed all 70 tests.
- `scripts/test-faro-turbo.mjs` ran headless Google Chrome at 1280 × 720 with ANGLE on Intel Iris Graphics 5100 (Mesa OpenGL 4.6). The test opened the engineer window through the arena button and observed both windows in the same browser profile.
- The four crew key groups solved their own questions. One click delivered one power across both transports, and the pilot activated it. The third crew power activated by the pilot triggered Team Turbo. The test also covered pause, reload, invalid sockets, four valid sockets, independent pit departure, release from the console, wire sequence recovery, drift turbo, soccer shields and teammates, obsolete commands, crown pickup by bots, repeated restarts and reversing over the finish line.
- The elevated jump test checked a bot spinning in midair and landing back on the raised roadway. All four drivers completed at least two laps in a 45-second simulation at 60 physics steps per second, followed by the results screen and return to lobby. Simulated steps are independent of the rendering rate.
- Four virtual standard gamepads accelerated the four karts with the engineer window focused. The 720p console fit the viewport, and a 414 × 736 viewport check found no horizontal overflow. No failed asset loads or browser errors were recorded.
- Sampled smoothed frame times in automatic fast mode were 27 ms for the race, 27 ms for soccer and 26 ms for crown. These are short samples on this laptop. Performance varies with display resolution, GPU load and scene complexity.

## Classroom rehearsal

Actual Xbox and Switch controllers, Bluetooth mappings, keyboard rollover, projection hardware, a complete 15-minute class, an offline launch on the classroom setup and a physical iPhone have not been tested. Before class, extend the desktop, keep both windows visible and make sure the arena reports four controllers. With keyboard focus in Mission Control, check each driver's steering, acceleration and power button, then run one service stop. Use Fast if the larger display is slow.
