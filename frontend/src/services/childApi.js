import api from './api';

const MOOD_KEY = 'mood_checkins_v1';
const GAME_PREFIX = 'game_';
const COMPLETIONS_PREFIX = 'daily_challenge_completed_';

function saveMoodLocal(entry) {
  try {
    const raw = localStorage.getItem(MOOD_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(entry);
    localStorage.setItem(MOOD_KEY, JSON.stringify(list));
  } catch (err) {
    // ignore
  }
}

export async function saveMood(mood) {
  const payload = { emotion: mood, intensity: 5, time_of_day: 'morning', notes: '' };

  try {
    const res = await api.post('/api/emotion-entries/', payload);
    const data = res.data;
    // cache a normalized local entry for quick retrieval
    const saved = { mood: data.emotion || mood, timestamp: data.created_at || new Date().toISOString(), source: 'server' };
    saveMoodLocal(saved);
    // return the server payload (keeps previous API shape: { emotion, created_at, ... })
    return data;
  } catch (err) {
    const local = { mood, timestamp: new Date().toISOString(), source: 'local' };
    saveMoodLocal(local);
    return local;
  }
}

export async function getMoodHistory() {
  try {
    const res = await api.get('/api/emotion-entries/?ordering=-created_at');
    const payload = res.data;
    const list = Array.isArray(payload) ? payload : payload.results || [];
    return list.map((e) => ({ mood: e.emotion, timestamp: e.created_at }));
  } catch (err) {
    try {
      const raw = localStorage.getItem(MOOD_KEY);
      if (!raw) return [];
      const list = JSON.parse(raw);
      return list;
    } catch (e) {
      return [];
    }
  }
}

export async function saveGameSession(gameName, score) {
  const payload = { game_key: gameName, score };
  try {
    const res = await api.post('/api/game-sessions/', payload);
    const g = res.data;
    const saved = { key: g.game_key || gameName, score: g.score || score, timestamp: g.created_at || new Date().toISOString(), source: 'server' };
    // also persist a simple local record for offline
    try {
      localStorage.setItem(GAME_PREFIX + saved.timestamp, JSON.stringify(saved));
    } catch (e) {}
    return saved;
  } catch (err) {
    const saved = { key: gameName, score, timestamp: new Date().toISOString(), source: 'local' };
    try {
      localStorage.setItem(GAME_PREFIX + saved.timestamp, JSON.stringify(saved));
    } catch (e) {}
    return saved;
  }
}

export async function getParentAnalytics() {
  try {
    const [moodsRes, gamesRes] = await Promise.all([
      api.get('/api/emotion-entries/?ordering=-created_at'),
      api.get('/api/game-sessions/?ordering=-created_at'),
    ]);

    const moodsPayload = moodsRes.data;
    const gamesPayload = gamesRes.data;
    const moodEntries = Array.isArray(moodsPayload) ? moodsPayload : (moodsPayload?.results || []);
    const gameSessions = Array.isArray(gamesPayload) ? gamesPayload : (gamesPayload?.results || []);

    return {
      moodEntries: moodEntries.map((entry) => ({
        mood: entry.emotion,
        timestamp: entry.created_at,
      })),
      gameSessions: gameSessions.map((session) => ({
        key: session.game_key,
        score: session.score,
        duration_seconds: session.duration_seconds,
        timestamp: session.created_at,
      })),
      completions: [],
    };
  } catch (err) {
    // Build analytics from local storage fallback
    const moods = [];
    try {
      const raw = localStorage.getItem(MOOD_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.forEach((e) => moods.push({ mood: e.mood, timestamp: e.timestamp }));
    } catch (e) {}

    const games = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(GAME_PREFIX)) {
          try {
            const val = JSON.parse(localStorage.getItem(key));
            games.push(val);
          } catch (err) {}
        }
      }
    } catch (e) {}

    const completions = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(COMPLETIONS_PREFIX)) {
          try {
            const val = JSON.parse(localStorage.getItem(key));
            completions.push({ day: key.slice(COMPLETIONS_PREFIX.length), ...val });
          } catch (err) {}
        }
      }
    } catch (e) {}

    return { moodEntries: moods, gameSessions: games, completions };
  }
}

const childApi = {
  saveMood,
  getMoodHistory,
  saveGameSession,
  getParentAnalytics,
};

export default childApi;
