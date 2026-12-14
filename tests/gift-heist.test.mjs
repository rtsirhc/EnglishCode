import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../gift-heist/bank.js';
import {
  SPEAKING_BONUS,
  GIFT_PRESETS,
  createGame,
  getBox,
  selectBox,
  toggleHint,
  revealAnswer,
  enterStealPicker,
  chooseStealer,
  markCorrect,
  passChallengeNoWinner,
  chooseRecipient,
  resolveRevealTarget,
  finishRevealTurn,
  adjustTeamScore,
  goBack,
  openPodium,
  getStandings,
  saveState,
  loadState,
  clearState
} from '../gift-heist/engine.js';

function deterministicRng() {
  let seed = 42;
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

test('bank has 28 unique, well-formed single-answer challenges for each of the 3 levels', () => {
  for (const levelId of [1, 2, 3]) {
    const level = LEVELS[levelId];
    assert.ok(level, `Level ${levelId} exists`);
    assert.equal(level.items.length, 28, `Level ${levelId} has 28 items`);
    const ids = new Set(level.items.map((it) => it.id));
    assert.equal(ids.size, 28, `Level ${levelId} IDs are unique`);

    for (const item of level.items) {
      assert.ok(item.answer && item.answer.length > 8, `${item.id} has full sentence answer`);
      assert.ok(item.hint && item.hint.length > 5, `${item.id} has hint`);
      assert.ok(item.scene, `${item.id} has scene illustration`);
      if (item.type === 'fill') {
        assert.ok(item.prompt.includes('___'), `${item.id} fill has blank`);
        assert.equal(item.choices.length, 3, `${item.id} fill has 3 choices`);
        assert.ok(item.choices.includes(item.highlight), `${item.id} highlight is one of choices`);
      } else if (item.type === 'fix') {
        assert.ok(item.prompt.includes(item.wrongWord), `${item.id} fix wrongWord appears in prompt`);
        assert.notEqual(item.prompt, item.answer, `${item.id} fix changes sentence`);
      } else if (item.type === 'swap') {
        assert.ok(item.clue && item.clue.includes('_'), `${item.id} swap has letter clue`);
        assert.ok(item.answer.toLowerCase().includes(item.highlight.toLowerCase()), `${item.id} swap highlight in answer`);
      } else if (item.type === 'scramble') {
        assert.ok(Array.isArray(item.tokens) && item.tokens.length >= 5, `${item.id} scramble has tokens`);
      }
      if (levelId === 1) {
        assert.ok(item.literal && item.literal.length > 5, `${item.id} L1 has literal Spanish bridge`);
      }
    }
  }
});

test('createGame builds balanced gift decks with unique challenges for 12, 18, and 24 boxes', () => {
  for (const boardSize of [12, 18, 24]) {
    const g = createGame({ level: 2, teamCount: 4, boardSize, labelMode: 'Row' }, deterministicRng());
    assert.equal(g.boxes.length, boardSize);
    assert.equal(g.teams.length, 4);
    assert.equal(g.teams[0].name, 'Row 1');
    assert.equal(new Set(g.boxes.map((b) => b.itemId)).size, boardSize, 'no duplicate items');
    assert.equal(GIFT_PRESETS[boardSize].length, boardSize);
  }
});

test('full speaking, Keep-or-Give, special cards, and Undo flow', () => {
  let g = createGame({ level: 1, teamCount: 4, boardSize: 12 }, deterministicRng());

  // Force known gifts on boxes 1..5 to deterministically exercise every gift kind
  g.boxes[0].gift = { kind: 'points', points: 150, label: 'Bonus', sub: '+150' };
  g.boxes[1].gift = { kind: 'coal', points: -100, label: 'Coal', sub: '-100' };
  g.boxes[2].gift = { kind: 'steal', points: 100, label: 'Steal', sub: 'Steal 100' };
  g.boxes[3].gift = { kind: 'swap', points: 0, label: 'Swap', sub: 'Swap' };
  g.boxes[4].gift = { kind: 'share', points: 150, sharePoints: 50, label: 'Share', sub: '+150/+50' };

  // Turn 1: Row 1 picks box 1, toggles hint, reveals answer, speaks correctly, KEEPS it
  g = selectBox(g, 1);
  assert.equal(g.phase, 'challenge');
  g = toggleHint(g);
  assert.equal(g.challenge.hintShown, true);
  g = revealAnswer(g);
  assert.equal(g.challenge.answerShown, true);

  // Test Back to Wall works cleanly without opening box
  const backToBoard = goBack(g);
  assert.equal(backToBoard.phase, 'board');
  assert.equal(getBox(backToBoard, 1).opened, false);

  // Mark correct -> +50 speaking bonus & decision phase
  g = markCorrect(g);
  assert.equal(g.phase, 'decision');
  assert.equal(g.teams[0].score, SPEAKING_BONUS);
  assert.equal(g.sentencesSpoken, 1);

  // Keep box 1 -> +150 pts => total 200
  g = chooseRecipient(g, 0);
  assert.equal(g.phase, 'reveal');
  assert.equal(g.teams[0].score, 200);
  g = finishRevealTurn(g);
  assert.equal(g.phase, 'board');
  assert.equal(g.turnIndex, 1);
  assert.equal(g.teams[0].speaker, 2);

  // Turn 2: Row 2 picks box 2 (Coal), nails English (+50), GIFTS it to Row 1!
  g = selectBox(g, 2);
  g = markCorrect(g);
  assert.equal(g.teams[1].score, 50);
  g = chooseRecipient(g, 0); // Give coal to Row 1 (200 -> 100)
  assert.equal(g.teams[0].score, 100);
  g = finishRevealTurn(g);
  assert.equal(g.turnIndex, 2);

  // Turn 3: Row 3 misses -> Row 4 steals the speaking challenge -> wins box 3 (Steal) -> steals 100 from Row 1!
  g = selectBox(g, 3);
  g = enterStealPicker(g);
  g = chooseStealer(g, 3);
  assert.equal(g.challenge.attemptingTeam, 3);
  g = markCorrect(g);
  assert.equal(g.teams[3].score, 50);
  g = chooseRecipient(g, 3); // Keep Steal card
  assert.equal(g.reveal.targetNeeded, true);
  g = resolveRevealTarget(g, 0); // Steal 100 from Row 1 (100 -> 0, Row 4: 50 -> 150)
  assert.equal(g.teams[0].score, 0);
  assert.equal(g.teams[3].score, 150);
  assert.equal(g.reveal.targetNeeded, false);
  g = finishRevealTurn(g);

  // Turn 4: Row 4 gets Swap (box 4), keeps it, and chooses to PASS swap
  g = selectBox(g, 4);
  g = markCorrect(g); // Row 4: 150 -> 200
  g = chooseRecipient(g, 3);
  assert.equal(g.reveal.targetNeeded, true);
  g = resolveRevealTarget(g, null); // pass
  assert.equal(g.teams[3].score, 200);
  assert.equal(g.reveal.targetNeeded, false);
  g = finishRevealTurn(g);

  // Turn 5: Row 1 gets Secret Santa (box 5), keeps it (+150 -> 200) and shares +50 with Row 2 (50 -> 100)
  g = selectBox(g, 5);
  g = markCorrect(g); // Row 1: 0 -> 50
  g = chooseRecipient(g, 0); // +150 -> 200
  assert.equal(g.teams[0].score, 200);
  g = resolveRevealTarget(g, 1); // Row 2: 50 -> 100
  assert.equal(g.teams[1].score, 100);
  g = finishRevealTurn(g);

  // Check podium standings & skip box
  g = selectBox(g, 6);
  g = passChallengeNoWinner(g);
  assert.equal(getBox(g, 6).opened, true);
  assert.equal(getBox(g, 6).skipped, true);

  // Manual score floor at 0
  g = adjustTeamScore(g, 2, -500);
  assert.equal(g.teams[2].score, 0);

  g = openPodium(g);
  assert.equal(g.phase, 'podium');
  const standings = getStandings(g);
  assert.equal(standings[0].score, 200);
  assert.equal(standings[1].score, 200);
  assert.equal(standings[1].place, 1, 'tied top score shares 1st place');
});

test('localStorage persistence saves, loads, clears, and ignores corrupt data', () => {
  const mem = new Map();
  const mockStore = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k)
  };

  const g = createGame({ level: 3, teamCount: 3, boardSize: 12 }, deterministicRng());
  assert.equal(saveState(g, mockStore), true);
  const loaded = loadState(mockStore);
  assert.equal(loaded.settings.level, 3);
  assert.equal(loaded.teams.length, 3);

  mockStore.setItem('englishcode:gift-heist:v1', '{broken json');
  assert.equal(loadState(mockStore), null);

  clearState(mockStore);
  assert.equal(loadState(mockStore), null);
});
