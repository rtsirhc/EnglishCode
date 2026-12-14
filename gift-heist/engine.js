// Gift Heist — Pure Game State Machine (iOS 14.3 / ES2019 compatible, zero DOM deps)

import { LEVELS } from './bank.js';

export const STORAGE_KEY = 'englishcode:gift-heist:v1';
export const SPEAKING_BONUS = 50;

export const TEAM_PALETTE = [
  { name: 'Crimson', bg: '#c92a2a', light: '#fde8e8', ink: '#ffffff' },
  { name: 'Evergreen', bg: '#1b6e4e', light: '#e4f5ed', ink: '#ffffff' },
  { name: 'Sapphire', bg: '#246394', light: '#e3f1fc', ink: '#ffffff' },
  { name: 'Gold', bg: '#c98816', light: '#fdf3dc', ink: '#ffffff' },
  { name: 'Plum', bg: '#7b327d', light: '#f4e6f5', ink: '#ffffff' },
  { name: 'Teal', bg: '#13757a', light: '#e0f4f5', ink: '#ffffff' }
];

export const GIFT_PRESETS = {
  12: [
    { kind: 'jackpot', points: 300, label: 'New Year Jackpot!', sub: '+300 pts' },
    { kind: 'points', points: 200, label: 'Golden Ornament', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'Sleigh Delivery', sub: '+200 pts' },
    { kind: 'points', points: 150, label: 'Hot Cocoa Bonus', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Snowglobe Treasure', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Candy Cane Stash', sub: '+150 pts' },
    { kind: 'points', points: 100, label: 'Warm Scarf Gift', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Gingerbread Box', sub: '+100 pts' },
    { kind: 'steal', points: 100, label: 'Grinch Heist!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'swap', points: 0, label: 'White Elephant Swap!', sub: 'Swap total scores with any team (or pass)!' },
    { kind: 'share', points: 150, sharePoints: 50, label: 'Secret Santa!', sub: '+150 pts for you & +50 pts for an ally!' },
    { kind: 'coal', points: -100, label: 'Grinch Coal!', sub: '-100 pts!' }
  ],
  18: [
    { kind: 'jackpot', points: 300, label: 'New Year Jackpot!', sub: '+300 pts' },
    { kind: 'points', points: 200, label: 'Golden Ornament', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'Sleigh Delivery', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'Alpine Star', sub: '+200 pts' },
    { kind: 'points', points: 150, label: 'Hot Cocoa Bonus', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Snowglobe Treasure', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Candy Cane Stash', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Silver Bells', sub: '+150 pts' },
    { kind: 'points', points: 100, label: 'Warm Scarf Gift', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Gingerbread Box', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Winter Mittens', sub: '+100 pts' },
    { kind: 'steal', points: 100, label: 'Grinch Heist!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'steal', points: 100, label: 'Midnight Bandit!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'swap', points: 0, label: 'White Elephant Swap!', sub: 'Swap total scores with any team (or pass)!' },
    { kind: 'swap', points: 0, label: 'Holiday Switcheroo!', sub: 'Swap total scores with any team (or pass)!' },
    { kind: 'share', points: 150, sharePoints: 50, label: 'Secret Santa!', sub: '+150 pts for you & +50 pts for an ally!' },
    { kind: 'coal', points: -100, label: 'Grinch Coal!', sub: '-100 pts!' },
    { kind: 'coal', points: -100, label: 'Lump of Coal!', sub: '-100 pts!' }
  ],
  24: [
    { kind: 'jackpot', points: 300, label: 'New Year Jackpot!', sub: '+300 pts' },
    { kind: 'jackpot', points: 300, label: 'Midnight Fireworks!', sub: '+300 pts' },
    { kind: 'points', points: 200, label: 'Golden Ornament', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'Sleigh Delivery', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'Alpine Star', sub: '+200 pts' },
    { kind: 'points', points: 200, label: 'North Pole Express', sub: '+200 pts' },
    { kind: 'points', points: 150, label: 'Hot Cocoa Bonus', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Snowglobe Treasure', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Candy Cane Stash', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Silver Bells', sub: '+150 pts' },
    { kind: 'points', points: 150, label: 'Fireplace Feast', sub: '+150 pts' },
    { kind: 'points', points: 100, label: 'Warm Scarf Gift', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Gingerbread Box', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Winter Mittens', sub: '+100 pts' },
    { kind: 'points', points: 100, label: 'Snowman Kit', sub: '+100 pts' },
    { kind: 'steal', points: 100, label: 'Grinch Heist!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'steal', points: 100, label: 'Midnight Bandit!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'steal', points: 100, label: 'Chimney Raid!', sub: 'Steal 100 pts from any rival!' },
    { kind: 'swap', points: 0, label: 'White Elephant Swap!', sub: 'Swap total scores with any team (or pass)!' },
    { kind: 'swap', points: 0, label: 'Holiday Switcheroo!', sub: 'Swap total scores with any team (or pass)!' },
    { kind: 'share', points: 150, sharePoints: 50, label: 'Secret Santa!', sub: '+150 pts for you & +50 pts for an ally!' },
    { kind: 'share', points: 150, sharePoints: 50, label: 'Holiday Spirit!', sub: '+150 pts for you & +50 pts for an ally!' },
    { kind: 'coal', points: -100, label: 'Grinch Coal!', sub: '-100 pts!' },
    { kind: 'coal', points: -100, label: 'Lump of Coal!', sub: '-100 pts!' }
  ]
};

export function shuffle(list, rng) {
  var random = rng || Math.random;
  var arr = list.slice();
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(random() * (i + 1));
    var tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createInitialSettings() {
  return {
    level: 1,
    teamCount: 4,
    labelMode: 'Row', // 'Row' or 'Team'
    boardSize: 18,
    speakersPerTeam: 6,
    showLiteral: true, // Level 1 literal Spanish bridge toggle
    soundOn: true
  };
}

export function createGame(settings, rng) {
  var cfg = Object.assign({}, createInitialSettings(), settings || {});
  var levelId = LEVELS[cfg.level] ? cfg.level : 1;
  var boardSize = GIFT_PRESETS[cfg.boardSize] ? cfg.boardSize : 18;
  var teamCount = Math.max(2, Math.min(6, Number(cfg.teamCount) || 4));
  var speakersPerTeam = Math.max(2, Math.min(12, Number(cfg.speakersPerTeam) || 6));
  var labelMode = cfg.labelMode === 'Team' ? 'Team' : 'Row';

  var teams = [];
  for (var t = 0; t < teamCount; t++) {
    teams.push({
      id: t,
      name: labelMode + ' ' + (t + 1),
      score: 0,
      speaker: 1,
      spokenCount: 0,
      colorIndex: t % TEAM_PALETTE.length
    });
  }

  var levelBank = LEVELS[levelId];
  var pickedItems = shuffle(levelBank.items, rng).slice(0, boardSize);
  var pickedGifts = shuffle(GIFT_PRESETS[boardSize], rng);

  var colsPerRow = boardSize === 12 ? 4 : 6;
  var boxes = [];
  for (var i = 0; i < boardSize; i++) {
    var rowIdx = Math.floor(i / colsPerRow);
    boxes.push({
      number: i + 1,
      wrapVariant: (i + rowIdx * 2) % 6,
      itemId: pickedItems[i].id,
      gift: Object.assign({}, pickedGifts[i]),
      opened: false,
      openedBy: null,
      receivedBy: null,
      skipped: false
    });
  }

  return {
    version: 1,
    phase: 'board', // 'setup' | 'board' | 'challenge' | 'decision' | 'reveal' | 'podium'
    settings: {
      level: levelId,
      teamCount: teamCount,
      labelMode: labelMode,
      boardSize: boardSize,
      speakersPerTeam: speakersPerTeam,
      showLiteral: Boolean(cfg.showLiteral),
      soundOn: cfg.soundOn !== false
    },
    teams: teams,
    boxes: boxes,
    turnIndex: 0,
    roundCount: 1,
    sentencesSpoken: 0,
    activeBoxNumber: null,
    challenge: null, // { boxNumber, attemptingTeam, stealMode, hintShown, answerShown }
    decision: null,  // { boxNumber, winnerTeam, speakingBonusAwarded }
    reveal: null,    // { boxNumber, winnerTeam, receiverTeam, gift, targetNeeded, targetChosen, summary, deltaMap }
    lastBanner: null,
    history: []      // Undo snapshots (max 15)
  };
}

export function getItemById(levelId, itemId) {
  var bank = LEVELS[levelId] || LEVELS[1];
  for (var i = 0; i < bank.items.length; i++) {
    if (bank.items[i].id === itemId) return bank.items[i];
  }
  return bank.items[0];
}

export function getBox(state, boxNumber) {
  for (var i = 0; i < state.boxes.length; i++) {
    if (state.boxes[i].number === boxNumber) return state.boxes[i];
  }
  return null;
}

function pushUndo(state) {
  var snap = cloneState(state);
  snap.history = [];
  var nextHistory = (state.history || []).slice(-14);
  nextHistory.push(snap);
  return nextHistory;
}

export function selectBox(state, boxNumber) {
  if (state.phase !== 'board') return state;
  var box = getBox(state, boxNumber);
  if (!box || box.opened) return state;

  var next = cloneState(state);
  next.history = pushUndo(state);
  next.phase = 'challenge';
  next.activeBoxNumber = boxNumber;
  next.challenge = {
    boxNumber: boxNumber,
    attemptingTeam: state.turnIndex,
    stealMode: false,
    failedTeams: [],
    hintShown: false,
    answerShown: false
  };
  return next;
}

export function toggleHint(state) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  var next = cloneState(state);
  next.challenge.hintShown = !next.challenge.hintShown;
  return next;
}

export function revealAnswer(state) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  var next = cloneState(state);
  next.challenge.answerShown = true;
  return next;
}

export function startStealAttempt(state, stealingTeamId) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  if (stealingTeamId < 0 || stealingTeamId >= state.teams.length) return state;
  var next = cloneState(state);
  next.history = pushUndo(state);
  var prevTeam = next.challenge.attemptingTeam;
  if (next.challenge.failedTeams.indexOf(prevTeam) === -1) {
    next.challenge.failedTeams.push(prevTeam);
  }
  next.challenge.attemptingTeam = stealingTeamId;
  next.challenge.stealMode = true;
  return next;
}

export function enterStealPicker(state) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  var next = cloneState(state);
  next.history = pushUndo(state);
  var prevTeam = next.challenge.attemptingTeam;
  if (next.challenge.failedTeams.indexOf(prevTeam) === -1) {
    next.challenge.failedTeams.push(prevTeam);
  }
  next.challenge.stealMode = true;
  next.challenge.pickingStealer = true;
  return next;
}

export function chooseStealer(state, teamId) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  if (teamId < 0 || teamId >= state.teams.length) return state;
  var next = cloneState(state);
  next.challenge.attemptingTeam = teamId;
  next.challenge.pickingStealer = false;
  next.challenge.stealMode = true;
  return next;
}

