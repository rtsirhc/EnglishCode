# PROJECT_CONTEXT.md — Shamrock Sabotage!

**Last updated:** 2026-03-16 by Codex  
**Mode:** `build`  
**Status:** `in-progress`

## Summary
Single-file classroom review game for Chrome/Safari.
Teacher controls the entire flow on one computer.
Target audience: 5th and 6th grade ESL students.

## Implemented Now
- `index.html` is now a clean shell page.
- `styles/main.css` contains the visual system.
- `scripts/data.js` contains grade content and tile metadata.
- `scripts/audio.js` contains local asset playback with synth fallback.
- `assets/sounds/` contains generated classroom SFX.
- `assets/images/` contains generated classroom illustrations from Nano Banana.
- `scripts/app.js` contains state, timers, turn rotation, scoring, and rendering.
- Tutorial screen with sound previews.
- Random 6x6 board with 20 regular questions, 6 traps, 5 speed runs, 5 clovers.
- Passing loop with `-5` floor at `0`.
- Manual scoring and manual turn controls.

## Current Assumptions
- Clover steal amount is `5`, capped by the target team's actual score.
- TPR timer default is `10` seconds.
- Trap rewards can be `+10`, `+5`, or `0` by teacher choice.
- Passing loop on regular questions continues until one team answers correctly, unless the teacher uses a manual override.

## Next Sensible Step
Do a browser QA pass and tune the classroom UX now that real SFX are connected.

## QA Notes
- `index.html?screen=tutorial` renders the tutorial directly.
- `index.html?screen=board` renders the live board directly.
- `index.html?screen=board&modal=regular|trap|speed|clover` renders event modal previews.
