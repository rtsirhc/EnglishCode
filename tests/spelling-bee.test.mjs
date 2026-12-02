import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WORDS, drawWord, uniqueWords } from '../spelling-bee/src/data/words.js';

test('every word is drawn once before the list runs out', () => {
  const used = [];
  for (let word; (word = drawWord(DEFAULT_WORDS, used));) used.push(word);
  assert.equal(used.length, DEFAULT_WORDS.length);
  assert.equal(new Set(used.map(w => w.toLowerCase())).size, used.length);
  assert.ok(used.length >= 90);
});

test('duplicate entries are removed ignoring case and spacing', () => {
  assert.deepEqual(uniqueWords(['Cat', ' cat ', '', 'key  ring', 'key ring']), ['Cat', 'key ring']);
});