export function markCorrect(state) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  var next = cloneState(state);
  next.history = pushUndo(state);

  var winnerTeam = next.challenge.attemptingTeam;
  next.teams[winnerTeam].score += SPEAKING_BONUS;
  next.teams[winnerTeam].spokenCount += 1;
  next.sentencesSpoken += 1;

  next.phase = 'decision';
  next.decision = {
    boxNumber: next.challenge.boxNumber,
    winnerTeam: winnerTeam,
    speakingBonusAwarded: SPEAKING_BONUS
  };
  return next;
}

export function passChallengeNoWinner(state) {
  if (state.phase !== 'challenge' || !state.challenge) return state;
  var next = cloneState(state);
  next.history = pushUndo(state);

  var box = getBox(next, next.challenge.boxNumber);
  if (box) {
    box.opened = true;
    box.skipped = true;
  }
  advanceTurnInPlace(next);
  next.phase = allBoxesOpened(next) ? 'podium' : 'board';
  next.activeBoxNumber = null;
  next.challenge = null;
  next.lastBanner = 'Box #' + box.number + ' closed. Next row is up!';
  return next;
}

export function chooseRecipient(state, receiverTeamId) {
  if (state.phase !== 'decision' || !state.decision) return state;
  if (receiverTeamId < 0 || receiverTeamId >= state.teams.length) return state;

  var next = cloneState(state);
  next.history = pushUndo(state);

  var box = getBox(next, next.decision.boxNumber);
  var gift = box.gift;
  var receiver = next.teams[receiverTeamId];
  var winnerTeam = next.decision.winnerTeam;
  var isKept = receiverTeamId === winnerTeam;

  var reveal = {
    boxNumber: box.number,
    winnerTeam: winnerTeam,
    receiverTeam: receiverTeamId,
    isKept: isKept,
    gift: Object.assign({}, gift),
    targetNeeded: false,
    targetChosen: null,
    summary: '',
    deltaMap: {}
  };

  if (gift.kind === 'points' || gift.kind === 'jackpot') {
    receiver.score += gift.points;
    reveal.deltaMap[receiverTeamId] = gift.points;
    reveal.summary = receiver.name + ' gets +' + gift.points + ' pts!';
  } else if (gift.kind === 'coal') {
    var before = receiver.score;
    receiver.score = Math.max(0, receiver.score + gift.points);
    var actualDelta = receiver.score - before;
    var coalNote = actualDelta === gift.points ? '(' + gift.points + ' pts)' : '(' + gift.points + ' pts, floored at 0)';
    reveal.deltaMap[receiverTeamId] = actualDelta;
    reveal.summary = isKept
      ? 'Ouch! ' + receiver.name + ' unwrapped Grinch Coal ' + coalNote + '!'
      : 'Plot twist! ' + next.teams[winnerTeam].name + ' gifted Grinch Coal to ' + receiver.name + ' ' + coalNote + '!';
  } else if (gift.kind === 'steal' || gift.kind === 'swap' || gift.kind === 'share') {
    reveal.targetNeeded = true;
    if (gift.kind === 'steal') {
      reveal.summary = receiver.name + ' chooses a rival to steal ' + gift.points + ' pts from!';
    } else if (gift.kind === 'swap') {
      reveal.summary = receiver.name + ' may swap total scores with any team — or pass!';
    } else if (gift.kind === 'share') {
      receiver.score += gift.points;
      reveal.deltaMap[receiverTeamId] = gift.points;
      reveal.summary = receiver.name + ' gets +' + gift.points + ' pts! Pick another team to gift +' + gift.sharePoints + ' pts!';
    }
  }

  box.opened = true;
  box.openedBy = winnerTeam;
  box.receivedBy = receiverTeamId;

  next.phase = 'reveal';
  next.reveal = reveal;
  next.decision = null;
  return next;
}

