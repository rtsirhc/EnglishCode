// Cross-window real-time sync between TV 1 (Arena) and TV 2 (Power Engineers Console)
// Uses BroadcastChannel (0ms local in same browser) + localStorage snapshot for reload resilience.

const CHANNEL_NAME = 'faro-turbo-league-v1';
const SNAPSHOT_KEY = 'faro-turbo-league-snapshot-v1';
const LEADERBOARD_KEY = 'faro-turbo-league-day-board-v1';

export const TEAMS = [
  { id: 0, key: 'red', name: 'RED', color: '#ff3b5c', hex: 0xff3b5c, glow: '#ff6b81', dark: '#4a0d1a', side: 'orange' },
  { id: 1, key: 'blue', name: 'BLUE', color: '#29b6ff', hex: 0x29b6ff, glow: '#70d6ff', dark: '#0b2a47', side: 'blue' },
  { id: 2, key: 'green', name: 'GREEN', color: '#22e58a', hex: 0x22e58a, glow: '#6bffb8', dark: '#0a3a24', side: 'blue' },
  { id: 3, key: 'yellow', name: 'GOLD', color: '#ffc928', hex: 0xffc928, glow: '#ffe27a', dark: '#473405', side: 'orange' },
];

export const POWERS = {
  boost: {
    id: 'boost',
    name: 'MEGA BOOST',
    icon: '⚡',
    color: '#ffc928',
    target: 'self',
    duration: 3.8,
    short: 'Turbo speed',
  },
  freeze: {
    id: 'freeze',
    name: 'FREEZE 3s',
    icon: '❄️',
    color: '#4de1ff',
    target: 'rival',
    duration: 3.0,
    short: 'Stop a rival for 3s',
  },
  reverse: {
    id: 'reverse',
    name: 'REVERSE 5s',
    icon: '🔄',
    color: '#c76bff',
    target: 'rival',
    duration: 5.0,
    short: 'Flip rival controls',
  },
  shield: {
    id: 'shield',
    name: 'SHIELD',
    icon: '🛡️',
    color: '#22e58a',
    target: 'self',
    duration: 8.0,
    short: 'Block next attack',
  },
  shockwave: {
    id: 'shockwave',
    name: 'SHOCKWAVE',
    icon: '💥',
    color: '#ff6b35',
    target: 'area',
    duration: 1.0,
    short: 'Blast nearby cars',
  },
};

export const POWER_LIST = Object.values(POWERS);

export const MODES = [
  {
    id: 'race',
    title: 'Faro Micro Grand Prix',
    badge: 'RACE',
    icon: '🏁',
    accent: '#29b6ff',
    desc: 'Race tiny cars through Instituto Faro: giant classroom, notebook ramp, Farito lighthouse & Saltillo skyline.',
  },
  {
    id: 'soccer',
    title: 'Faro Rocket League',
    badge: '2 vs 2',
    icon: '⚽',
    accent: '#22e58a',
    desc: 'Blue & Green vs Red & Gold in the Faro patio stadium! Blast the giant ball into the net.',
  },
  {
    id: 'crown',
    title: 'King of the Crown',
    badge: 'FREE FOR ALL',
    icon: '👑',
    accent: '#ffc928',
    desc: 'Grab the golden crown on the Faro plaza. Ram or freeze the leader to steal it!',
  },
];

export function createSyncBus(onMessage) {
  let channel = null;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event.data) onMessage(event.data);
    };
  } catch {
    channel = null;
  }

  const onStorage = (event) => {
    if (event.key === SNAPSHOT_KEY && event.newValue) {
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && parsed.__event) onMessage(parsed.__event);
      } catch {
        // ignore malformed storage updates
      }
    }
  };
  window.addEventListener('storage', onStorage);

  return {
    send(msg) {
      const payload = { ...msg, ts: Date.now() };
      if (channel) {
        try {
          channel.postMessage(payload);
        } catch {
          // ignore closed channel
        }
      }
      if (msg.type === 'STATE_SNAPSHOT') {
        try {
          localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ state: msg.state, ts: payload.ts }));
        } catch {
          // ignore quota errors
        }
      } else {
        try {
          localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ __event: payload, ts: payload.ts }));
        } catch {
          // ignore
        }
      }
    },
    readLastSnapshot() {
      try {
        const raw = localStorage.getItem(SNAPSHOT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed.state || null;
      } catch {
        return null;
      }
    },
    destroy() {
      window.removeEventListener('storage', onStorage);
      if (channel) channel.close();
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
    group: entry.group || 'Group',
    grade: entry.grade || 1,
    mode: entry.mode || 'race',
    winner: entry.winner || 'RED',
    score: Number(entry.score) || 0,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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
