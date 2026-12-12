window.ShamrockSync = ((Core) => {
  const STORAGE_KEY = "shamrock-sabotage-state-v3";
  const CHANNEL_NAME = "shamrock-sabotage-sync-v3";

  function parseStoredState(value) {
    if (!value) {
      return Core.createInitialState();
    }

    try {
      return Core.normalizeState(JSON.parse(value));
    } catch (_error) {
      return Core.createInitialState();
    }
  }

  function createStore(options = {}) {
    const role = options.role || "viewer";
    const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL_NAME) : null;
    const listeners = new Set();
    let state = parseStoredState(window.localStorage.getItem(STORAGE_KEY));

    function emit(previousState) {
      listeners.forEach((listener) => listener(state, previousState));
    }

    function applyState(nextState, config = {}) {
      const { broadcast = true, persist = true } = config;
      const normalized = Core.normalizeState(nextState);
      const serialized = JSON.stringify(normalized);
      const previousSerialized = JSON.stringify(state);

      if (serialized === previousSerialized) {
        return false;
      }

      const previousState = state;
      state = normalized;

      if (persist) {
        window.localStorage.setItem(STORAGE_KEY, serialized);
      }

      if (broadcast && channel) {
        channel.postMessage(normalized);
      }

      emit(previousState);
      return true;
    }

    function update(updater) {
      return applyState(updater(state));
    }

    if (channel) {
      channel.addEventListener("message", (event) => {
        applyState(event.data, { broadcast: false, persist: false });
      });
    }

    window.addEventListener("storage", (event) => {
      if (event.key !== STORAGE_KEY || !event.newValue) {
        return;
      }

      applyState(parseStoredState(event.newValue), { broadcast: false, persist: false });
    });

    if (role === "controller") {
      window.setInterval(() => {
        update((currentState) => Core.advanceTimer(currentState, Date.now()));
      }, 250);
    }

    return {
      getState() {
        return state;
      },
      update,
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      }
    };
  }

  return {
    STORAGE_KEY,
    createStore
  };
})(window.ShamrockCore);
