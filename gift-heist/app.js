// Gift Heist — Interactive Classroom Controller (iOS 14.3 / ES2019 safe)

import { LEVELS, TYPE_META } from './bank.js';
import { giftBoxSvg, sceneSvg, outcomeSvg } from './art.js';
import {
  TEAM_PALETTE,
  SPEAKING_BONUS,
  createInitialSettings,
  createGame,
  getItemById,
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
  setActiveTurn,
  adjustTeamScore,
  goBack,
  openPodium,
  countRemainingBoxes,
  countHiddenSpecials,
  getStandings,
  saveState,
  loadState,
  clearState
} from './engine.js';
import {
  setSoundEnabled,
  playPick,
  playCorrect,
  playStealAlert,
  playGiftOutcome,
  playPodium
} from './audio.js';

var appEl = document.getElementById('app');
var metaEl = document.getElementById('topbar-meta');
var btnHome = document.getElementById('btn-home');
var btnBack = document.getElementById('btn-back');
var btnPodium = document.getElementById('btn-podium');
var btnReset = document.getElementById('btn-reset');
var btnSound = document.getElementById('btn-sound');
var btnFs = document.getElementById('btn-fs');
var modalBackdrop = document.getElementById('modal-backdrop');
var modalCancel = document.getElementById('modal-cancel');
var modalConfirm = document.getElementById('modal-confirm');
var fxCanvas = document.getElementById('fx-canvas');

var draftSettings = createInitialSettings();
var state = null;
var viewingSetup = true;
var scoreEditMode = false;
var lastRenderedKey = '';

var SOUND_ON_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9.5 9.5 0 0 1 0 14"/></svg>';
var SOUND_OFF_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

// Hide fullscreen button on devices without Fullscreen API (e.g., iPhone Safari iOS 14.3)
if (!document.documentElement.requestFullscreen) {
  btnFs.hidden = true;
}

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPromptHtml(item) {
  if (item.type === 'fill') {
    var parts = item.prompt.split('___');
    if (parts.length === 2) {
      return esc(parts[0]) + '<span class="blank-slot">?</span>' + esc(parts[1]);
    }
    return esc(item.prompt);
  }
  if (item.type === 'fix' && item.wrongWord) {
    var idx = item.prompt.indexOf(item.wrongWord);
    if (idx !== -1) {
      var before = item.prompt.slice(0, idx);
      var after = item.prompt.slice(idx + item.wrongWord.length);
      return esc(before) + '<span class="error-mark">' + esc(item.wrongWord) + '</span>' + esc(after);
    }
  }
  if (item.type === 'swap') {
    var s = esc(item.prompt);
    return s.replace(/\[([^\]]+)\]/g, '<span class="clue-target">$1</span>');
  }
  return esc(item.prompt || '');
}

function formatAnswerHtml(item) {
  var ans = item.answer || '';
  var hl = item.highlight || '';
  if (hl && hl !== ans) {
    var idx = ans.toLowerCase().indexOf(hl.toLowerCase());
    if (idx !== -1) {
      return (
        esc(ans.slice(0, idx)) +
        '<mark>' + esc(ans.slice(idx, idx + hl.length)) + '</mark>' +
        esc(ans.slice(idx + hl.length))
      );
    }
  }
  return esc(ans);
}

// ==================== LIGHTWEIGHT CELEBRATION CONFETTI / FIREWORKS ====================
var particles = [];
var fxRunning = false;
var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function burstCelebration(palette, count) {
  if (reducedMotion || !fxCanvas) return;
  var w = (fxCanvas.width = window.innerWidth);
  var h = (fxCanvas.height = window.innerHeight);
  var colors = palette || ['#f4c14b', '#c92a2a', '#2c8c67', '#fbf6ea', '#4ea8de'];
  var total = count || 55;
  for (var i = 0; i < total; i++) {
    var angle = Math.random() * Math.PI * 2;
    var speed = 2.5 + Math.random() * 6.5;
    particles.push({
      x: w * (0.25 + Math.random() * 0.5),
      y: h * (0.22 + Math.random() * 0.22),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      size: 6 + Math.random() * 7,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 14,
      color: colors[i % colors.length],
      life: 1
    });
  }
  if (!fxRunning) {
    fxRunning = true;
    requestAnimationFrame(tickFx);
  }
}

function tickFx() {
  if (!fxCanvas) return;
  var ctx = fxCanvas.getContext('2d');
  ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.16;
    p.rot += p.vrot;
    p.life -= 0.015;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
    ctx.restore();
  }
  if (particles.length > 0) {
    requestAnimationFrame(tickFx);
  } else {
    fxRunning = false;
    ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
  }
}

// ==================== STATE UPDATES ====================
function commitState(nextState) {
  state = nextState;
  saveState(state);
  render();
}

