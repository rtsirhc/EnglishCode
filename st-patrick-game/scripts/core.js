window.ShamrockCore = ((Data) => {
  const {
    QUESTION_BANKS,
    TRAP_PROMPTS,
    TILE_COUNTS,
    GAME_RULES,
    TILE_LABELS,
    IMAGE_ASSETS
  } = Data;

  const STORAGE_VERSION = 3;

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

  function clampScore(value) {
    return Math.max(GAME_RULES.minimumScore, value);
  }

  function nextSoundCue(state, kind, name) {
    return {
      id: (state.soundCue?.id || 0) + 1,
      kind,
      name
    };
  }

  function getModeData(state, mode = state.mode || state.setupMode || "fifth") {
    return QUESTION_BANKS[mode];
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
    const modeData = QUESTION_BANKS[mode];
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

  function createInitialState() {
    return {
      version: STORAGE_VERSION,
      phase: "welcome",
      setupMode: null,
      setupTeamCount: 4,
      tutorialIndex: 0,
      mode: null,
      teams: [],
      board: [],
      currentPicker: 0,
      activeEvent: null,
      resolvedCount: 0,
      soundCue: {
        id: 0,
        kind: "sfx",
        name: null
      }
    };
  }

  function normalizeState(rawState) {
    const base = createInitialState();
    if (!rawState || typeof rawState !== "object") {
      return base;
    }

    if (rawState.version !== STORAGE_VERSION) {
      return base;
    }

    return {
      ...base,
      ...rawState
    };
  }

  function nextTeamIndex(state, index) {
    return (index + 1) % state.teams.length;
  }

  function previousTeamIndex(state, index) {
    return (index - 1 + state.teams.length) % state.teams.length;
  }

  function withSound(state, kind, name) {
    return {
      ...state,
      soundCue: nextSoundCue(state, kind, name)
    };
  }

  function prepareGame(state) {
    const nextMode = state.setupMode || "fifth";
    return {
      ...state,
      phase: "tutorial",
      tutorialIndex: 0,
      mode: nextMode,
      teams: createTeams(state.setupTeamCount),
      board: buildBoard(nextMode),
      currentPicker: 0,
      activeEvent: null,
      resolvedCount: 0
    };
  }

  function getTimerSeconds(state, now = Date.now()) {
    const event = state.activeEvent;
    if (!event || event.timerDuration <= 0) {
      return null;
    }

    if (!event.timerRunning || !event.timerEndsAt) {
      return event.timerRemaining;
    }

    return Math.max(0, Math.ceil((event.timerEndsAt - now) / 1000));
  }

  function isTimerRunning(state) {
    return Boolean(state.activeEvent && state.activeEvent.timerRunning);
  }

  function pauseTimer(state, now = Date.now()) {
    if (!state.activeEvent || state.activeEvent.timerDuration <= 0) {
      return state;
    }

    return {
      ...state,
      activeEvent: {
        ...state.activeEvent,
        timerRunning: false,
        timerEndsAt: null,
        timerRemaining: getTimerSeconds(state, now)
      }
    };
  }

  function resetTimer(state) {
    if (!state.activeEvent || state.activeEvent.timerDuration <= 0) {
      return state;
    }

    return {
      ...state,
      activeEvent: {
        ...state.activeEvent,
        timerRunning: false,
        timerEndsAt: null,
        timerRemaining: state.activeEvent.timerDuration
      }
    };
  }

  function startTimer(state, now = Date.now()) {
    if (!state.activeEvent || state.activeEvent.timerDuration <= 0 || state.activeEvent.timerRunning) {
      return state;
    }

    return {
      ...state,
      activeEvent: {
        ...state.activeEvent,
        timerRunning: true,
        timerEndsAt: now + state.activeEvent.timerRemaining * 1000
      }
    };
  }

  function adjustScore(state, teamIndex, delta) {
    return {
      ...state,
      teams: state.teams.map((team, index) => index === teamIndex
        ? { ...team, score: clampScore(team.score + delta) }
        : team)
    };
  }

  function resolveTile(state, soundName, options = {}) {
    const { keepCurrentTurn = false, consumeTile = true } = options;
    const event = state.activeEvent;
    if (!event) {
      return state;
    }

    const nextBoard = state.board.map((tile) => {
      if (!consumeTile || tile.id !== event.tileId) {
        return tile;
      }
      return tile.resolved ? tile : { ...tile, resolved: true };
    });

    const resolvedCount = consumeTile
      ? state.board.reduce((count, tile) => count + (tile.resolved || tile.id === event.tileId ? 1 : 0), 0)
      : state.resolvedCount;

    const nextState = {
      ...state,
      board: nextBoard,
      resolvedCount,
      currentPicker: keepCurrentTurn ? state.currentPicker : nextTeamIndex(state, event.roundOwnerIndex),
      activeEvent: null,
      phase: resolvedCount >= nextBoard.length ? "end" : state.phase
    };

    return soundName ? withSound(nextState, "sfx", soundName) : nextState;
  }

  function openTile(state, tileId) {
    if (state.phase !== "play" || state.activeEvent) {
      return state;
    }

    const tile = state.board.find((entry) => entry.id === tileId);
    if (!tile || tile.resolved) {
      return state;
    }

    const timerDuration = tile.type === "regular"
      ? GAME_RULES.regularTimerSeconds
      : tile.type === "trap"
        ? GAME_RULES.trapTimerSeconds
        : 0;

    return withSound({
      ...state,
      activeEvent: {
        tileId,
        type: tile.type,
        payload: tile.payload,
        roundOwnerIndex: state.currentPicker,
        answeringTeamIndex: state.currentPicker,
        timerDuration,
        timerRemaining: timerDuration,
        timerRunning: false,
        timerEndsAt: null
      }
    }, "reveal", tile.type);
  }

  function handleRegularCorrect(state) {
    if (!state.activeEvent || state.activeEvent.type !== "regular") {
      return state;
    }

    return resolveTile(
      adjustScore(state, state.activeEvent.answeringTeamIndex, GAME_RULES.regularCorrectPoints),
      "correct"
    );
  }

  function handleRegularPass(state, now = Date.now()) {
    if (!state.activeEvent || state.activeEvent.type !== "regular") {
      return state;
    }

    const pausedState = pauseTimer(state, now);
    return withSound(
      adjustScore({
        ...pausedState,
        activeEvent: {
          ...pausedState.activeEvent,
          answeringTeamIndex: nextTeamIndex(pausedState, pausedState.activeEvent.answeringTeamIndex),
          timerRemaining: pausedState.activeEvent.timerDuration,
          timerRunning: false,
          timerEndsAt: null
        }
      }, pausedState.activeEvent.answeringTeamIndex, -GAME_RULES.regularPenaltyPoints),
      "sfx",
      "wrong"
    );
  }

  function handleTrapResult(state, points) {
    if (!state.activeEvent || state.activeEvent.type !== "trap") {
      return state;
    }

    const nextState = points > 0
      ? adjustScore(state, state.activeEvent.roundOwnerIndex, points)
      : state;

    return resolveTile(nextState, points > 0 ? "correct" : "wrong");
  }

  function handleSpeedAward(state, teamIndex) {
    if (!state.activeEvent || state.activeEvent.type !== "speed") {
      return state;
    }

    return resolveTile(
      adjustScore(state, teamIndex, GAME_RULES.speedRunPoints),
      "correct"
    );
  }

  function handleCloverTake(state) {
    if (!state.activeEvent || state.activeEvent.type !== "clover") {
      return state;
    }

    return resolveTile(
      adjustScore(state, state.activeEvent.roundOwnerIndex, GAME_RULES.cloverStealAmount),
      "clover"
    );
  }

  function handleCloverSteal(state, targetIndex) {
    if (!state.activeEvent || state.activeEvent.type !== "clover" || targetIndex === state.activeEvent.roundOwnerIndex) {
      return state;
    }

    const stealAmount = Math.min(GAME_RULES.cloverStealAmount, state.teams[targetIndex].score);
    return resolveTile(
      adjustScore(
        adjustScore(state, targetIndex, -stealAmount),
        state.activeEvent.roundOwnerIndex,
        stealAmount
      ),
      stealAmount > 0 ? "clover" : "wrong"
    );
  }

  function cancelEvent(state) {
    if (!state.activeEvent) {
      return state;
    }

    return {
      ...state,
      activeEvent: null
    };
  }

  function resolveNoPoints(state) {
    if (!state.activeEvent) {
      return state;
    }

    return resolveTile(state, null);
  }

  function changeTurn(state, direction) {
    if (state.phase !== "play" || state.activeEvent || !state.teams.length) {
      return state;
    }

    return {
      ...state,
      currentPicker: direction === "next"
        ? nextTeamIndex(state, state.currentPicker)
        : previousTeamIndex(state, state.currentPicker)
    };
  }

  function nextTutorial(state, maxIndex) {
    return {
      ...state,
      tutorialIndex: Math.min(maxIndex, state.tutorialIndex + 1)
    };
  }

  function previousTutorial(state) {
    return {
      ...state,
      tutorialIndex: Math.max(0, state.tutorialIndex - 1)
    };
  }

  function startPlay(state) {
    return {
      ...state,
      phase: "play",
      activeEvent: null
    };
  }

  function advanceTimer(state, now = Date.now()) {
    if (!state.activeEvent || !state.activeEvent.timerRunning) {
      return state;
    }

    if (getTimerSeconds(state, now) > 0) {
      return state;
    }

    const pausedState = {
      ...state,
      activeEvent: {
        ...state.activeEvent,
        timerRunning: false,
        timerEndsAt: null,
        timerRemaining: 0
      }
    };

    if (pausedState.activeEvent.type === "regular") {
      return handleRegularPass(pausedState, now);
    }

    return withSound(pausedState, "sfx", "wrong");
  }

  function setPhase(state, phase) {
    return {
      ...state,
      phase
    };
  }

  return {
    STORAGE_VERSION,
    TILE_LABELS,
    IMAGE_ASSETS,
    GAME_RULES,
    createInitialState,
    normalizeState,
    prepareGame,
    getModeData,
    getTimerSeconds,
    isTimerRunning,
    setPhase,
    nextTutorial,
    previousTutorial,
    startPlay,
    openTile,
    startTimer,
    pauseTimer,
    resetTimer,
    handleRegularCorrect,
    handleRegularPass,
    handleTrapResult,
    handleSpeedAward,
    handleCloverTake,
    handleCloverSteal,
    cancelEvent,
    resolveNoPoints,
    adjustScore,
    changeTurn,
    advanceTimer,
    buildBoard,
    createTeams
  };
})(window.ShamrockData);