export function resolveRevealTarget(state, targetTeamId) {
  if (state.phase !== 'reveal' || !state.reveal || !state.reveal.targetNeeded) return state;

  var next = cloneState(state);
  next.history = pushUndo(state);

  var rev = next.reveal;
  var receiver = next.teams[rev.receiverTeam];
  var gift = rev.gift;

  // Allow passing on swap (targetTeamId === null)
  if (gift.kind === 'swap' && targetTeamId === null) {
    rev.targetNeeded = false;
    rev.targetChosen = null;
    rev.summary = receiver.name + ' kept their own score! No swap!';
    return next;
  }

  if (targetTeamId < 0 || targetTeamId >= next.teams.length || targetTeamId === rev.receiverTeam) {
    return state;
  }

  var target = next.teams[targetTeamId];

  if (gift.kind === 'steal') {
    var stolen = Math.min(target.score, gift.points);
    target.score -= stolen;
    receiver.score += stolen;
    rev.deltaMap[rev.receiverTeam] = stolen;
    rev.deltaMap[targetTeamId] = -stolen;
    rev.targetNeeded = false;
    rev.targetChosen = targetTeamId;
    rev.summary = stolen > 0
      ? receiver.name + ' stole ' + stolen + ' pts from ' + target.name + '!'
      : target.name + ' had 0 pts — nothing to steal! (+0 pts)';
  } else if (gift.kind === 'swap') {
    var tmp = receiver.score;
    receiver.score = target.score;
    target.score = tmp;
    rev.targetNeeded = false;
    rev.targetChosen = targetTeamId;
    rev.summary = receiver.name + ' and ' + target.name + ' SWAPPED SCORES!';
  } else if (gift.kind === 'share') {
    target.score += gift.sharePoints;
    rev.deltaMap[targetTeamId] = gift.sharePoints;
    rev.targetNeeded = false;
    rev.targetChosen = targetTeamId;
    rev.summary = receiver.name + ' (+' + gift.points + ') shared +' + gift.sharePoints + ' pts with ' + target.name + '!';
  }

  return next;
}