function renderTopbar() {
  var inGame = Boolean(state) && !viewingSetup;
  btnReset.hidden = !state;
  btnPodium.hidden = !inGame || state.phase === 'podium';

  var canGoBack = inGame && state.history && state.history.length > 0;
  btnBack.hidden = !canGoBack;

  var soundOn = state ? state.settings.soundOn : draftSettings.soundOn;
  btnSound.innerHTML = soundOn ? SOUND_ON_SVG : SOUND_OFF_SVG;
  btnSound.setAttribute('aria-pressed', String(soundOn));

  if (!inGame) {
    metaEl.innerHTML = '<span class="meta-pill gold">3 Grade Levels · No Phones · Teacher Paced</span>';
    return;
  }

  var level = LEVELS[state.settings.level];
  var remaining = countRemainingBoxes(state);
  metaEl.innerHTML =
    '<span class="meta-pill gold">' + esc(level.grade) + '</span>' +
    '<span class="meta-pill">' + remaining + ' / ' + state.boxes.length + ' Gifts Left</span>' +
    '<span class="meta-pill">' + state.sentencesSpoken + ' Spoken</span>';
}

function getHighlightedTeamId() {
  if (!state || state.phase === 'podium') return -1;
  if (state.phase === 'challenge' && state.challenge) return state.challenge.attemptingTeam;
  if (state.phase === 'decision' && state.decision) return state.decision.winnerTeam;
  if (state.phase === 'reveal' && state.reveal) return state.reveal.receiverTeam;
  return state.turnIndex;
}

function getActivePillText() {
  if (!state) return 'Up Next';
  if (state.phase === 'challenge' && state.challenge && state.challenge.stealMode) return 'Stealing!';
  if (state.phase === 'challenge') return 'Speaking';
  if (state.phase === 'decision') return 'Deciding';
  if (state.phase === 'reveal') return 'Opening';
  return 'Up Next';
}

function renderScoreboardHtml() {
  var colsClass = 'cols-' + state.teams.length;
  var activeId = getHighlightedTeamId();
  var activePill = getActivePillText();
  var html = '<section class="scoreboard ' + colsClass + '" aria-label="Team Scores">';
  for (var i = 0; i < state.teams.length; i++) {
    var team = state.teams[i];
    var pal = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
    var isActive = i === activeId;
    html +=
      '<div class="team-card' + (isActive ? ' active' : '') + '" data-action="set-turn" data-team="' + team.id + '" role="button" tabindex="0" aria-label="' + esc(team.name) + ' score ' + team.score + '">' +
        '<div class="team-card-top">' +
          '<span class="team-badge" style="background:' + pal.bg + '">' + esc(team.name) + '</span>' +
          (isActive ? '<span class="turn-pill">' + esc(activePill) + '</span>' : '<span class="team-speaker">Spoken: ' + team.spokenCount + '</span>') +
        '</div>' +
        '<div class="team-score-row">' +
          '<span class="team-score">' + team.score + '</span>' +
          '<span class="team-speaker">Speaker #' + team.speaker + '</span>' +
        '</div>' +
        (scoreEditMode
          ? '<div class="team-adjust-row">' +
              '<button type="button" class="micro-btn" data-action="adjust-score" data-team="' + team.id + '" data-delta="-50">-50</button>' +
              '<button type="button" class="micro-btn" data-action="adjust-score" data-team="' + team.id + '" data-delta="50">+50</button>' +
              '<button type="button" class="micro-btn" data-action="adjust-score" data-team="' + team.id + '" data-delta="100">+100</button>' +
            '</div>'
          : '') +
      '</div>';
  }
  html += '</section>';
  return html;
}

