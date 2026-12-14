# Faro Turbo League — Campus Cup

Three local 3D modes: campus race, 2v2 car soccer, and King of the Crown.
Four pilots play simultaneously. Four engineering crews each have their own
English challenge, equipment choice, workshop sequence, and pit service station.

## Two screens on one computer

1. Connect both displays to the Linux laptop. In the operating system choose
   **Extend**, so the screens can show different windows.
2. Open `/faro-turbo-league/` in Chrome. Click **Open Mission Control**. Allow
   the popup if Chrome asks. Move the new window to display 2. Keep both windows
   visible; minimize neither window. Full-screen each window separately.
3. Both screens show their link status. Select grade, group and round duration
   in the arena. The console follows the arena. Students vote with the pilots'
   gamepads, or the teacher chooses a mode. Start the round.
4. Pilots use gamepads; leave keyboard focus on Mission Control when engineers
   answer with keys. A teacher can also click the choices the crews call out.

**The console is local to the same browser profile and origin.** It does not link
an iPhone or a separate laptop over the network. Two projectors connected to the
same computer work; opening the URLs on two computers does not pair them.
An optional `?room=name` isolates independent pairs; both URLs must use that room.
Commands are deduplicated across BroadcastChannel and the storage fallback.
Console reconnection restores live arena state; an unsubmitted challenge restarts
if the console is reloaded.

## Roles and controls

- Pilot: stick = steer; RT / bottom face button = accelerate; LT = reverse;
  LB / right face button = drift; left face button / RB = use equipped power.
  Hold drift through a corner, then release to turn a charged drift into turbo.
  Draft closely behind a driver traveling in the same direction for 0.9 seconds to
  earn a slipstream boost. Press or hold the drift button during the first 0.45
  seconds of the notebook jump to spin and earn a landing boost. The elevated
  track uses the same height profile for the road, cars, camera and pickups.
- Xbox letters appear on screen. Switch / Joy-Con button positions vary with the
  operating-system mapping. **Real pads still require a rehearsal on this laptop.**
- Keyboard pilot 1: WASD, E power, Q drift. Pilot 2: arrows, right Shift power,
  slash drift. Pilot 3: IJKL, O power, U drift. Pilot 4: keypad 8456,
  keypad 0 power, keypad Enter drift. Keyboard fallback acts on the focused arena.
- Engineering teams: RED **Q/W/E**, BLUE **A/S/D**, GREEN **J/K/L**, GOLD **I/O/P**.
  Each team solves its own question. Correct answers charge a selected power.
  Press one of the team's keys again, or **SEND**, to equip the pilot. A held item
  is not overwritten; the crew keeps its charge until the pilot uses that item.
  Each third crew item the pilot actually activates earns 2.4 seconds of extra
  Team Turbo (up to six seconds total). Track pickups do not count. Both displays
  show progress and reconnecting the console restores the arena's counter.
- Every third engineering challenge is a four-step wiring sequence instead of
  a question. A wrong wire resets that sequence.
- During pit service, match the highlighted numbered socket with the team's keys.
  Each confirmed input installs one tire. The pilot can also complete the face-
  button sequence shown in their camera. The first completed car can leave while
  the other teams continue service. There is no forced service deadline.
- Teacher: P starts service / releases every car; Escape pauses/resumes; C toggles
  shared stadium camera in soccer/crown. The console also has Pause and Pit Stop. During service the pit button changes to Release all on both screens.
- The engineer console's P key belongs to GOLD; it does not trigger pit service.
- During play the arena shows only the mode and clock. Move the mouse (or pause) to show the teacher buttons; they hide again after 3.5 seconds.

A team of five can use one pilot, two English solvers, an equipment strategist
and a pit technician; exchange roles between rounds or during a teacher pause.
Three five-minute rounds provide **12 pilot turns**, not 20. To give every student
a pilot turn, select **2 min** and play five rounds. Reserve the other five minutes for pit stops, voting and controller changes.

## Graphics and offline use

Rounded karts, helmeted pilots, directional shadows, a reference-inspired campus
and hall, school crest, tiled courtyard, layered mountains, barrier detail, drifting,
wheel animations, pooled particles, skid marks, boost FOV, minimap and speed HUD.
Static decoration is merged by material and world resources are disposed on restart.
After slow frames, Auto lowers resolution and caches the campus shadows. Moving karts keep contact shadows.
HD/Fast can also be chosen manually. A readable recovery screen handles WebGL loss.

All game code, textures, crest and sounds are local; no image/API/CDN request is
needed during play. For offline use download the game in the EnglishCode gallery,
or run `npm run dev` locally and use its localhost URLs for both screens.
The 3D arena needs a browser with WebGL 2. The engineer console adapts to narrow
screens, but this is not a cross-device networking implementation.

## Development / verification

- `node --test tests/faro-turbo-league.test.mjs` from the repository root.
- `npm run build`, `npm test`, `npm run check`.
- Browser integration: `PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node scripts/test-faro-turbo.mjs` with the built gallery served on port 4173.
  Chrome defaults to `/usr/bin/google-chrome`; override with `CHROME_PATH`.
- Add `?debug=1` to expose the arena/console instances for integration tests.

See [REFERENCES.md](REFERENCES.md) for observed details, source links and the limits
of the campus and uniform reconstruction. See [VALIDATION.md](VALIDATION.md) for
actual checks and remaining hardware checks.