export function finishRevealTurn(state) {
  if (state.phase !== 'reveal' || !state.reveal) return state;
  if (state.reveal.targetNeeded) return state;

  var next = cloneState(state);
  next.history = pushUndo(state);

  var summary = next.reveal.summary;
  advanceTurnInPlace(next);
  next.activeBoxNumber = null;
  next.challenge = null;
  next.reveal = null;
  next.lastBanner = summary;
  next.phase = allBoxesOpened(next) ? 'podium' : 'board';
  return next;
}

function advanceTurnInPlace(state) {
  var current = state.teams[state.turnIndex];
  if (current) {
    current.speaker = (current.speaker % state.settings.speakersPerTeam) + 1;
  }
  state.turnIndex = (state.turnIndex + 1) % state.teams.length;
  if (state.turnIndex === 0) {
    state.roundCount += 1;
  }
}

export function setActiveTurn(state, teamId) {
  if (teamId < 0 || teamId >= state.teams.length) return state;
  var next = cloneState(state);
  next.turnIndex = teamId;
  return next;
}

export function adjustTeamScore(state, teamId, delta) {
  if (teamId < 0 || teamId >= state.teams.length) return state;
  var next = cloneState(state);
  next.history = pushUndo(state);
  next.teams[teamId].score = Math.max(0, next.teams[teamId].score + delta);
  return next;
}