// ==================== SCREENS ====================
function renderSetupScreen() {
  var resumeHtml = '';
  if (state) {
    var lvl = LEVELS[state.settings.level];
    var left = countRemainingBoxes(state);
    resumeHtml =
      '<div class="resume-banner">' +
        '<div class="resume-banner-info">' +
          'Saved match in progress: <span>' + esc(lvl.grade) + '</span> · ' +
          state.teams.length + ' ' + esc(state.settings.labelMode) + 's · ' + left + ' gifts left' +
        '</div>' +
        '<button type="button" class="btn btn-gold" data-action="resume">Continue Match →</button>' +
      '</div>';
  }

  var levelCards = '';
  var ids = [1, 2, 3];
  for (var i = 0; i < ids.length; i++) {
    var lv = LEVELS[ids[i]];
    var sel = draftSettings.level === lv.id;
    levelCards +=
      '<button type="button" class="level-card' + (sel ? ' selected' : '') + '" data-action="pick-level" data-level="' + lv.id + '" aria-pressed="' + sel + '">' +
        '<span class="level-check" aria-hidden="true">✓</span>' +
        '<span class="level-tag" style="background:' + lv.accent + '">' + esc(lv.cefr) + ' · ' + esc(lv.name) + '</span>' +
        '<h2>' + esc(lv.grade) + '</h2>' +
        '<p>' + esc(lv.focus) + '</p>' +
      '</button>';
  }

  var teamBtns = '';
  for (var t = 2; t <= 6; t++) {
    teamBtns += '<button type="button" class="seg-btn" data-action="set-teams" data-val="' + t + '" aria-pressed="' + (draftSettings.teamCount === t) + '">' + t + '</button>';
  }

  var labelBtns =
    '<button type="button" class="seg-btn" data-action="set-label" data-val="Row" aria-pressed="' + (draftSettings.labelMode === 'Row') + '">Rows</button>' +
    '<button type="button" class="seg-btn" data-action="set-label" data-val="Team" aria-pressed="' + (draftSettings.labelMode === 'Team') + '">Teams</button>';

  var sizes = [
    { n: 12, label: '12 · Quick' },
    { n: 18, label: '18 · Classic' },
    { n: 24, label: '24 · Party' }
  ];
  var sizeBtns = '';
  for (var s = 0; s < sizes.length; s++) {
    sizeBtns += '<button type="button" class="seg-btn" data-action="set-size" data-val="' + sizes[s].n + '" aria-pressed="' + (draftSettings.boardSize === sizes[s].n) + '">' + sizes[s].label + '</button>';
  }

  var speakersOpts = [4, 5, 6, 8];
  var spkBtns = '';
  for (var k = 0; k < speakersOpts.length; k++) {
    spkBtns += '<button type="button" class="seg-btn" data-action="set-speakers" data-val="' + speakersOpts[k] + '" aria-pressed="' + (draftSettings.speakersPerTeam === speakersOpts[k]) + '">#' + speakersOpts[k] + '</button>';
  }

  var literalToggleHtml = draftSettings.level === 1
    ? '<div class="config-group" style="grid-column:1 / -1;border-top:2px solid var(--pine-line);padding-top:12px;">' +
        '<label>Level 1 Visual Support</label>' +
        '<div class="seg-group">' +
          '<button type="button" class="seg-btn" data-action="set-literal" data-val="1" aria-pressed="' + draftSettings.showLiteral + '">Show Literal Spanish Bridge</button>' +
          '<button type="button" class="seg-btn" data-action="set-literal" data-val="0" aria-pressed="' + (!draftSettings.showLiteral) + '">English Only (Hint on Demand)</button>' +
        '</div>' +
      '</div>'
    : '';

  appEl.innerHTML =
    '<div class="screen">' +
      resumeHtml +
      '<section class="setup-hero">' +
        '<div class="setup-hero-copy">' +
          '<span class="kicker">Holiday &amp; Year-End Classroom Game</span>' +
          '<h1>GIFT HEIST</h1>' +
          '<p>Speak a complete English sentence to earn +50 pts and unlock a mystery gift — then decide: <strong>KEEP IT</strong> for your row, or <strong>GIVE IT</strong> to a rival before opening!</p>' +
        '</div>' +
        '<div class="setup-hero-art" aria-hidden="true">' +
          giftBoxSvg(12, 1, '') +
          giftBoxSvg(24, 0, '') +
          giftBoxSvg(7, 2, '') +
        '</div>' +
      '</section>' +
      '<section class="level-grid" aria-label="Choose Level">' + levelCards + '</section>' +
      '<section class="config-panel" aria-label="Match Setup">' +
        '<div class="config-group"><label>Groups (' + esc(draftSettings.labelMode) + 's)</label><div class="seg-group">' + teamBtns + '</div></div>' +
        '<div class="config-group"><label>Call Them</label><div class="seg-group">' + labelBtns + '</div></div>' +
        '<div class="config-group"><label>Gift Wall Size</label><div class="seg-group">' + sizeBtns + '</div></div>' +
        '<div class="config-group"><label>Speaker Rotation</label><div class="seg-group">' + spkBtns + '</div></div>' +
        literalToggleHtml +
      '</section>' +
      '<div class="setup-footer">' +
        '<div class="rules-strip"><strong>How to play:</strong> Pick a box number in English · Speak the full sentence · Wrong? Another row can steal! · Right? Keep or Give the gift!</div>' +
        '<button type="button" class="btn btn-gold btn-xl" data-action="start-game">Open the Gift Wall →</button>' +
      '</div>' +
    '</div>';
}

