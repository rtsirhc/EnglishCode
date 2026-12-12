# Shamrock Sabotage!

Small browser game for a classroom TV.
The teacher controls the full experience from one computer.

## Structure

- `index.html`: shell page
- `styles/main.css`: all visual styling
- `scripts/data.js`: grade content and tile metadata
- `scripts/audio.js`: sound layer with real local SFX plus synth fallback
- `assets/sounds/`: generated MP3 files for correct, wrong, siren, and timer
- `assets/images/`: generated classroom illustrations for setup, events, and winner state
- `scripts/app.js`: state, rendering, timers, scoring, turns
- `PROJECT_CONTEXT.md`: current assumptions and project notes

## Run

Open `index.html` in Chrome or Safari.
No build step is required.

## QA shortcuts

You can open these routes in the browser for quick checks:

- `index.html?screen=tutorial`
- `index.html?screen=board`
- `index.html?screen=board&modal=regular`
- `index.html?screen=board&modal=trap`
- `index.html?screen=board&modal=speed`
- `index.html?screen=board&modal=clover`

## Current audio approach

The project now uses local generated MP3 effects from `assets/sounds/`.
If a file cannot play in the browser, `scripts/audio.js` falls back to synthesized audio so the game still works.

## Current assumptions

- Clover steal amount is `5`, capped by the target team's score.
- TPR timer default is `10` seconds.
- Trap rewards can be `+10`, `+5`, or `0`.
- Regular question passing continues until a team answers correctly, unless the teacher overrides manually.
