import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BANKS, LEVEL_NAMES, drawWord, levelForRound, parseNames, splitByDifficulty, uniqueBanks, uniqueWords } from '../spelling-bee/src/data/words.js';

test('every word is drawn once, level by level, before the banks run out', () => {
  const used = [];
  for (let word; (word = drawWord(DEFAULT_BANKS, used, 0));) used.push(word);
  assert.equal(new Set(used.map(w => w.toLowerCase())).size, DEFAULT_BANKS.flat().length);
  assert.deepEqual(used.slice(0, DEFAULT_BANKS[0].length).sort(), [...DEFAULT_BANKS[0]].sort());
});

test('each level can serve a full class and rounds climb to the hardest bank', () => {
  assert.equal(DEFAULT_BANKS.length, LEVEL_NAMES.length);
  assert.ok(DEFAULT_BANKS.every(bank => bank.length >= 30));
  assert.deepEqual([1, 2, 5, 9].map(round => levelForRound(round, DEFAULT_BANKS)), [0, 1, 4, 4]);
});

test('an exhausted bank continues harder first, then easier', () => {
  assert.equal(drawWord([['a'], [], ['c']], [], 1), 'c');
  assert.equal(drawWord([['a'], [], ['c']], ['c'], 1), 'a');
  assert.equal(drawWord([['a'], []], ['a'], 1), null);
});

test('duplicates are removed inside and across banks', () => {
  assert.deepEqual(uniqueWords(['Cat', ' cat ', '', 'key  ring', 'key ring']), ['Cat', 'key ring']);
  assert.deepEqual(uniqueBanks([['Cat', 'dog'], ['cat', 'bird']]), [['Cat', 'dog'], ['bird']]);
});

test('a plain pack is spread by difficulty without losing words', () => {
  const banks = splitByDifficulty(['elephant', 'cat', 'table', 'restaurant', 'house', 'go']);
  assert.equal(banks.flat().length, 6);
  assert.equal(banks.flat()[0], 'go');
});

test('names are read one per line', () => {
  assert.deepEqual(parseNames('Ana\r\n\n  Luis  Paz \n'), ['Ana', 'Luis Paz']);
});