function renderBoardScreen() {
  var activeTeam = state.teams[state.turnIndex];
  var pal = TEAM_PALETTE[activeTeam.colorIndex % TEAM_PALETTE.length];

  var tilesHtml = '';
  for (var i = 0; i < state.boxes.length; i++) {
    var box = state.boxes[i];
    if (!box.opened) {
      tilesHtml +=
        '<button type="button" class="gift-tile" data-action="pick-box" data-box="' + box.number + '" aria-label="Open gift box ' + box.number + '">' +
          giftBoxSvg(box.number, box.wrapVariant, '') +
        '</button>';
    } else {
      var tagText = box.skipped ? 'SKIP' : (box.gift.kind === 'points' || box.gift.kind === 'jackpot' ? '+' + box.gift.points : box.gift.kind.toUpperCase());
      var whoText = box.skipped ? 'No winner' : (box.receivedBy != null && state.teams[box.receivedBy] ? state.teams[box.receivedBy].name : '');
      tilesHtml +=
        '<div class="gift-tile opened" aria-label="Box ' + box.number + ' opened">' +
          '<div class="opened-num">#' + box.number + '</div>' +
          '<span class="opened-tag kind-' + esc(box.gift.kind) + '">' + esc(tagText) + '</span>' +
          '<div class="opened-who">' + esc(whoText) + '</div>' +
        '</div>';
    }
  }

  var toastHtml = state.lastBanner
    ? '<div class="last-event-toast">' + esc(state.lastBanner) + '</div>'
    : '';

  var specials = countHiddenSpecials(state);
  var trackerHtml =
    '<div class="mystery-tracker" aria-label="Remaining hidden wildcards">' +
      '<span class="mystery-label">Still Hidden:</span>' +
      '<span class="mystery-chip m-jackpot' + (specials.jackpot === 0 ? ' empty' : '') + '">★ ' + specials.jackpot + ' Jackpot (+300)</span>' +
      '<span class="mystery-chip m-steal' + (specials.steal === 0 ? ' empty' : '') + '">⚡ ' + specials.steal + ' Steal</span>' +
      '<span class="mystery-chip m-swap' + (specials.swap === 0 ? ' empty' : '') + '">⇄ ' + specials.swap + ' Swap</span>' +
      '<span class="mystery-chip m-share' + (specials.share === 0 ? ' empty' : '') + '">✦ ' + specials.share + ' Secret Santa</span>' +
      '<span class="mystery-chip m-coal' + (specials.coal === 0 ? ' empty' : '') + '">◆ ' + specials.coal + ' Coal (-100)</span>' +
    '</div>';

  appEl.innerHTML =
    '<div class="screen">' +
      renderScoreboardHtml() +
      '<div class="turn-banner">' +
        '<div class="turn-banner-main">' +
          '<span class="team-badge" style="background:' + pal.bg + ';margin-right:8px;">' + esc(activeTeam.name) + '</span>' +
          '<strong>Speaker #' + activeTeam.speaker + '</strong> — Call out a gift box number in English!' +
        '</div>' +
        '<div class="turn-banner-tools">' +
          '<button type="button" class="tiny-toggle" data-action="toggle-score-edit" aria-pressed="' + scoreEditMode + '">Adjust Scores ±</button>' +
        '</div>' +
      '</div>' +
      toastHtml +
      trackerHtml +
      '<section class="gift-wall' + (stageEntered ? ' stage-enter' : '') + ' size-' + state.boxes.length + '" aria-label="Holiday Gift Wall">' +
        tilesHtml +
      '</section>' +
    '</div>';
}

function renderChallengeScreen() {
  var ch = state.challenge;
  var box = getBox(state, ch.boxNumber);
  var item = getItemById(state.settings.level, box.itemId);
  var typeInfo = TYPE_META[item.type] || TYPE_META.fill;
  var attempting = state.teams[ch.attemptingTeam];
  var pal = TEAM_PALETTE[attempting.colorIndex % TEAM_PALETTE.length];

  var bodyPromptHtml = '';
  if (item.type === 'scramble') {
    var tokensHtml = '';
    for (var i = 0; i < item.tokens.length; i++) {
      tokensHtml += '<span class="word-tile">' + esc(item.tokens[i]) + '</span>';
    }
    bodyPromptHtml = '<div class="scramble-row">' + tokensHtml + '</div>';
  } else {
    bodyPromptHtml = '<p class="prompt-text">' + formatPromptHtml(item) + '</p>';
    if (item.type === 'fill' && item.choices) {
      var chips = '';
      for (var c = 0; c < item.choices.length; c++) {
        chips += '<span class="choice-chip">' + esc(item.choices[c]) + '</span>';
      }
      bodyPromptHtml += '<div class="choices-row">' + chips + '</div>';
    }
    if (item.type === 'swap' && item.clue) {
      bodyPromptHtml += '<div class="letter-clue">' + esc(item.clue) + '</div>';
    }
  }

  var showLiteralNow = item.literal && (state.settings.showLiteral || ch.hintShown);
  var literalHtml = showLiteralNow
    ? '<div class="literal-bridge"><small>Literal Bridge</small>' + esc(item.literal) + '</div>'
    : '';

  var hintHtml = ch.hintShown
    ? '<div class="hint-box">💡 Hint: ' + esc(item.hint) + '</div>'
    : '';

  var answerHtml = ch.answerShown
    ? '<div class="answer-box">' +
        '<div class="answer-box-label">Official Spoken Answer</div>' +
        '<div class="answer-sentence">' + formatAnswerHtml(item) + '</div>' +
        '<div class="echo-cue">Class Echo: Everyone repeat the full sentence together!</div>' +
      '</div>'
    : '';

  var stealPickerHtml = '';
  if (ch.pickingStealer) {
    var stealerBtns = '';
    for (var t = 0; t < state.teams.length; t++) {
      var tm = state.teams[t];
      var failed = ch.failedTeams && ch.failedTeams.indexOf(tm.id) !== -1;
      var tPal = TEAM_PALETTE[tm.colorIndex % TEAM_PALETTE.length];
      stealerBtns +=
        '<button type="button" class="btn" style="background:' + tPal.bg + ';color:#fff;" data-action="choose-stealer" data-team="' + tm.id + '">' +
          esc(tm.name) + (failed ? ' (retry)' : ' Steals!') +
        '</button>';
    }
    stealPickerHtml =
      '<div class="steal-picker">' +
        '<h3>⚡ Steal Chance! Which row wants to speak the answer?</h3>' +
        '<div class="steal-btn-row">' +
          stealerBtns +
          '<button type="button" class="btn btn-cream" data-action="skip-box">Nobody Got It · Close Box</button>' +
        '</div>' +
      '</div>';
  }

  appEl.innerHTML =
    '<div class="screen">' +
      renderScoreboardHtml() +
      '<section class="stage-card' + (stageEntered ? ' stage-enter' : '') + '">' +
        '<div class="stage-header">' +
          '<div class="stage-badges">' +
            '<span class="stage-pill box-pill">Gift #' + box.number + '</span>' +
            '<span class="stage-pill type-pill">' + esc(typeInfo.badge) + '</span>' +
            (ch.stealMode ? '<span class="stage-pill steal-pill">⚡ Steal Attempt</span>' : '') +
          '</div>' +
          '<div>' +
            '<span class="team-badge" style="background:' + pal.bg + ';font-size:16px;padding:6px 14px;">' +
              esc(attempting.name) + (ch.stealMode ? ' · Stealing' : ' · Speaker #' + attempting.speaker) +
            '</span>' +
          '</div>' +
        '</div>' +

        '<div class="challenge-body">' +
          '<div class="scene-frame">' +
            sceneSvg(item.scene) +
            '<div class="speak-cue">Speak Out Loud</div>' +
          '</div>' +
          '<div class="challenge-content">' +
            '<p class="challenge-instruction">' + esc(typeInfo.instruction) + '</p>' +
            bodyPromptHtml +
            literalHtml +
            hintHtml +
            answerHtml +
            stealPickerHtml +
          '</div>' +
        '</div>' +

        '<div class="stage-controls">' +
          '<div class="control-cluster">' +
            '<button type="button" class="btn btn-cream" data-action="go-back">← Back to Wall</button>' +
            '<button type="button" class="btn btn-cream" data-action="toggle-hint">' + (ch.hintShown ? 'Hide Hint' : 'Hint (H)') + '</button>' +
            '<button type="button" class="btn btn-sapphire" data-action="show-answer">' + (ch.answerShown ? 'Answer Shown ✓' : 'Show Answer (Space)') + '</button>' +
          '</div>' +
          '<div class="control-cluster">' +
            '<button type="button" class="btn btn-red" data-action="open-steal">Wrong · Pass to Steal</button>' +
            '<button type="button" class="btn btn-emerald" data-action="mark-correct">✓ Spoken Correctly! (+' + SPEAKING_BONUS + ' &amp; Open Gift)</button>' +
          '</div>' +
        '</div>' +
      '</section>' +
    '</div>';
}

