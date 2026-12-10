import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, classFire, teacherFire, footprints, placeMonsters, SIZES, N, STUDENT_CELLS, valid } from '../faro-games/monster-hunt/engine.js';
import { TERRAIN, PLACES } from '../faro-games/monster-hunt/map.js';
import { MODES, freshState, pickNext, startRound, normalize } from '../faro-games/sketch-artists/engine.js';

function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

test('the town map is 12 × 12 and every place sits on a distinct non-road square', () => {
  assert.equal(TERRAIN.length, N);
  assert.ok(TERRAIN.every(row => row.length === N));
  const seen = new Set();
  for (const [, name, r, c] of PLACES) {
    assert.ok(r >= 0 && r < N && c >= 0 && c < N, name);
    assert.ok(!['r', 'b'].includes(TERRAIN[r][c]), name + ' is on a road');
    assert.ok(!seen.has(r * N + c), name + ' shares a square'); seen.add(r * N + c);
  }
});

test('monsters are straight, inside the map and never touch', () => {
  for (let s = 1; s < 200; s++) {
    const ms = placeMonsters(SIZES[6], seeded(s));
    const owner = new Map();
    ms.forEach((m, i) => m.cells.forEach(([r, c]) => { assert.ok(r >= 0 && r < N && c >= 0 && c < N); owner.set(r * N + c, i); }));
    ms.forEach((m, i) => m.cells.forEach(([r, c]) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const o = owner.get((r + a) * N + c + b); assert.ok(o === undefined || o === i); }
    }));
  }
});

test('turns alternate: class shots, then one random teacher square; teacher wins only after all 16', () => {
  let g = newGame({ monsters: 4, classShots: 2, rng: seeded(7) });
  assert.ok(valid(g));
  const empty = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!g.monsters.some(m => m.cells.some(([y, x]) => y === r && x === c))) empty.push([r, c]);
  const teacherCells = new Set();
  let k = 0;
  while (!g.over) {
    if (g.phase === 'class') {
      const before = g;
      const [r, c] = empty[k++];
      const out = classFire(g, r, c);
      assert.equal(out.result, 'miss');
      assert.notEqual(out.game, before, 'class fire must not mutate the previous state');
      assert.equal(classFire(out.game, r, c).result, out.game.phase === 'class' ? 'invalid' : 'not-your-turn');
      g = out.game;
    } else {
      const out = teacherFire(g); teacherCells.add(out.cell); g = out.game;
    }
  }
  assert.equal(g.over, 'teacher');
  assert.equal(teacherCells.size, STUDENT_CELLS);
  assert.equal(g.shots.length, 2 * STUDENT_CELLS);
});

test('one hit reveals the whole monster and finding all monsters wins for the class', () => {
  let g = newGame({ monsters: 5, classShots: 3, rng: seeded(11) });
  const targets = g.monsters.map(m => m.cells.at(-1));
  for (const [r, c] of targets) {
    if (g.phase === 'teacher') g = teacherFire(g).game;
    const out = classFire(g, r, c);
    assert.ok(['found', 'win'].includes(out.result));
    g = out.game;
  }
  assert.equal(g.over, 'class');
  assert.ok(g.monsters.every(m => m.found));
});

test('footprints count only squares of monsters not found yet', () => {
  let g = newGame({ monsters: 4, classShots: 2, rng: seeded(3) });
  const m = g.monsters[0], [r, c] = m.cells[0];
  const [nr, nc] = m.horizontal ? [r > 0 ? r - 1 : r + 1, c] : [r, c > 0 ? c - 1 : c + 1];
  const before = footprints(g, nr, nc);
  assert.ok(before >= 1);
  g = classFire(g, r, c).game;
  assert.equal(footprints(g, nr, nc), 0, 'the only nearby monster is found, so no footprints remain');
});

test('Sketch Artists cycles through every picture before repeating and alternates describers', () => {
  for (const mode of Object.keys(MODES)) {
    const s = freshState(), seen = new Set(), describers = [];
    for (let i = 0; i < MODES[mode].items.length; i++) { const it = pickNext(s, mode, seeded(i + 2)); seen.add(it.id); describers.push(startRound(s, mode, it).describer); }
    assert.equal(seen.size, MODES[mode].items.length, mode);
    assert.deepEqual(describers.slice(0, 4), ['A', 'B', 'A', 'B']);
    const last = s.used[mode].at(-1);
    assert.notEqual(pickNext(s, mode, () => 0.99).id, last);
    assert.ok(MODES[mode].items.every(it => MODES[mode].checks(it).length >= 3), mode + ' needs at least 3 checks');
  }
  assert.deepEqual(normalize({ mode: 'nope', time: 7, used: { comics: ['ice-cream', 'fake'] } }).used.comics, ['ice-cream']);
});

test('Sketch Artists keeps the round in progress through a reload', async () => {
  const { normalize } = await import('../faro-games/sketch-artists/engine.js');
  const s = normalize({ mode: 'comics', cur: { mode: 'comics', id: 'shark', round: 3, describer: 'B', started: true, stage: 'describe', total: 120, left: 47, shown: 0 } });
  assert.deepEqual(s.cur, { mode: 'comics', id: 'shark', round: 3, describer: 'B', started: true, stage: 'describe', total: 120, left: 47, shown: 0 });
  assert.equal(normalize({ cur: { mode: 'comics', id: 'nope' } }).cur, null);
  assert.equal(normalize({ cur: { mode: 'monsters', id: 'zib', stage: 'weird', left: 999, total: 60 } }).cur.stage, 'ready');
  assert.equal(normalize({ cur: { mode: 'monsters', id: 'zib', left: 999, total: 60 } }).cur.left, 60);
});
