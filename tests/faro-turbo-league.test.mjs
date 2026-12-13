import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADE_BANKS, pickQuestion } from '../faro-turbo-league/src/questions.js';
import { TEAMS, POWERS, MODES } from '../faro-turbo-league/src/sync.js';

test('Faro Turbo League grade banks have valid single-answer questions and 1st grade literal translations', () => {
  for (const grade of [1, 2, 3]) {
    const bank = GRADE_BANKS[grade];
    assert.ok(bank && bank.questions.length >= 12, `Grade ${grade} should have at least 12 questions`);
    for (const q of bank.questions) {
      assert.ok(q.prompt && q.explain, 'Question needs prompt and explanation');
      assert.equal(q.options.length, 3, 'Each question must have 3 clean options');
      assert.equal(new Set(q.options).size, 3, `Duplicate options in: ${q.prompt}`);
      assert.ok(q.answer >= 0 && q.answer < 3, 'Valid answer index');
      if (grade === 1) {
        assert.ok(q.literal && q.literal.length > 4, `1st grade question needs literal Spanish translation: ${q.prompt}`);
      }
    }
  }
});

test('pickQuestion cycles every question in a grade bank before repeating', () => {
  const used = new Set();
  const total = GRADE_BANKS[2].questions.length;
  const seen = new Set();
  for (let i = 0; i < total; i++) {
    const q = pickQuestion(2, used);
    seen.add(q.index);
  }
  assert.equal(seen.size, total, 'Every question should appear once before cycling');
  const next = pickQuestion(2, used);
  assert.ok(next.index >= 0 && next.index < total);
});

test('Faro Turbo League defines 4 teams, 3 modes, and all 5 Engineer powers', () => {
  assert.equal(TEAMS.length, 4);
  assert.equal(MODES.length, 3);
  assert.deepEqual(
    MODES.map((m) => m.id),
    ['race', 'soccer', 'crown']
  );
  for (const id of ['boost', 'freeze', 'reverse', 'shield', 'shockwave']) {
    assert.ok(POWERS[id], `Missing power ${id}`);
  }
});