function renderDecisionScreen() {
  var dec = state.decision;
  var box = getBox(state, dec.boxNumber);
  var winner = state.teams[dec.winnerTeam];
  var pal = TEAM_PALETTE[winner.colorIndex % TEAM_PALETTE.length];

  var giveBtns = '';
  for (var i = 0; i < state.teams.length; i++) {
    var tm = state.teams[i];
    if (tm.id === winner.id) continue;
    var tPal = TEAM_PALETTE[tm.colorIndex % TEAM_PALETTE.length];
    giveBtns +=
      '<button type="button" class="btn" style="background:' + tPal.bg + ';color:#ffffff;" data-action="choose-recipient" data-team="' + tm.id + '">' +
        'Give to ' + esc(tm.name) + ' (' + tm.score + ' pts)' +
      '</button>';
  }

  appEl.innerHTML =
    '<div class="screen">' +
      renderScoreboardHtml() +
      '<section class="stage-card decision-stage' + (stageEntered ? ' stage-enter' : '') + '">' +
        '<div class="bonus-ribbon">✓ +' + dec.speakingBonusAwarded + ' Speaking Bonus for ' + esc(winner.name) + '!</div>' +
        '<div class="wobble-wrap">' + giftBoxSvg(box.number, box.wrapVariant, '') + '</div>' +
        '<h1 class="decision-title">Keep Gift #' + box.number + ' — or Give It Away?</h1>' +
        '<p class="decision-speak">Say it in English: <strong>“We want to keep it!”</strong> or <strong>“We give it to ' + esc(state.settings.labelMode) + ' ___!”</strong></p>' +
        '<div class="decision-actions">' +
          '<div class="keep-btn-wrap">' +
            '<button type="button" class="btn btn-xl" style="background:' + pal.bg + ';color:#ffffff;" data-action="choose-recipient" data-team="' + winner.id + '">' +
              'Keep Gift #' + box.number + ' for ' + esc(winner.name) +
            '</button>' +
          '</div>' +
          '<div class="give-label">Or gift it blindly to another ' + esc(state.settings.labelMode.toLowerCase()) + ':</div>' +
          '<div class="give-grid">' + giveBtns + '</div>' +
        '</div>' +
        '<div>' +
          '<button type="button" class="btn btn-cream" data-action="go-back">← Back</button>' +
        '</div>' +
      '</section>' +
    '</div>';
}

