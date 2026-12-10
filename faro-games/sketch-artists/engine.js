// Pure game logic for Sketch Artists (no DOM), shared by the app and tests.
import { MONSTERS, describe } from '../ingles-shared/monsters.js';
import { COMICS, POSTCARDS } from './scenes.js';

export const MODES = {
  monsters:  { label:'Monsters',  level:'A1', grammar:'be / have got',              items: MONSTERS,  checks: m => describe(m) },
  comics:    { label:'Comics',    level:'A2', grammar:'was …ing when …',            items: COMICS,    checks: c => c.check },
  postcards: { label:'Postcards', level:'B1', grammar:'going to / will',            items: POSTCARDS, checks: p => p.check },
};

export const TIMES = [60, 90, 120, 180];

export function freshState() {
  return { mode: 'monsters', round: { monsters: 0, comics: 0, postcards: 0 }, used: { monsters: [], comics: [], postcards: [] }, time: 120, sound: true, cur: null };
}

// Repair anything strange from storage so a bad save never blocks play.
export function normalize(saved) {
  const s = freshState();
  if (!saved || typeof saved !== 'object') return s;
  if (MODES[saved.mode]) s.mode = saved.mode;
  if (TIMES.includes(saved.time)) s.time = saved.time;
  s.sound = saved.sound !== false;
  for (const m of Object.keys(MODES)) {
    const ids = new Set(MODES[m].items.map(i => i.id));
    if (Number.isInteger(saved.round?.[m]) && saved.round[m] >= 0) s.round[m] = saved.round[m];
    if (Array.isArray(saved.used?.[m])) s.used[m] = [...new Set(saved.used[m].filter(id => ids.has(id)))];
  }
  s.cur = normalizeCur(saved.cur);
  return s;
}

// Choose an unplayed picture; when every picture was played, start a new cycle (never repeating the last one).
export function pickNext(state, mode, rng = Math.random) {
  const items = MODES[mode].items;
  let left = items.filter(i => !state.used[mode].includes(i.id));
  if (!left.length) {
    const last = state.used[mode].at(-1);
    state.used[mode] = [];
    left = items.filter(i => i.id !== last);
  }
  return left[Math.floor(rng() * left.length)];
}

export function startRound(state, mode, item) {
  state.mode = mode;
  state.used[mode] = [...state.used[mode].filter(id => id !== item.id), item.id];
  state.round[mode] += 1;
  return { item, round: state.round[mode], describer: state.round[mode] % 2 === 1 ? 'A' : 'B' };
}

// The round in progress, saved so a page reload or a stray key never loses it.
export const STAGES = ['ready', 'describe', 'reveal'];
export function normalizeCur(c) {
  if (!c || typeof c !== 'object' || !MODES[c.mode] || !findItem(c.mode, c.id)) return null;
  const int = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  const total = int(c.total, 1, 3600, 120);
  return {
    mode: c.mode, id: c.id, round: int(c.round, 1, 1e6, 1), describer: c.describer === 'B' ? 'B' : 'A',
    started: c.started === true, stage: STAGES.includes(c.stage) ? c.stage : 'ready',
    total, left: int(c.left, 0, total, total), shown: int(c.shown, 0, 100, 0),
  };
}

export const findItem = (mode, id) => MODES[mode].items.find(i => i.id === id);
