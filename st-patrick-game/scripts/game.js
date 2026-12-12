(function gameScreen(Core, Sync, Audio) {
  var store = Sync.createStore({ role: "viewer" });
  var IMAGE = Core.IMAGE_ASSETS;
  var LABELS = Core.TILE_LABELS;
  var RULES = Core.GAME_RULES;

  var lastSoundId = (store.getState().soundCue && store.getState().soundCue.id) || 0;
  var timerInterval = null;
  var wasTimerRunning = false;
  var lastTickSecond = -1;

  function esc(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function handleSounds(state) {
    var cue = state.soundCue;
    if (!cue) return;
    // After a reset, soundCue.id goes back to 0 — sync lastSoundId down
    if (cue.id < lastSoundId) { lastSoundId = cue.id; return; }
    if (cue.id <= lastSoundId) return;
    lastSoundId = cue.id;
    if (cue.kind === "reveal") {
      Audio.playRevealSound(cue.name);
    } else if (cue.name) {
      Audio.playSfx(cue.name);
    }
  }

  function handleTimerAudio(state) {
    var running = !!(state.activeEvent && state.activeEvent.timerRunning);
    if (!running && wasTimerRunning) { Audio.stopTimerAudio(); lastTickSecond = -1; }
    if (running && !wasTimerRunning) { lastTickSecond = -1; }
    wasTimerRunning = running;
  }

  function startTimerRefresh() {
    stopTimerRefresh();
    lastTickSecond = -1;
    timerInterval = setInterval(function () {
      var s = store.getState();
      if (!s.activeEvent || !s.activeEvent.timerRunning) { stopTimerRefresh(); return; }
      var secs = Core.getTimerSeconds(s);
      // Play tick once per second change
      if (secs !== lastTickSecond) {
        lastTickSecond = secs;
        Audio.playSfx("tick");
      }
      var els = document.querySelectorAll(".g-timer-value");
      for (var i = 0; i < els.length; i++) {
        els[i].textContent = secs;
        if (secs <= 5) els[i].classList.add("warning");
        else els[i].classList.remove("warning");
      }
    }, 200);
  }

  function stopTimerRefresh() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    lastTickSecond = -1;
  }

  /* ===== RENDER: WAITING ===== */
  function renderWaiting() {
    return '<div class="g-center">' +
      '<img class="g-hero-img" src="' + IMAGE.hero.src + '" alt="" />' +
      '<h1 class="g-title">Shamrock<br>Sabotage!</h1>' +
      '<p class="g-subtitle">Waiting for teacher...</p>' +
    '</div>';
  }

  /* ===== RENDER: TUTORIAL ===== */
  function renderTutorial(state) {
    var slides = [
      { type: "regular", title: "Pot of Gold", desc: "Answer the question = +10 coins", img: IMAGE.event.regular },
      { type: "trap", title: "Leprechaun Trap", desc: "Do a silly move = Teacher picks points", img: IMAGE.event.trap },
      { type: "speed", title: "Rainbow Race", desc: "All teams race! First = +20 coins", img: IMAGE.event.speed },
      { type: "clover", title: "Four-Leaf Clover", desc: "Take +5 coins OR steal from another team!", img: IMAGE.event.clover }
    ];
    var idx = state.tutorialIndex;
    if (idx < 0 || idx >= slides.length) idx = 0;
    var slide = slides[idx];
    var dots = "";
    for (var i = 0; i < slides.length; i++) {
      dots += '<span class="g-dot ' + (i === idx ? "active" : "") + '"></span>';
    }
    return '<div class="g-center">' +
      '<div class="g-tut-card tile-bg-' + slide.type + '">' +
        '<img class="g-tut-img" src="' + slide.img.src + '" alt="' + esc(slide.img.alt) + '" />' +
        '<h2 class="g-tut-title">' + esc(slide.title) + '</h2>' +
        '<p class="g-tut-desc">' + esc(slide.desc) + '</p>' +
      '</div>' +
      '<div class="g-dots">' + dots + '</div>' +
    '</div>';
  }

  /* ===== RENDER: BOARD ===== */
  function renderBoard(state) {
    var currentTeam = state.teams[state.currentPicker];
    var tilesLeft = state.board.length - state.resolvedCount;

    var scoresHtml = "";
    for (var i = 0; i < state.teams.length; i++) {
      var t = state.teams[i];
      scoresHtml += '<div class="g-team ' + (i === state.currentPicker ? "active" : "") + '">' +
        '<span class="g-team-name">' + esc(t.shortName) + '</span>' +
        '<strong class="g-team-score">' + t.score + '</strong>' +
      '</div>';
    }

    var boardHtml = "";
    for (var j = 0; j < state.board.length; j++) {
      var tile = state.board[j];
      if (tile.resolved) {
        boardHtml += '<div class="g-tile g-tile-' + tile.type + ' resolved"></div>';
      } else {
        boardHtml += '<div class="g-tile g-tile-closed"><span>' + tile.id + '</span></div>';
      }
    }

    var timerHtml = "";
    if (state.activeEvent && state.activeEvent.timerDuration > 0) {
      var secs = Core.getTimerSeconds(state);
      timerHtml = '<div class="g-timer g-timer-value ' + (secs <= 5 ? "warning" : "") + '">' + secs + '</div>';
    }

    return '<div class="g-play">' +
      '<div class="g-scores">' + scoresHtml + '</div>' +
      '<div class="g-board">' + boardHtml + '</div>' +
      '<div class="g-bottom">' +
        '<div class="g-turn">' + esc(currentTeam.name) + ' picks!</div>' +
        '<span class="g-tiles-left">' + tilesLeft + ' left</span>' +
        timerHtml +
      '</div>' +
    '</div>';
  }

  /* ===== RENDER: EVENT MODAL ===== */
  function renderModal(state) {
    var ev = state.activeEvent;
    if (!ev) return "";

    var img = IMAGE.event[ev.type];
    var teamIdx = ev.type === "regular" ? ev.answeringTeamIndex : ev.roundOwnerIndex;
    var teamName = state.teams[teamIdx].name;
    var hasTimer = ev.timerDuration > 0;
    var secs = Core.getTimerSeconds(state);

    var timerBadge = "";
    if (hasTimer) {
      timerBadge = '<div class="g-modal-timer-badge g-timer-value ' + (secs <= 5 ? "warning" : "") + '">' + secs + '</div>';
    }

    var cloverLabel = "";
    if (ev.type === "clover") {
      cloverLabel = '<p class="g-modal-action-label">Take +' + RULES.cloverStealAmount + ' coins or steal from another team!</p>';
    }

    return '<div class="g-modal-backdrop">' +
      '<div class="g-modal">' +
        '<div class="g-modal-header">' +
          '<div>' +
            '<span class="g-modal-type g-type-' + ev.type + '">' + esc(LABELS[ev.type]) + '</span>' +
            ' <span class="g-modal-team">' + esc(teamName) + '</span>' +
          '</div>' +
          timerBadge +
        '</div>' +
        '<div class="g-modal-body">' +
          '<img class="g-modal-img" src="' + img.src + '" alt="' + esc(img.alt) + '" />' +
          '<div>' +
            '<p class="g-modal-question">' + esc(ev.payload.prompt) + '</p>' +
            cloverLabel +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ===== RENDER: END ===== */
  function renderEnd(state) {
    var ordered = state.teams.slice().sort(function (a, b) { return b.score - a.score; });
    var winner = ordered[0];

    var rows = "";
    for (var i = 0; i < ordered.length; i++) {
      rows += '<div class="g-final-row ' + (i === 0 ? "winner" : "") + '">' +
        '<span>' + esc(ordered[i].name) + '</span>' +
        '<strong>' + ordered[i].score + '</strong>' +
      '</div>';
    }

    return '<div class="g-center g-end">' +
      '<img class="g-hero-img" src="' + IMAGE.winner.src + '" alt="" />' +
      '<h1 class="g-title">' + esc(winner.name) + ' Wins!</h1>' +
      '<p class="g-winner-score">' + winner.score + ' coins</p>' +
      '<div class="g-final">' + rows + '</div>' +
    '</div>';
  }

  /* ===== MAIN RENDER ===== */
  function render() {
    var state = store.getState();
    handleSounds(state);
    handleTimerAudio(state);
    var app = document.getElementById("app");
    document.body.dataset.phase = state.phase;

    if (state.phase === "play") {
      app.innerHTML = renderBoard(state) + renderModal(state);
      if (state.activeEvent && state.activeEvent.timerRunning) startTimerRefresh();
      else stopTimerRefresh();
    } else if (state.phase === "tutorial") {
      app.innerHTML = renderTutorial(state);
      stopTimerRefresh();
    } else if (state.phase === "end") {
      app.innerHTML = renderEnd(state);
      stopTimerRefresh();
    } else {
      app.innerHTML = renderWaiting();
      stopTimerRefresh();
    }
  }

  store.subscribe(render);
  render();
})(window.ShamrockCore, window.ShamrockSync, window.ShamrockAudio);