function renderRevealScreen() {
  var rev = state.reveal;
  var receiver = state.teams[rev.receiverTeam];
  var winner = state.teams[rev.winnerTeam];
  var gift = rev.gift;

  var headerLine = rev.isKept
    ? esc(winner.name) + ' KEPT Gift #' + rev.boxNumber + '!'
    : esc(winner.name) + ' GIFTED Box #' + rev.boxNumber + ' to ' + esc(receiver.name) + '!';

  var targetHtml = '';
  if (rev.targetNeeded) {
    var promptText = '';
    if (gift.kind === 'steal') {
      promptText = esc(receiver.name) + ': Choose a rival to steal ' + gift.points + ' pts from!';
    } else if (gift.kind === 'swap') {
      promptText = esc(receiver.name) + ': Swap total scores with which ' + esc(state.settings.labelMode.toLowerCase()) + '?';
    } else if (gift.kind === 'share') {
      promptText = esc(receiver.name) + ': Choose another ' + esc(state.settings.labelMode.toLowerCase()) + ' to receive +' + gift.sharePoints + ' bonus pts!';
    }

    var btns = '';
    for (var i = 0; i < state.teams.length; i++) {
      var tm = state.teams[i];
      if (tm.id === rev.receiverTeam) continue;
      var tPal = TEAM_PALETTE[tm.colorIndex % TEAM_PALETTE.length];
      btns +=
        '<button type="button" class="btn" style="background:' + tPal.bg + ';color:#ffffff;" data-action="resolve-target" data-team="' + tm.id + '">' +
          esc(tm.name) + ' (' + tm.score + ' pts)' +
        '</button>';
    }
    if (gift.kind === 'swap') {
      btns += '<button type="button" class="btn btn-cream" data-action="resolve-target" data-team="pass">No Swap · Keep Our Score</button>';
    }

    targetHtml =
      '<div class="target-box">' +
        '<h3>' + promptText + '</h3>' +
        '<div class="target-btns">' + btns + '</div>' +
      '</div>';
  }

  var nextBtnHtml = rev.targetNeeded
    ? ''
    : '<button type="button" class="btn btn-gold btn-xl" data-action="finish-turn">Back to Gift Wall · Next Turn →</button>';

  var deltaBadgeText = '';
  if (gift.kind === 'jackpot' || gift.kind === 'points') {
    deltaBadgeText = '+' + gift.points + ' PTS!';
  } else if (gift.kind === 'coal') {
    deltaBadgeText = gift.points + ' PTS!';
  } else if (gift.kind === 'steal') {
    deltaBadgeText = 'STEAL ' + gift.points + ' PTS!';
  } else if (gift.kind === 'swap') {
    deltaBadgeText = 'SCORE SWAP!';
  } else if (gift.kind === 'share') {
    deltaBadgeText = '+' + gift.points + ' & +' + gift.sharePoints + ' PTS!';
  }

  appEl.innerHTML =
    '<div class="screen">' +
      renderScoreboardHtml() +
      '<section class="stage-card reveal-stage reveal-' + esc(gift.kind) + (stageEntered ? ' stage-enter' : '') + '">' +
        '<div class="stage-pill box-pill" style="margin-bottom:8px;">' + headerLine + '</div>' +
        outcomeSvg(gift.kind) +
        '<h1 class="reveal-title kind-' + esc(gift.kind) + '">' + esc(gift.label) + '</h1>' +
        '<div class="reveal-delta-badge kind-' + esc(gift.kind) + '">' + esc(deltaBadgeText) + '</div>' +
        '<p class="reveal-summary">' + esc(rev.summary) + '</p>' +
        targetHtml +
        '<div class="control-cluster" style="justify-content:center;">' +
          '<button type="button" class="btn btn-cream" data-action="go-back">← Undo</button>' +
          nextBtnHtml +
        '</div>' +
      '</section>' +
    '</div>';
}

