(function bootstrapShamrockSabotage(Data, Audio) {
  const {
    QUESTION_BANKS,
    TRAP_PROMPTS,
    TILE_LABELS,
    TILE_COUNTS,
    GAME_RULES,
    IMAGE_ASSETS
  } = Data;

  const RESOLVED_MARKS = {
    regular: "GOLD",
    trap: "MOVE",
    speed: "RACE",
    clover: "LUCK"
  };

  const state = {
    phase: "welcome",
    setupMode: null,
    setupTeamCount: 4,
    tutorialIndex: 0,
    teams: [],
    board: [],
    mode: null,
    currentPicker: 0,
    activeEvent: null,
    resolvedCount: 0
  };

  const tutorialSlides = [
    {
      type: "regular",
      title: "Pot of Gold",
      action: "Answer",
      reward: "+10 coins"
    },
    {
      type: "trap",
      title: "Trap",
      action: "Move",
      reward: "Teacher picks points"
    },
    {
      type: "speed",
      title: "Rainbow Race",
      action: "All teams",
      reward: `First team +${GAME_RULES.speedRunPoints}`
    },
    {
      type: "clover",
      title: "Clover",
      action: `Take ${GAME_RULES.cloverStealAmount}`,
      reward: `Or steal ${GAME_RULES.cloverStealAmount}`
    }
  ];

  let timerIntervalId = null;

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function shuffle(list) {
    const clone = [...list];
    for (let index = clone.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [clone[index], clone[swapIndex]] = [clone[swapIndex], clone[index]];
    }
    return clone;
  }

  function pickItems(list, amount) {
    return shuffle(list).slice(0, amount);
  }

  function getModeData(mode = state.mode || state.setupMode || "fifth") {
    return QUESTION_BANKS[mode];
  }

  function nextTeamIndex(index) {
    return (index + 1) % state.teams.length;
  }

  function previousTeamIndex(index) {
    return (index - 1 + state.teams.length) % state.teams.length;
  }

  function createTeams(teamCount) {
    return Array.from({ length: teamCount }, (_, index) => ({
      id: index,
      shortName: `T${index + 1}`,
      name: `Team ${index + 1}`,
      score: 0
    }));
  }

  function buildBoard(mode) {
    const modeData = getModeData(mode);
    const regularTiles = pickItems(modeData.regular, TILE_COUNTS.regular).map((item) => ({
      type: "regular",
      payload: item
    }));
    const trapTiles = pickItems(TRAP_PROMPTS, TILE_COUNTS.trap).map((prompt) => ({
      type: "trap",
      payload: {
        prompt,
        answer: "Teacher decides."
      }
    }));
    const speedTiles = pickItems(modeData.speed, TILE_COUNTS.speed).map((item) => ({
      type: "speed",
      payload: item
    }));
    const cloverTiles = Array.from({ length: TILE_COUNTS.clover }, () => ({
      type: "clover",
      payload: {
        prompt: `Take ${GAME_RULES.cloverStealAmount} or steal ${GAME_RULES.cloverStealAmount}.`,
        answer: "Steal up to the score they have."
      }
    }));

    return shuffle([...regularTiles, ...trapTiles, ...speedTiles, ...cloverTiles]).map((tile, index) => ({
      id: index + 1,
      type: tile.type,
      payload: tile.payload,
      resolved: false
    }));
  }

  function prepareGame() {
    state.mode = state.setupMode;
    state.teams = createTeams(state.setupTeamCount);
    state.board = buildBoard(state.mode);
    state.currentPicker = 0;
    state.activeEvent = null;
    state.resolvedCount = 0;
    state.tutorialIndex = 0;
    stopTimer();
  }

  function resetToWelcome() {
    stopTimer();
    state.phase = "welcome";
    state.setupMode = null;
    state.setupTeamCount = 4;
    state.tutorialIndex = 0;
    state.teams = [];
    state.board = [];
    state.mode = null;
    state.currentPicker = 0;
    state.activeEvent = null;
    state.resolvedCount = 0;
    render();
  }

  function openTile(tileId) {
    if (state.phase !== "board" || state.activeEvent) {
      return;
    }

    const tile = state.board.find((entry) => entry.id === tileId);
    if (!tile || tile.resolved) {
      return;
    }

    const timerDuration = tile.type === "regular"
      ? GAME_RULES.regularTimerSeconds
      : tile.type === "trap"
        ? GAME_RULES.trapTimerSeconds
        : 0;

    state.activeEvent = {
      tileId,
      type: tile.type,
      payload: tile.payload,
      roundOwnerIndex: state.currentPicker,
      answeringTeamIndex: state.currentPicker,
      timerDuration,
      timerRemaining: timerDuration,
      timerRunning: false
    };

    Audio.playRevealSound(tile.type);
    render();
  }

  function resolveActiveTile(options = {}) {
    const { consumeTile = true, keepCurrentTurn = false } = options;
    const event = state.activeEvent;
    if (!event) {
      return;
    }

    stopTimer();

    if (consumeTile) {
      const tile = state.board.find((entry) => entry.id === event.tileId);
      if (tile && !tile.resolved) {
        tile.resolved = true;
        state.resolvedCount += 1;
      }
    }

    if (!keepCurrentTurn) {
      state.currentPicker = nextTeamIndex(event.roundOwnerIndex);
    }

    state.activeEvent = null;

    if (state.resolvedCount >= state.board.length) {
      state.phase = "end";
    }

    render();
  }

  function cancelActiveEvent() {
    if (!state.activeEvent) {
      return;
    }

    stopTimer();
    state.activeEvent = null;
    render();
  }

  function adjustScore(teamIndex, delta) {
    const team = state.teams[teamIndex];
    if (!team) {
      return 0;
    }

    const nextScore = Math.max(GAME_RULES.minimumScore, team.score + delta);
    const appliedChange = nextScore - team.score;
    team.score = nextScore;
    return appliedChange;
  }

  function handleRegularCorrect() {
    const event = state.activeEvent;
    if (!event || event.type !== "regular") {
      return;
    }

    adjustScore(event.answeringTeamIndex, GAME_RULES.regularCorrectPoints);
    Audio.playSfx("correct");
    resolveActiveTile();
  }

  function handleRegularPass() {
    const event = state.activeEvent;
    if (!event || event.type !== "regular") {
      return;
    }

    adjustScore(event.answeringTeamIndex, -GAME_RULES.regularPenaltyPoints);
    Audio.playSfx("wrong");
    stopTimer(false);

    event.answeringTeamIndex = nextTeamIndex(event.answeringTeamIndex);
    event.timerRemaining = event.timerDuration;
    event.timerRunning = false;
    render();
  }

  function handleTrapResult(points) {
    const event = state.activeEvent;
    if (!event || event.type !== "trap") {
      return;
    }

    if (points > 0) {
      adjustScore(event.roundOwnerIndex, points);
      Audio.playSfx("correct");
    } else {
      Audio.playSfx("wrong");
    }

    resolveActiveTile();
  }

  function handleSpeedAward(teamIndex) {
    const event = state.activeEvent;
    if (!event || event.type !== "speed") {
      return;
    }

    adjustScore(teamIndex, GAME_RULES.speedRunPoints);
    Audio.playSfx("correct");
    resolveActiveTile();
  }

  function handleCloverTake() {
    const event = state.activeEvent;
    if (!event || event.type !== "clover") {
      return;
    }

    adjustScore(event.roundOwnerIndex, GAME_RULES.cloverStealAmount);
    Audio.playSfx("clover");
    resolveActiveTile();
  }

  function handleCloverSteal(targetIndex) {
    const event = state.activeEvent;
    if (!event || event.type !== "clover" || targetIndex === event.roundOwnerIndex) {
      return;
    }

    const stealAmount = Math.min(GAME_RULES.cloverStealAmount, state.teams[targetIndex].score);
    adjustScore(targetIndex, -stealAmount);
    adjustScore(event.roundOwnerIndex, stealAmount);
    Audio.playSfx(stealAmount > 0 ? "clover" : "wrong");
    resolveActiveTile();
  }

  function changeTurn(direction) {
    if (!state.teams.length || state.activeEvent) {
      return;
    }

    state.currentPicker = direction === "next"
      ? nextTeamIndex(state.currentPicker)
      : previousTeamIndex(state.currentPicker);
    render();
  }

  function startTimer() {
    const event = state.activeEvent;
    if (!event || event.timerDuration <= 0 || event.timerRunning) {
      return;
    }

    stopTimer(false);
    event.timerRunning = true;
    Audio.startTimerAudio();

    timerIntervalId = window.setInterval(() => {
      const active = state.activeEvent;
      if (!active || !active.timerRunning) {
        stopTimer(false);
        return;
      }

      active.timerRemaining -= 1;
      Audio.handleTimerSecond();

      if (active.timerRemaining <= 0) {
        active.timerRemaining = 0;
        active.timerRunning = false;
        stopTimer(false);
        if (active.type === "regular") {
          handleRegularPass();
          return;
        }
        Audio.playSfx("wrong");
      }

      render();
    }, 1000);

    render();
  }

  function pauseTimer() {
    const event = state.activeEvent;
    if (!event) {
      return;
    }

    event.timerRunning = false;
    stopTimer(false);
    render();
  }

  function resetTimer() {
    const event = state.activeEvent;
    if (!event || event.timerDuration <= 0) {
      return;
    }

    event.timerRunning = false;
    event.timerRemaining = event.timerDuration;
    stopTimer(false);
    render();
  }

  function stopTimer(resetFlag = true) {
    if (timerIntervalId) {
      window.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }

    Audio.stopTimerAudio();

    if (resetFlag && state.activeEvent) {
      state.activeEvent.timerRunning = false;
    }
  }

  function getWinningTeam() {
    if (!state.teams.length) {
      return null;
    }

    return [...state.teams].sort((left, right) => right.score - left.score)[0];
  }

  function getTimerValue() {
    if (!state.activeEvent || state.activeEvent.timerDuration <= 0) {
      return "--";
    }
    return `${state.activeEvent.timerRemaining}`;
  }

  function getTimerLabel() {
    if (!state.activeEvent || state.activeEvent.timerDuration <= 0) {
      return "Timer";
    }
    return state.activeEvent.type === "trap" ? "Move" : "Time";
  }

  function renderBrandMark() {
    return `<div class="brand-mark">Shamrock Sabotage!</div>`;
  }

  function renderWelcomeScreen() {
    return `
      <section class="scene stage-screen welcome-screen">
        <div class="stage-card welcome-card">
          <div class="welcome-copy">
            ${renderBrandMark()}
            <h1 class="mega-title">Shamrock<br />Sabotage!</h1>
            <p class="stage-subtitle">Big class game. Simple English. Lucky chaos.</p>
            <div class="button-row big-row">
              <button class="primary-btn jumbo-btn" data-action="go-grade">Start</button>
            </div>
          </div>
          <figure class="hero-art">
            <img src="${IMAGE_ASSETS.hero.src}" alt="${escapeHtml(IMAGE_ASSETS.hero.alt)}" class="feature-image" />
          </figure>
        </div>
      </section>
    `;
  }

  function renderGradeScreen() {
    return `
      <section class="scene stage-screen">
        <div class="stage-card step-card">
          <div class="step-top">
            ${renderBrandMark()}
            <button class="ghost-btn small-btn" data-action="back-welcome">Back</button>
          </div>
          <div class="step-copy">
            <p class="step-kicker">Step 1</p>
            <h1 class="step-title">Pick a grade</h1>
          </div>
          <div class="grade-grid">
            <button class="grade-card" data-action="select-mode" data-mode="fifth">
              <span class="grade-number">5th</span>
              <strong>How often?</strong>
              <span>Always. Often. Sometimes. Never.</span>
            </button>
            <button class="grade-card" data-action="select-mode" data-mode="sixth">
              <span class="grade-number">6th</span>
              <strong>Some / Any</strong>
              <span>There is. There are.</span>
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderTeamsScreen() {
    return `
      <section class="scene stage-screen">
        <div class="stage-card step-card">
          <div class="step-top">
            ${renderBrandMark()}
            <button class="ghost-btn small-btn" data-action="back-grade">Back</button>
          </div>
          <div class="step-copy">
            <p class="step-kicker">Step 2</p>
            <h1 class="step-title">How many teams?</h1>
          </div>
          <div class="team-grid">
            ${Array.from({ length: 7 }, (_, index) => index + 2).map((count) => `
              <button class="team-count-card ${state.setupTeamCount === count ? "is-active" : ""}" data-action="select-teams" data-count="${count}">
                ${count}
              </button>
            `).join("")}
          </div>
          <p class="step-foot">Tap a number.</p>
        </div>
      </section>
    `;
  }

  function renderTutorialScreen() {
    const slide = tutorialSlides[state.tutorialIndex];
    const image = IMAGE_ASSETS.event[slide.type];
    const isLast = state.tutorialIndex === tutorialSlides.length - 1;

    return `
      <section class="scene tutorial-screen">
        <div class="stage-card tutorial-card">
          <div class="step-top">
            ${renderBrandMark()}
            <button class="ghost-btn small-btn" data-action="back-teams">Back</button>
          </div>
          <div class="tutorial-stage">
            <figure class="tutorial-art">
              <img src="${image.src}" alt="${escapeHtml(image.alt)}" class="feature-image" />
            </figure>
            <div class="tutorial-copy">
              <div class="tutorial-progress">${state.tutorialIndex + 1} / ${tutorialSlides.length}</div>
              <h1 class="tutorial-title">${escapeHtml(slide.title)}</h1>
              <div class="tutorial-word">${escapeHtml(slide.action)}</div>
              <div class="tutorial-reward">${escapeHtml(slide.reward)}</div>
              <div class="tutorial-rules">
                <span>20s timer</span>
                <span>-${GAME_RULES.regularPenaltyPoints} if wrong</span>
                <span>Next team tries</span>
              </div>
              <div class="sound-preview-row">
                <button class="sound-preview-btn" data-action="preview-sound" data-sound="correct">Right</button>
                <button class="sound-preview-btn" data-action="preview-sound" data-sound="wrong">Wrong</button>
                <button class="sound-preview-btn" data-action="preview-sound" data-sound="siren">Race</button>
                <button class="sound-preview-btn" data-action="preview-sound" data-sound="tick">Time</button>
              </div>
            </div>
          </div>
          <div class="tutorial-nav">
            <div class="dot-row">
              ${tutorialSlides.map((_, index) => `
                <span class="dot ${index === state.tutorialIndex ? "is-active" : ""}"></span>
              `).join("")}
            </div>
            <div class="button-row">
              <button class="ghost-btn" data-action="tutorial-prev" ${state.tutorialIndex === 0 ? "disabled" : ""}>Back</button>
              <button class="primary-btn" data-action="${isLast ? "tutorial-start" : "tutorial-next"}">
                ${isLast ? "Play" : "Next"}
              </button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderGameHud() {
    const event = state.activeEvent;
    const hasTimedEvent = event && event.timerDuration > 0;
    const timerClass = hasTimedEvent && event.timerRemaining <= 5 ? "game-timer is-warning" : "game-timer";

    return `
      <section class="game-hud">
        <div class="hud-brand">${renderBrandMark()}</div>
        <div class="hud-turn">
          <span class="hud-label">Pick</span>
          <strong>${escapeHtml(state.teams[state.currentPicker].name)}</strong>
        </div>
        <div class="${timerClass}">
          <span class="hud-label">${escapeHtml(getTimerLabel())}</span>
          <strong class="timer-number">${escapeHtml(getTimerValue())}</strong>
          ${hasTimedEvent ? `
            <div class="timer-controls">
              <button class="mini-btn" data-action="timer-start">Start</button>
              <button class="mini-btn" data-action="timer-pause">Pause</button>
              <button class="mini-btn" data-action="timer-reset">Reset</button>
            </div>
          ` : `
            <div class="timer-idle">Open a tile</div>
          `}
        </div>
        <div class="hud-turn-nav">
          <button class="mini-btn" data-action="prev-turn" ${state.activeEvent ? "disabled" : ""}>Prev</button>
          <button class="mini-btn" data-action="next-turn" ${state.activeEvent ? "disabled" : ""}>Next</button>
        </div>
      </section>
    `;
  }

  function renderScoreStrip() {
    return `
      <section class="score-strip">
        ${state.teams.map((team, index) => {
          const isActive = index === state.currentPicker;
          return `
            <div class="score-card ${isActive ? "is-active" : ""}">
              <span class="score-team">${escapeHtml(team.name)}</span>
              <strong class="score-value">${team.score}</strong>
              <span class="score-badge">${isActive ? "Pick" : ""}</span>
            </div>
          `;
        }).join("")}
      </section>
    `;
  }

  function renderBoardGrid() {
    return `
      <section class="board-card">
        <div class="board-grid">
          ${state.board.map((tile) => {
            if (tile.resolved) {
              return `
                <button class="tile tile-${tile.type} is-resolved" disabled>
                  <span class="tile-mark">${escapeHtml(RESOLVED_MARKS[tile.type])}</span>
                </button>
              `;
            }

            return `
              <button class="tile tile-closed" data-action="open-tile" data-tile-id="${tile.id}">
                <span class="tile-number">${tile.id}</span>
              </button>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  function renderTeacherDock() {
    return `
      <aside class="teacher-dock">
        <div class="dock-head">
          <strong>Score</strong>
          <span>${state.board.length - state.resolvedCount} left</span>
        </div>
        <div class="dock-list">
          ${state.teams.map((team, index) => `
            <div class="dock-row ${index === state.currentPicker ? "is-active" : ""}">
              <div class="dock-team">
                <span>${escapeHtml(team.shortName)}</span>
                <strong>${team.score}</strong>
              </div>
              <div class="dock-actions">
                <button class="team-score-btn" data-action="score-adjust" data-team-index="${index}" data-delta="5">+5</button>
                <button class="team-score-btn" data-action="score-adjust" data-team-index="${index}" data-delta="10">+10</button>
                <button class="team-score-btn is-minus" data-action="score-adjust" data-team-index="${index}" data-delta="-5">-5</button>
                <button class="team-score-btn is-minus" data-action="score-adjust" data-team-index="${index}" data-delta="-10">-10</button>
              </div>
            </div>
          `).join("")}
        </div>
      </aside>
    `;
  }

  function renderBoardScreen() {
    return `
      <section class="game-screen">
        ${renderGameHud()}
        ${renderScoreStrip()}
        <section class="game-main">
          <div class="game-board-wrap">${renderBoardGrid()}</div>
          <div class="game-dock-wrap">${renderTeacherDock()}</div>
        </section>
      </section>
    `;
  }

  function renderEventButtons(event) {
    if (event.type === "regular") {
      return `
        <div class="event-action-grid two-up">
          <button class="choice-green" data-action="regular-correct">Right +${GAME_RULES.regularCorrectPoints}</button>
          <button class="choice-red" data-action="regular-pass">Pass -${GAME_RULES.regularPenaltyPoints}</button>
        </div>
      `;
    }

    if (event.type === "trap") {
      return `
        <div class="event-action-grid three-up">
          <button class="choice-green" data-action="trap-pass" data-points="${GAME_RULES.trapRewardOptions[0]}">+${GAME_RULES.trapRewardOptions[0]}</button>
          <button class="choice-gold" data-action="trap-pass" data-points="${GAME_RULES.trapRewardOptions[1]}">+${GAME_RULES.trapRewardOptions[1]}</button>
          <button class="choice-red" data-action="trap-pass" data-points="0">0</button>
        </div>
      `;
    }

    if (event.type === "speed") {
      return `
        <div class="event-action-grid team-pick-grid">
          ${state.teams.map((team, index) => `
            <button class="choice-blue" data-action="speed-award" data-team-index="${index}">
              ${escapeHtml(team.shortName)} +${GAME_RULES.speedRunPoints}
            </button>
          `).join("")}
        </div>
      `;
    }

    return `
      <div class="event-action-grid team-pick-grid">
        <button class="choice-gold" data-action="clover-take">Take +${GAME_RULES.cloverStealAmount}</button>
        ${state.teams.map((team, index) => `
          <button class="choice-green" data-action="clover-steal" data-team-index="${index}" ${index === event.roundOwnerIndex ? "disabled" : ""}>
            Steal ${escapeHtml(team.shortName)}
          </button>
        `).join("")}
      </div>
    `;
  }

  function renderModal() {
    const event = state.activeEvent;
    if (!event) {
      return "";
    }

    const eventImage = IMAGE_ASSETS.event[event.type];
    const timed = event.timerDuration > 0;
    const timerClass = timed && event.timerRemaining <= 5 ? "event-timer is-warning" : "event-timer";
    const teamIndex = event.type === "regular" ? event.answeringTeamIndex : event.roundOwnerIndex;
    const teamName = state.teams[teamIndex].name;

    return `
      <div class="modal-backdrop">
        <section class="event-modal">
          <div class="event-head">
            <div>
              <span class="event-badge event-${event.type}">${escapeHtml(TILE_LABELS[event.type])}</span>
              <div class="event-team-banner">${escapeHtml(teamName)}</div>
            </div>
            <div class="${timerClass}">
              <span>${timed ? escapeHtml(getTimerLabel()) : "Ready"}</span>
              <strong>${timed ? event.timerRemaining : "--"}</strong>
              ${timed ? `
                <div class="event-timer-controls">
                  <button class="mini-btn" data-action="timer-start">Start</button>
                  <button class="mini-btn" data-action="timer-pause">Pause</button>
                  <button class="mini-btn" data-action="timer-reset">Reset</button>
                </div>
              ` : ""}
            </div>
          </div>

          <div class="event-grid">
            <figure class="event-media">
              <img src="${eventImage.src}" alt="${escapeHtml(eventImage.alt)}" class="feature-image" />
            </figure>
            <div class="event-copy">
              <p class="event-prompt">${escapeHtml(event.payload.prompt)}</p>
              ${event.type === "clover" ? "" : `
                <div class="event-answer">Key: ${escapeHtml(event.payload.answer)}</div>
              `}
              ${renderEventButtons(event)}
              <div class="event-tools">
                <button class="ghost-btn" data-action="resolve-no-points">Use 0</button>
                <button class="ghost-btn" data-action="cancel-event">Back tile</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderEndScreen() {
    const winner = getWinningTeam();
    const orderedTeams = [...state.teams].sort((left, right) => right.score - left.score);

    return `
      <section class="scene stage-screen end-screen">
        <div class="stage-card end-card">
          <div class="end-copy">
            ${renderBrandMark()}
            <p class="step-kicker">Winner</p>
            <h1 class="mega-title">${escapeHtml(winner ? winner.name : "No team")}</h1>
            <div class="winner-coins">${winner ? winner.score : 0} coins</div>
            <div class="final-list">
              ${orderedTeams.map((team) => `
                <div class="final-row">
                  <span>${escapeHtml(team.name)}</span>
                  <strong>${team.score}</strong>
                </div>
              `).join("")}
            </div>
            <div class="button-row big-row">
              <button class="primary-btn jumbo-btn" data-action="play-again">Play again</button>
            </div>
          </div>
          <figure class="hero-art winner-art">
            <img src="${IMAGE_ASSETS.winner.src}" alt="${escapeHtml(IMAGE_ASSETS.winner.alt)}" class="feature-image" />
          </figure>
        </div>
      </section>
    `;
  }

  function renderMain() {
    if (state.phase === "welcome") {
      return renderWelcomeScreen();
    }
    if (state.phase === "grade") {
      return renderGradeScreen();
    }
    if (state.phase === "teams") {
      return renderTeamsScreen();
    }
    if (state.phase === "tutorial") {
      return renderTutorialScreen();
    }
    if (state.phase === "board") {
      return renderBoardScreen();
    }
    return renderEndScreen();
  }

  function render() {
    const app = document.getElementById("app");
    document.body.dataset.phase = state.phase;
    document.body.dataset.modal = state.activeEvent ? "open" : "closed";
    app.innerHTML = `
      ${renderMain()}
      ${renderModal()}
    `;
  }

  function buildPreviewEvent(type) {
    const modeData = getModeData();

    if (type === "regular") {
      return {
        tileId: 0,
        type,
        payload: modeData.regular[0],
        roundOwnerIndex: 0,
        answeringTeamIndex: 0,
        timerDuration: GAME_RULES.regularTimerSeconds,
        timerRemaining: GAME_RULES.regularTimerSeconds,
        timerRunning: false
      };
    }

    if (type === "trap") {
      return {
        tileId: 0,
        type,
        payload: {
          prompt: TRAP_PROMPTS[0],
          answer: "Teacher decides."
        },
        roundOwnerIndex: 0,
        answeringTeamIndex: 0,
        timerDuration: GAME_RULES.trapTimerSeconds,
        timerRemaining: GAME_RULES.trapTimerSeconds,
        timerRunning: false
      };
    }

    if (type === "speed") {
      return {
        tileId: 0,
        type,
        payload: modeData.speed[0],
        roundOwnerIndex: 0,
        answeringTeamIndex: 0,
        timerDuration: 0,
        timerRemaining: 0,
        timerRunning: false
      };
    }

    if (type === "clover") {
      return {
        tileId: 0,
        type,
        payload: {
          prompt: `Take ${GAME_RULES.cloverStealAmount} or steal ${GAME_RULES.cloverStealAmount}.`,
          answer: "Steal up to the score they have."
        },
        roundOwnerIndex: 0,
        answeringTeamIndex: 0,
        timerDuration: 0,
        timerRemaining: 0,
        timerRunning: false
      };
    }

    return null;
  }

  function applyPreviewScreen() {
    const searchParams = new URLSearchParams(window.location.search);
    const screen = searchParams.get("screen");
    const modal = searchParams.get("modal");
    const grade = searchParams.get("grade");
    const teams = Number(searchParams.get("teams"));

    state.setupMode = grade === "sixth" ? "sixth" : "fifth";
    if (Number.isFinite(teams) && teams >= 2 && teams <= 8) {
      state.setupTeamCount = teams;
    }

    if (screen === "grade") {
      state.phase = "grade";
      return true;
    }

    if (screen === "teams") {
      state.phase = "teams";
      return true;
    }

    if (screen === "tutorial") {
      prepareGame();
      state.phase = "tutorial";
      return true;
    }

    if (screen === "board") {
      prepareGame();
      state.phase = "board";
      if (modal) {
        state.activeEvent = buildPreviewEvent(modal);
      }
      return true;
    }

    if (screen === "end") {
      prepareGame();
      state.phase = "end";
      state.teams.forEach((team, index) => {
        team.score = (state.teams.length - index) * 10;
      });
      return true;
    }

    return false;
  }

  function handleButtonAction(target) {
    const action = target.dataset.action;
    if (!action) {
      return;
    }

    if (action === "go-grade") {
      state.phase = "grade";
      render();
      return;
    }

    if (action === "back-welcome") {
      state.phase = "welcome";
      render();
      return;
    }

    if (action === "select-mode") {
      state.setupMode = target.dataset.mode;
      state.phase = "teams";
      render();
      return;
    }

    if (action === "back-grade") {
      state.phase = "grade";
      render();
      return;
    }

    if (action === "select-teams") {
      state.setupTeamCount = Number(target.dataset.count);
      prepareGame();
      state.phase = "tutorial";
      render();
      return;
    }

    if (action === "back-teams") {
      state.phase = "teams";
      render();
      return;
    }

    if (action === "tutorial-next") {
      state.tutorialIndex = Math.min(tutorialSlides.length - 1, state.tutorialIndex + 1);
      render();
      return;
    }

    if (action === "tutorial-prev") {
      state.tutorialIndex = Math.max(0, state.tutorialIndex - 1);
      render();
      return;
    }

    if (action === "tutorial-start") {
      state.phase = "board";
      render();
      return;
    }

    if (action === "preview-sound") {
      const sound = target.dataset.sound;
      if (sound === "tick") {
        Audio.previewTickPattern();
      } else {
        Audio.playSfx(sound);
      }
      return;
    }

    if (action === "open-tile") {
      openTile(Number(target.dataset.tileId));
      return;
    }

    if (action === "timer-start") {
      startTimer();
      return;
    }

    if (action === "timer-pause") {
      pauseTimer();
      return;
    }

    if (action === "timer-reset") {
      resetTimer();
      return;
    }

    if (action === "regular-correct") {
      handleRegularCorrect();
      return;
    }

    if (action === "regular-pass") {
      handleRegularPass();
      return;
    }

    if (action === "trap-pass") {
      handleTrapResult(Number(target.dataset.points));
      return;
    }

    if (action === "speed-award") {
      handleSpeedAward(Number(target.dataset.teamIndex));
      return;
    }

    if (action === "clover-take") {
      handleCloverTake();
      return;
    }

    if (action === "clover-steal") {
      handleCloverSteal(Number(target.dataset.teamIndex));
      return;
    }

    if (action === "score-adjust") {
      adjustScore(Number(target.dataset.teamIndex), Number(target.dataset.delta));
      render();
      return;
    }

    if (action === "prev-turn") {
      changeTurn("prev");
      return;
    }

    if (action === "next-turn") {
      changeTurn("next");
      return;
    }

    if (action === "resolve-no-points") {
      resolveActiveTile();
      return;
    }

    if (action === "cancel-event") {
      cancelActiveEvent();
      return;
    }

    if (action === "play-again") {
      resetToWelcome();
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) {
      return;
    }

    handleButtonAction(target);
  });

  window.addEventListener("beforeunload", () => {
    stopTimer();
  });

  if (!applyPreviewScreen()) {
    render();
  } else {
    render();
  }
})(window.ShamrockData, window.ShamrockAudio);