export function goBack(state) {
  if (!state.history || state.history.length === 0) {
    return state;
  }
  var prev = cloneState(state.history[state.history.length - 1]);
  prev.history = state.history.slice(0, -1);
  return prev;
}

export function openPodium(state) {
  var next = cloneState(state);
  next.history = pushUndo(state);
  next.phase = 'podium';
  return next;
}

export function allBoxesOpened(state) {
  for (var i = 0; i < state.boxes.length; i++) {
    if (!state.boxes[i].opened) return false;
  }
  return true;
}

export function countRemainingBoxes(state) {
  var count = 0;
  for (var i = 0; i < state.boxes.length; i++) {
    if (!state.boxes[i].opened) count++;
  }
  return count;
}

export function countHiddenSpecials(state) {
  var counts = { jackpot: 0, steal: 0, swap: 0, share: 0, coal: 0, points: 0 };
  for (var i = 0; i < state.boxes.length; i++) {
    var b = state.boxes[i];
    if (!b.opened && b.gift && counts[b.gift.kind] != null) {
      counts[b.gift.kind] += 1;
    }
  }
  return counts;
}

export function getStandings(state) {
  var ranked = state.teams.slice().sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return b.spokenCount - a.spokenCount;
  });
  var place = 1;
  return ranked.map(function (team, idx) {
    if (idx > 0 && team.score < ranked[idx - 1].score) {
      place = idx + 1;
    }
    return Object.assign({}, team, { place: place });
  });
}

export function saveState(state, storage) {
  try {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    store.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadState(storage) {
  try {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return null;
    var raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.teams) || !Array.isArray(parsed.boxes)) {
      return null;
    }
    if (parsed.teams.length < 2 || parsed.boxes.length < 1) return null;
    return parsed;
  } catch (e) {
    return null;
  }
}

export function clearState(storage) {
  try {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    store.removeItem(STORAGE_KEY);
    return true;
  } catch (e) {
    return false;
  }
}