function renderPodiumScreen() {
  var standings = getStandings(state);
  var top3 = standings.slice(0, 3);
  var rest = standings.slice(3);

  // Arrange visual podium order: 2nd, 1st, 3rd when 3+ teams
  var ordered = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
  var medals = { 1: '🏆 1st', 2: '🥈 2nd', 3: '🥉 3rd' };

  var colsHtml = '';
  for (var i = 0; i < ordered.length; i++) {
    var tm = ordered[i];
    var pClass = 'place-' + Math.min(3, tm.place);
    colsHtml +=
      '<div class="podium-col">' +
        '<div class="podium-medal">' + (medals[tm.place] || '#' + tm.place) + '</div>' +
        '<div class="podium-name">' + esc(tm.name) + '</div>' +
        '<div class="podium-block ' + pClass + '">' +
          tm.score +
          '<small>pts · ' + tm.spokenCount + ' spoken</small>' +
        '</div>' +
      '</div>';
  }

  var restHtml = '';
  if (rest.length > 0) {
    restHtml = '<div class="podium-others">';
    for (var r = 0; r < rest.length; r++) {
      restHtml += '<span class="other-pill">#' + rest[r].place + ' ' + esc(rest[r].name) + ' · ' + rest[r].score + ' pts</span>';
    }
    restHtml += '</div>';
  }

  var remaining = countRemainingBoxes(state);
  var unwrapped = state.boxes.length - remaining;
  var sentenceWord = state.sentencesSpoken === 1 ? 'sentence' : 'sentences';
  var giftWord = unwrapped === 1 ? 'gift' : 'gifts';

  var winners = standings.filter(function (t) { return t.place === 1; });
  var headline = winners.length > 1
    ? 'It’s a Tie! ' + winners.map(function (w) { return w.name; }).join(' & ') + ' Share 1st Place!'
    : winners[0].name + ' Wins the Heist!';

  appEl.innerHTML =
    '<div class="screen">' +
      '<section class="stage-card podium-stage' + (stageEntered ? ' stage-enter' : '') + '">' +
        '<div>' +
          '<span class="kicker">Happy Holidays &amp; Happy New Year!</span>' +
          '<h1 class="podium-title">' + esc(headline) + '</h1>' +
          '<p class="podium-stats">' + state.sentencesSpoken + ' English ' + sentenceWord + ' spoken aloud · ' + unwrapped + ' ' + giftWord + ' unwrapped</p>' +
        '</div>' +
        '<div class="podium-columns">' + colsHtml + '</div>' +
        restHtml +
        '<div class="control-cluster" style="justify-content:center;">' +
          (remaining > 0 ? '<button type="button" class="btn btn-cream" data-action="go-back">← Back to Gift Wall</button>' : '') +
          '<button type="button" class="btn btn-emerald" data-action="play-again">Play Again (New Shuffle)</button>' +
          '<button type="button" class="btn btn-gold" data-action="open-setup">Change Level / Setup</button>' +
        '</div>' +
      '</section>' +
    '</div>';
}

var stageEntered = false;

function render() {
  var currentKey = viewingSetup || !state ? 'setup' : state.phase + ':' + (state.activeBoxNumber || '');
  stageEntered = currentKey !== lastRenderedKey;
  lastRenderedKey = currentKey;

  renderTopbar();
  if (viewingSetup || !state) {
    renderSetupScreen();
  } else if (state.phase === 'board') {
    renderBoardScreen();
  } else if (state.phase === 'challenge') {
    renderChallengeScreen();
  } else if (state.phase === 'decision') {
    renderDecisionScreen();
  } else if (state.phase === 'reveal') {
    renderRevealScreen();
  } else if (state.phase === 'podium') {
    renderPodiumScreen();
  } else {
    renderBoardScreen();
  }

  if (stageEntered) {
    window.scrollTo(0, 0);
  }
}

// ==================== EVENT DELEGATION ====================
appEl.addEventListener('click', function (e) {
  var target = e.target.closest('[data-action]');
  if (!target) return;
  var action = target.getAttribute('data-action');

  if (action === 'pick-level') {
    draftSettings.level = Number(target.getAttribute('data-level'));
    render();
    return;
  }
  if (action === 'set-teams') {
    draftSettings.teamCount = Number(target.getAttribute('data-val'));
    render();
    return;
  }
  if (action === 'set-label') {
    draftSettings.labelMode = target.getAttribute('data-val');
    render();
    return;
  }
  if (action === 'set-size') {
    draftSettings.boardSize = Number(target.getAttribute('data-val'));
    render();
    return;
  }
  if (action === 'set-speakers') {
    draftSettings.speakersPerTeam = Number(target.getAttribute('data-val'));
    render();
    return;
  }
  if (action === 'set-literal') {
    draftSettings.showLiteral = target.getAttribute('data-val') === '1';
    render();
    return;
  }
  if (action === 'start-game') {
    viewingSetup = false;
    scoreEditMode = false;
    playPick();
    commitState(createGame(draftSettings));
    return;
  }
  if (action === 'resume') {
    viewingSetup = false;
    render();
    return;
  }
  if (action === 'toggle-score-edit') {
    scoreEditMode = !scoreEditMode;
    render();
    return;
  }
  if (action === 'adjust-score') {
    e.stopPropagation();
    var teamId = Number(target.getAttribute('data-team'));
    var delta = Number(target.getAttribute('data-delta'));
    commitState(adjustTeamScore(state, teamId, delta));
    return;
  }
  if (action === 'set-turn') {
    if (state.phase !== 'board') return;
    var tId = Number(target.getAttribute('data-team'));
    commitState(setActiveTurn(state, tId));
    return;
  }
  if (action === 'pick-box') {
    var boxNum = Number(target.getAttribute('data-box'));
    playPick();
    commitState(selectBox(state, boxNum));
    return;
  }
  if (action === 'toggle-hint') {
    commitState(toggleHint(state));
    return;
  }
  if (action === 'show-answer') {
    commitState(revealAnswer(state));
    return;
  }
  if (action === 'open-steal') {
    playStealAlert();
    commitState(enterStealPicker(state));
    return;
  }
  if (action === 'choose-stealer') {
    var stealerId = Number(target.getAttribute('data-team'));
    playPick();
    commitState(chooseStealer(state, stealerId));
    return;
  }
  if (action === 'skip-box') {
    commitState(passChallengeNoWinner(state));
    return;
  }
  if (action === 'mark-correct') {
    playCorrect();
    burstCelebration(['#f4c14b', '#258761', '#fbf6ea'], 36);
    commitState(markCorrect(state));
    return;
  }
  if (action === 'choose-recipient') {
    var recId = Number(target.getAttribute('data-team'));
    var next = chooseRecipient(state, recId);
    if (next.reveal) {
      playGiftOutcome(next.reveal.gift.kind);
      if (next.reveal.gift.kind === 'jackpot') {
        burstCelebration(['#f4c14b', '#c92a2a', '#258761', '#ffffff'], 85);
      } else if (next.reveal.gift.kind === 'points' || next.reveal.gift.kind === 'share') {
        burstCelebration(['#f4c14b', '#258761', '#fbf6ea'], 42);
      }
    }
    commitState(next);
    return;
  }
  if (action === 'resolve-target') {
    var raw = target.getAttribute('data-team');
    var tgt = raw === 'pass' ? null : Number(raw);
    playPick();
    commitState(resolveRevealTarget(state, tgt));
    return;
  }
  if (action === 'finish-turn') {
    var nextAfterTurn = finishRevealTurn(state);
    if (nextAfterTurn.phase === 'podium') {
      playPodium();
      burstCelebration(['#f4c14b', '#c92a2a', '#258761', '#246394', '#fbf6ea'], 110);
    }
    commitState(nextAfterTurn);
    return;
  }
  if (action === 'go-back') {
    commitState(goBack(state));
    return;
  }
  if (action === 'play-again') {
    viewingSetup = false;
    scoreEditMode = false;
    playPick();
    commitState(createGame(state.settings));
    return;
  }
  if (action === 'open-setup') {
    draftSettings = Object.assign({}, state.settings);
    viewingSetup = true;
    render();
    return;
  }
});

