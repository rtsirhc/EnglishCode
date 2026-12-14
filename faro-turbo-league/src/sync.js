// Cross-window real-time sync between TV 1 (Arena) and TV 2 (Power Engineers Console)
// Same-browser, same-origin transport with storage fallback and reload recovery.

const CHANNEL_NAME = "faro-turbo-league-v1";
const SNAPSHOT_KEY = "faro-turbo-league-snapshot-v1";
const ACTIVE_MATCH_KEY = "faro-turbo-league-active-v1";
const LEADERBOARD_KEY = "faro-turbo-league-day-board-v1";

export const TEAMS = [
  {
    id: 0,
    key: "red",
    name: "RED",
    color: "#ff3b5c",
    hex: 0xff3b5c,
    glow: "#ff6b81",
    dark: "#4a0d1a",
    side: "orange",
  },
  {
    id: 1,
    key: "blue",
    name: "BLUE",
    color: "#29b6ff",
    hex: 0x29b6ff,
    glow: "#70d6ff",
    dark: "#0b2a47",
    side: "blue",
  },
  {
    id: 2,
    key: "green",
    name: "GREEN",
    color: "#22e58a",
    hex: 0x22e58a,
    glow: "#6bffb8",
    dark: "#0a3a24",
    side: "blue",
  },
  {
    id: 3,
    key: "yellow",
    name: "GOLD",
    color: "#ffc928",
    hex: 0xffc928,
    glow: "#ffe27a",
    dark: "#473405",
    side: "orange",
  },
];

export const POWERS = {
  boost: {
    id: "boost",
    name: "MEGA BOOST",
    icon: "⚡",
    color: "#ffc928",
    target: "self",
    duration: 3.8,
    short: "Turbo speed",
  },
  freeze: {
    id: "freeze",
    name: "FREEZE 3s",
    icon: "❄️",
    color: "#4de1ff",
    target: "rival",
    duration: 3.0,
    short: "Stop a rival for 3s",
  },
  reverse: {
    id: "reverse",
    name: "REVERSE 5s",
    icon: "🔄",
    color: "#c76bff",
    target: "rival",
    duration: 5.0,
    short: "Flip rival controls",
  },
  shield: {
    id: "shield",
    name: "SHIELD",
    icon: "🛡️",
    color: "#22e58a",
    target: "self",
    duration: 8.0,
    short: "Block next attack",
  },
  shockwave: {
    id: "shockwave",
    name: "SHOCKWAVE",
    icon: "💥",
    color: "#ff6b35",
    target: "area",
    duration: 1.0,
    short: "Blast nearby cars",
  },
};

export const POWER_LIST = Object.values(POWERS);

export const MODES = [
  {
    id: "race",
    title: "Faro Grand Prix",
    badge: "RACE",
    icon: "🏁",
    accent: "#29b6ff",
    desc: "Race tiny cars through Instituto Faro: giant classroom, notebook ramp, Farito lighthouse & Saltillo skyline.",
  },
  {
    id: "soccer",
    title: "Courtyard Soccer",
    badge: "2 vs 2",
    icon: "⚽",
    accent: "#22e58a",
    desc: "Blue & Green vs Red & Gold in the Faro patio stadium! Blast the giant ball into the net.",
  },
  {
    id: "crown",
    title: "King of the Crown",
    badge: "FREE FOR ALL",
    icon: "👑",
    accent: "#ffc928",
    desc: "Grab the golden crown on the Faro plaza. Ram or freeze the leader to steal it!",
  },
];

// Each TV pair owns a room. Transport IDs prevent BroadcastChannel + storage
// from executing the same command twice. Snapshots never overwrite commands.
export function getRoom() {
  const room =
    new URLSearchParams(window.location.search).get("room") || "classroom";
  return room.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "classroom";
}

export function createSyncBus(onMessage) {
  const room = getRoom();
  const channelName = `${CHANNEL_NAME}:${room}`;
  const stateKey = `${SNAPSHOT_KEY}:${room}`;
  const eventKey = `${stateKey}:event`;
  const sender = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const seen = new Set();
  let sequence = 0;
  let channel = null;
  const receive = (payload) => {
    if (
      !payload ||
      payload.room !== room ||
      payload.sender === sender ||
      !payload.id ||
      seen.has(payload.id)
    )
      return;
    seen.add(payload.id);
    if (seen.size > 512) seen.delete(seen.values().next().value);
    onMessage(payload);
  };
  try {
    channel = new BroadcastChannel(channelName);
    channel.onmessage = (event) => receive(event.data);
  } catch {
    /* Safari 14 uses the storage transport below. */
  }
  const onStorage = (event) => {
    if ((event.key === stateKey || event.key === eventKey) && event.newValue) {
      try {
        receive(JSON.parse(event.newValue));
      } catch {
        /* Ignore corrupt storage. */
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return {
    room,
    send(msg) {
      const payload = {
        ...msg,
        room,
        sender,
        id: `${sender}:${++sequence}`,
        ts: Date.now(),
      };
      try {
        channel?.postMessage(payload);
      } catch {
        /* Storage remains available. */
      }
      try {
        localStorage.setItem(
          msg.type === "STATE_SNAPSHOT" ? stateKey : eventKey,
          JSON.stringify(payload),
        );
      } catch {
        /* BC still works with storage disabled. */
      }
      return payload.id;
    },
    readLastSnapshot() {
      try {
        const value = JSON.parse(localStorage.getItem(stateKey) || "null");
        return value && Date.now() - value.ts < 5000 ? value.state : null;
      } catch {
        return null;
      }
    },
    destroy() {
      window.removeEventListener("storage", onStorage);
      channel?.close();
    },
  };
}

export function loadDayLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveDayLeaderboardEntry(entry) {
  const list = loadDayLeaderboard();
  list.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    group: entry.group || "Group",
    grade: entry.grade || 1,
    mode: entry.mode || "race",
    winner: entry.winner || "RED",
    score: Number(entry.score) || 0,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  });
  const trimmed = list.slice(0, 20);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
  return trimmed;
}

export function clearDayLeaderboard() {
  try {
    localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // ignore
  }
  return [];
}

// Active match recovery across accidental page reloads (keeps score, laps, timer & teams).
export function saveActiveMatch(room, state) {
  try {
    localStorage.setItem(
      `${ACTIVE_MATCH_KEY}:${room}`,
      JSON.stringify({ ts: Date.now(), state }),
    );
  } catch {
    // ignore quota errors
  }
}

export function loadActiveMatch(room, maxAgeMs = 30 * 60 * 1000) {
  try {
    const raw = localStorage.getItem(`${ACTIVE_MATCH_KEY}:${room}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.state || Date.now() - parsed.ts > maxAgeMs) return null;
    return parsed.state;
  } catch {
    return null;
  }
}

export function clearActiveMatch(room) {
  try {
    localStorage.removeItem(`${ACTIVE_MATCH_KEY}:${room}`);
  } catch {
    // ignore
  }
}
