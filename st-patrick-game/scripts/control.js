(function controlPanel(Core, Sync, Audio, Data) {
  var store = Sync.createStore({ role: "controller" });
  var LABELS = Core.TILE_LABELS;
  var RULES = Core.GAME_RULES;

  var localSetup = { mode: "fifth", teamCount: 4 };
  var timerInterval = null;

  function esc(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function dispatch(action, payload) {
    store.update(function (state) {
      switch (action) {
        case "prepare":
          return Core.prepareGame({
            ...state,
            setupMode: localSetup.mode,
            setupTeamCount: localSetup.teamCount
          });
        case "start-play":       return Core.startPlay(state);
        case "open-tile":        return Core.openTile(state, payload.tileId);
        case "regular-correct":  return Core.handleRegularCorrect(state);
        case "regular-pass":     return Core.handleRegularPass(state);
        case "trap-result":      return Core.handleTrapResult(state, payload.points);
        case "speed-award":      return Core.handleSpeedAward(state, payload.teamIndex);
        case "clover-take":      return Core.handleCloverTake(state);
        case "clover-steal":     return Core.handleCloverSteal(state, payload.targetIndex);
        case "cancel-event":     return Core.cancelEvent(state);
        case "resolve-no-points":return Core.resolveNoPoints(state);
        case "timer-start":      return Core.startTimer(state);
        case "timer-pause":      return Core.pauseTimer(state);
        case "timer-reset":      return Core.resetTimer(state);
        case "score-adjust":     return Core.adjustScore(state, payload.teamIndex, payload.delta);
        case "prev-turn":        return Core.changeTurn(state, "prev");
        case "next-turn":        return Core.changeTurn(state, "next");
        case "next-tutorial":    return Core.nextTutorial(state, 3);
        case "prev-tutorial":    return Core.previousTutorial(state);
        case "reset":            return Core.createInitialState();
        default: return state;
      }
    });
  }

  function startTimerRefresh() {
    stopTimerRefresh();
    timerInterval = setInterval(function () {
      var s = store.getState();
      if (!s.activeEvent || !s.activeEvent.timerRunning) { stopTimerRefresh(); return; }
      var secs = Core.getTimerSeconds(s);
      var els = document.querySelectorAll(".c-timer-value");
      for (var i = 0; i < els.length; i++) {
        els[i].textContent = secs + "s";
        if (secs <= 5) els[i].classList.add("warning");
        else els[i].classList.remove("warning");
      }
    }, 200);
  }

  function stopTimerRefresh() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  /* ===== RENDER: SETUP ===== */
  function renderSetup() {
    var gradeButtons = '<div class="c-grade-row">' +
      '<button class="c-grade-btn ' + (localSetup.mode === "fifth" ? "active" : "") + '" data-action="set-grade" data-mode="fifth">' +
        '5th<br><small>Adverbs of Frequency</small>' +
      '</button>' +
      '<button class="c-grade-btn ' + (localSetup.mode === "sixth" ? "active" : "") + '" data-action="set-grade" data-mode="sixth">' +
        '6th<br><small>Countable / Uncountable</small>' +
      '</button>' +
    '</div>';

    var teamButtons = '<div class="c-teams-row">';
    for (var n = 2; n <= 8; n++) {
      teamButtons += '<button class="c-team-btn ' + (localSetup.teamCount === n ? "active" : "") + '" data-action="set-teams" data-count="' + n + '">' + n + '</button>';
    }
    teamButtons += '</div>';

    return '<div class="c-setup">' +
      '<div class="c-logo"><h1>Shamrock Sabotage!</h1><p>Teacher Control Panel</p></div>' +
      '<div class="c-section"><h2>Grade</h2>' + gradeButtons + '</div>' +
      '<div class="c-section"><h2>Teams</h2>' + teamButtons + '</div>' +
      '<button class="c-start-btn" data-action="start-game">Start Game</button>' +
    '</div>';
  }

  /* ===== RENDER: TUTORIAL CONTROL ===== */
  function renderTutorialControl(state) {
    var names = ["Pot of Gold", "Leprechaun Trap", "Rainbow Race", "Four-Leaf Clover"];
    var idx = state.tutorialIndex;
    var nextBtn = idx < 3
      ? '<button data-action="next-tutorial">Next</button>'
      : '<button class="c-go-btn" data-action="start-play">Play!</button>';

    return '<div class="c-tutorial">' +
      '<h2>Tutorial ' + (idx + 1) + '/4: ' + names[idx] + '</h2>' +
      '<div class="c-tut-nav">' +
        '<button data-action="prev-tutorial" ' + (idx === 0 ? "disabled" : "") + '>Back</button>' +
        nextBtn +
      '</div>' +
      '<button class="c-mini c-reset-btn" data-action="reset-game" style="margin-top:16px">Reset to Start</button>' +
    '</div>';
  }

  /* ===== RENDER: PLAY CONTROL ===== */
  function renderPlayControl(state) {
    var ev = state.activeEvent;
    var currentTeam = state.teams[state.currentPicker];
    var tilesLeft = state.board.length - state.resolvedCount;

    var html = '<div class="c-play">';

    // Header (spans full width)
    html += '<div class="c-header">' +
      '<span><strong>' + esc(currentTeam.name) + '</strong> picks</span>' +
      '<span>' + tilesLeft + ' left</span>' +
      '<button class="c-mini c-reset-btn" data-action="reset-game">Reset</button>' +
    '</div>';

    // LEFT COLUMN: board or event
    html += '<div class="c-left-col">';
    if (ev) {
      var teamIdx = ev.type === "regular" ? ev.answeringTeamIndex : ev.roundOwnerIndex;
      var teamName = state.teams[teamIdx].name;
      var hasTimer = ev.timerDuration > 0;
      var secs = Core.getTimerSeconds(state);

      html += '<div class="c-event">';
      html += '<div class="c-event-head">' +
        '<span class="c-event-type c-type-' + ev.type + '">' + esc(LABELS[ev.type]) + '</span>' +
        '<span class="c-event-team">' + esc(teamName) + '</span>' +
      '</div>';
      html += '<p class="c-question">' + esc(ev.payload.prompt) + '</p>';
      if (ev.type !== "clover") {
        html += '<p class="c-answer">' + esc(ev.payload.answer) + '</p>';
      }
      if (hasTimer) {
        html += '<div class="c-timer-row">' +
          '<span class="c-timer-value ' + (secs <= 5 ? "warning" : "") + '">' + secs + 's</span>' +
          '<button class="c-mini" data-action="timer-start">Start</button>' +
          '<button class="c-mini" data-action="timer-pause">Pause</button>' +
          '<button class="c-mini" data-action="timer-reset">Reset</button>' +
        '</div>';
      }
      html += '<div class="c-actions">';
      if (ev.type === "regular") {
        html += '<button class="c-btn c-correct" data-action="regular-correct">Right +' + RULES.regularCorrectPoints + '</button>';
        html += '<button class="c-btn c-wrong" data-action="regular-pass">Pass -' + RULES.regularPenaltyPoints + '</button>';
      } else if (ev.type === "trap") {
        for (var p = 0; p < RULES.trapRewardOptions.length; p++) {
          var pts = RULES.trapRewardOptions[p];
          html += '<button class="c-btn ' + (pts > 0 ? "c-correct" : "c-wrong") + '" data-action="trap-result" data-points="' + pts + '">' + (pts > 0 ? "+" + pts : "0") + '</button>';
        }
      } else if (ev.type === "speed") {
        for (var s = 0; s < state.teams.length; s++) {
          html += '<button class="c-btn c-speed" data-action="speed-award" data-team="' + s + '">' + esc(state.teams[s].shortName) + ' +' + RULES.speedRunPoints + '</button>';
        }
      } else if (ev.type === "clover") {
        html += '<button class="c-btn c-clover" data-action="clover-take">Take +' + RULES.cloverStealAmount + '</button>';
        for (var c = 0; c < state.teams.length; c++) {
          if (c === ev.roundOwnerIndex) continue;
          html += '<button class="c-btn c-steal" data-action="clover-steal" data-target="' + c + '">Steal ' + esc(state.teams[c].shortName) + '</button>';
        }
      }
      html += '</div>';
      html += '<div class="c-tools">' +
        '<button class="c-mini" data-action="resolve-no-points">0 pts</button>' +
        '<button class="c-mini" data-action="cancel-event">Cancel</button>' +
      '</div>';
      html += '</div>';
    } else {
      html += '<div class="c-board-section"><div class="c-board">';
      for (var b = 0; b < state.board.length; b++) {
        var tile = state.board[b];
        if (tile.resolved) {
          html += '<button class="c-tile c-tile-' + tile.type + ' resolved" disabled></button>';
        } else {
          html += '<button class="c-tile" data-action="open-tile" data-tile="' + tile.id + '">' + tile.id + '</button>';
        }
      }
      html += '</div></div>';
    }
    html += '</div>'; // end left col

    // RIGHT COLUMN: scores + turn nav
    html += '<div class="c-right-col">';
    html += '<div class="c-scores-panel"><h3>Scores</h3>';
    for (var i = 0; i < state.teams.length; i++) {
      var t = state.teams[i];
      html += '<div class="c-score-row ' + (i === state.currentPicker ? "active" : "") + '">' +
        '<span>' + esc(t.shortName) + '</span>' +
        '<strong>' + t.score + '</strong>' +
        '<button class="c-mini plus" data-action="score-adjust" data-team="' + i + '" data-delta="5">+5</button>' +
        '<button class="c-mini plus" data-action="score-adjust" data-team="' + i + '" data-delta="10">+10</button>' +
        '<button class="c-mini minus" data-action="score-adjust" data-team="' + i + '" data-delta="-5">-5</button>' +
        '<button class="c-mini minus" data-action="score-adjust" data-team="' + i + '" data-delta="-10">-10</button>' +
      '</div>';
    }
    html += '</div>';
    html += '<div class="c-turn-nav">' +
      '<button class="c-mini" data-action="prev-turn" ' + (ev ? "disabled" : "") + '>Prev</button>' +
      '<button class="c-mini" data-action="next-turn" ' + (ev ? "disabled" : "") + '>Next</button>' +
    '</div>';
    html += '</div>'; // end right col

    html += '</div>'; // end c-play
    return html;
  }

  /* ===== RENDER: END ===== */
  function renderEndControl(state) {
    var ordered = state.teams.slice().sort(function (a, b) { return b.score - a.score; });
    var rows = "";
    for (var i = 0; i < ordered.length; i++) {
      rows += '<div><strong>' + esc(ordered[i].name) + '</strong>: ' + ordered[i].score + ' coins</div>';
    }

    return '<div class="c-end">' +
      '<h1>' + esc(ordered[0].name) + ' Wins!</h1>' +
      '<div class="c-final-scores">' + rows + '</div>' +
      '<button class="c-start-btn" data-action="play-again">Play Again</button>' +
    '</div>';
  }

  /* ===== MAIN RENDER ===== */
  function render() {
    var state = store.getState();
    var app = document.getElementById("app");

    if (state.phase === "welcome") {
      app.innerHTML = renderSetup();
    } else if (state.phase === "tutorial") {
      app.innerHTML = renderTutorialControl(state);
      stopTimerRefresh();
    } else if (state.phase === "play") {
      app.innerHTML = renderPlayControl(state);
      if (state.activeEvent && state.activeEvent.timerRunning) startTimerRefresh();
      else stopTimerRefresh();
    } else if (state.phase === "end") {
      app.innerHTML = renderEndControl(state);
      stopTimerRefresh();
    }
  }

  /* ===== CLICK HANDLER ===== */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.dataset.action;

    // Local setup actions (not synced)
    if (action === "set-grade") {
      localSetup.mode = btn.dataset.mode;
      render();
      return;
    }
    if (action === "set-teams") {
      localSetup.teamCount = Number(btn.dataset.count);
      render();
      return;
    }
    if (action === "start-game") {
      dispatch("prepare");
      return;
    }

    // Synced actions
    if (action === "start-play")       dispatch("start-play");
    else if (action === "next-tutorial")    dispatch("next-tutorial");
    else if (action === "prev-tutorial")    dispatch("prev-tutorial");
    else if (action === "open-tile")        dispatch("open-tile", { tileId: Number(btn.dataset.tile) });
    else if (action === "regular-correct")  dispatch("regular-correct");
    else if (action === "regular-pass")     dispatch("regular-pass");
    else if (action === "trap-result")      dispatch("trap-result", { points: Number(btn.dataset.points) });
    else if (action === "speed-award")      dispatch("speed-award", { teamIndex: Number(btn.dataset.team) });
    else if (action === "clover-take")      dispatch("clover-take");
    else if (action === "clover-steal")     dispatch("clover-steal", { targetIndex: Number(btn.dataset.target) });
    else if (action === "cancel-event")     dispatch("cancel-event");
    else if (action === "resolve-no-points")dispatch("resolve-no-points");
    else if (action === "timer-start")      dispatch("timer-start");
    else if (action === "timer-pause")      dispatch("timer-pause");
    else if (action === "timer-reset")      dispatch("timer-reset");
    else if (action === "score-adjust")     dispatch("score-adjust", { teamIndex: Number(btn.dataset.team), delta: Number(btn.dataset.delta) });
    else if (action === "prev-turn")        dispatch("prev-turn");
    else if (action === "next-turn")        dispatch("next-turn");
    else if (action === "play-again")       dispatch("reset");
    else if (action === "reset-game") {
      if (confirm("Reset game and go back to start?")) dispatch("reset");
    }
  });

  store.subscribe(render);
  render();
})(window.ShamrockCore, window.ShamrockSync, window.ShamrockAudio, window.ShamrockData);