// Top bar actions
btnHome.addEventListener('click', function () {
  if (state) {
    draftSettings = Object.assign({}, state.settings);
  }
  viewingSetup = !viewingSetup || !state;
  render();
});

btnBack.addEventListener('click', function () {
  if (state && !viewingSetup && state.history && state.history.length > 0) {
    commitState(goBack(state));
  }
});

btnPodium.addEventListener('click', function () {
  if (state && !viewingSetup && state.phase !== 'podium') {
    playPodium();
    burstCelebration(['#f4c14b', '#c92a2a', '#258761', '#246394', '#fbf6ea'], 100);
    commitState(openPodium(state));
  }
});

btnReset.addEventListener('click', function () {
  modalBackdrop.hidden = false;
});

modalCancel.addEventListener('click', function () {
  modalBackdrop.hidden = true;
});

modalBackdrop.addEventListener('click', function (e) {
  if (e.target === modalBackdrop) modalBackdrop.hidden = true;
});

modalConfirm.addEventListener('click', function () {
  modalBackdrop.hidden = true;
  if (state) {
    draftSettings = Object.assign({}, state.settings);
  }
  clearState();
  state = null;
  viewingSetup = true;
  scoreEditMode = false;
  render();
});

btnSound.addEventListener('click', function () {
  var nextSound = state ? !state.settings.soundOn : !draftSettings.soundOn;
  setSoundEnabled(nextSound);
  draftSettings.soundOn = nextSound;
  if (state) {
    state.settings.soundOn = nextSound;
    saveState(state);
  }
  renderTopbar();
});

btnFs.addEventListener('click', function () {
  try {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  } catch (e) {
    // Ignore fullscreen denial
  }
});

// Keyboard shortcuts for fast laptop projection control
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!modalBackdrop.hidden) {
    if (e.key === 'Escape') modalBackdrop.hidden = true;
    return;
  }

  var key = e.key.toLowerCase();
  if (key === 'm') {
    btnSound.click();
    return;
  }
  if (key === 'f' && !btnFs.hidden) {
    btnFs.click();
    return;
  }

  if (viewingSetup || !state) return;

  if (e.key === 'Escape' || key === 'u') {
    if (state.history && state.history.length > 0) {
      e.preventDefault();
      commitState(goBack(state));
    }
    return;
  }

  if (state.phase === 'challenge') {
    if (key === 'h') {
      e.preventDefault();
      commitState(toggleHint(state));
    } else if (key === 'a' || e.key === ' ') {
      e.preventDefault();
      commitState(revealAnswer(state));
    } else if (e.key === 'Enter' && !state.challenge.pickingStealer) {
      e.preventDefault();
      playCorrect();
      burstCelebration(['#f4c14b', '#258761', '#fbf6ea'], 36);
      commitState(markCorrect(state));
    }
  } else if (state.phase === 'reveal' && state.reveal && !state.reveal.targetNeeded) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      var nxt = finishRevealTurn(state);
      if (nxt.phase === 'podium') {
        playPodium();
        burstCelebration(['#f4c14b', '#c92a2a', '#258761', '#246394', '#fbf6ea'], 110);
      }
      commitState(nxt);
    }
  }
});

// Boot: restore saved game if present
var saved = loadState();
if (saved) {
  state = saved;
  draftSettings = Object.assign({}, saved.settings);
  setSoundEnabled(saved.settings.soundOn !== false);
  viewingSetup = false;
}
render();
