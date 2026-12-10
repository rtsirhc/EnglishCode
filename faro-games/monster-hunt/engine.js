// Monster Hide & Seek — pure game logic (no DOM). Class vs teacher.
import { MONSTERS } from '../ingles-shared/monsters.js';

export const N = 12;                       // teacher town: 12 × 12
export const COLS = 'ABCDEFGHIJKL';
export const STUDENT_CELLS = 16;           // each student: 4 × 4 grid with one 2-square monster
export const SIZES = { 4: [2, 2, 3, 3], 5: [2, 2, 3, 3, 4], 6: [2, 2, 2, 3, 3, 4] };
// Monte Carlo estimate of the class's chance (teacher always needs all 16 squares; see tests/monster-hunt.test.mjs).
export const CHANCE = { '4-2': 50, '5-2': 40, '6-2': 30, '4-3': 85, '5-3': 85, '6-3': 75 };

export const cellName = (r, c) => `${COLS[c]}${r + 1}`;
export const studentCellName = i => `${'ABCD'[i % 4]}${Math.floor(i / 4) + 1}`;

function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Straight monsters, never touching each other (not even diagonally), so footprints stay readable.
export function placeMonsters(sizes, rng = Math.random) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const taken = new Set(), out = [];
    const near = (r, c) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (taken.has((r + a) * N + c + b)) return true; return false; };
    let ok = true;
    for (const size of sizes) {
      let placed = false;
      for (let t = 0; t < 300 && !placed; t++) {
        const h = rng() < .5, r = Math.floor(rng() * (h ? N : N - size + 1)), c = Math.floor(rng() * (h ? N - size + 1 : N));
        const cells = Array.from({ length: size }, (_, k) => h ? [r, c + k] : [r + k, c]);
        if (cells.some(([y, x]) => near(y, x))) continue;
        cells.forEach(([y, x]) => taken.add(y * N + x));
        out.push({ cells, horizontal: h });
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return out;
  }
  throw new Error('Could not place monsters');
}

export function newGame({ monsters = 4, classShots = 2, rng = Math.random } = {}) {
  const sizes = SIZES[monsters] || SIZES[4];
  const looks = shuffle(MONSTERS.map(m => m.id), rng);
  const placed = placeMonsters(shuffle([...sizes], rng), rng).map((m, i) => ({ ...m, id: looks[i % looks.length], found: false }));
  return {
    v: 1, monsters: placed, classShots, shotsLeft: classShots, phase: 'class', over: null,
    shots: [],                                         // class shots: {r, c, hit, monster}
    deck: shuffle(Array.from({ length: STUDENT_CELLS }, (_, i) => i), rng),
    teacher: [],                                       // teacher shots: student cell indexes
    turn: 1,
  };
}

export const monsterAt = (g, r, c) => g.monsters.findIndex(m => m.cells.some(([y, x]) => y === r && x === c));
export const isShot = (g, r, c) => g.shots.some(s => s.r === r && s.c === c);

// Footprints: monster squares of NOT-yet-found monsters in the 8 squares around a miss.
export function footprints(g, r, c) {
  let n = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    if (!a && !b) continue;
    const i = monsterAt(g, r + a, c + b);
    if (i >= 0 && !g.monsters[i].found) n++;
  }
  return n;
}

const clone = g => JSON.parse(JSON.stringify(g));

// Class fires at (r, c). Returns {game, result} without mutating the input (easy undo).
export function classFire(game, r, c) {
  if (game.over || game.phase !== 'class') return { game, result: 'not-your-turn' };
  if (r < 0 || c < 0 || r >= N || c >= N || isShot(game, r, c)) return { game, result: 'invalid' };
  const g = clone(game);
  const i = monsterAt(g, r, c);
  const found = i >= 0 && g.monsters[i].found;            // already-revealed square: free, does not spend a shot
  if (found) return { game, result: 'invalid' };
  g.shots.push({ r, c, hit: i >= 0, monster: i });
  let result = 'miss';
  if (i >= 0) { g.monsters[i].found = true; result = 'found'; }
  if (g.monsters.every(m => m.found)) { g.over = 'class'; return { game: g, result: 'win' }; }
  g.shotsLeft -= 1;
  if (g.shotsLeft <= 0) g.phase = 'teacher';
  return { game: g, result };
}

// Teacher's random shot at the students' 4 × 4 grids.
export function teacherFire(game) {
  if (game.over || game.phase !== 'teacher') return { game, cell: null };
  const g = clone(game);
  const cell = g.deck[g.teacher.length];
  g.teacher.push(cell);
  if (g.teacher.length >= STUDENT_CELLS) g.over = 'teacher';   // every square hit: every monster is caught
  else { g.phase = 'class'; g.shotsLeft = g.classShots; g.turn += 1; }
  return { game: g, cell };
}

// Teacher may end early when nobody is standing.
export function nobodyStanding(game) { const g = clone(game); g.over = 'teacher'; return g; }

export function valid(g) {
  return g && g.v === 1 && Array.isArray(g.monsters) && g.monsters.length >= 4 && Array.isArray(g.shots) && Array.isArray(g.deck) && g.deck.length === STUDENT_CELLS && Array.isArray(g.teacher);
}
