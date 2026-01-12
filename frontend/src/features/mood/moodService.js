// Simple localStorage-backed mood service
// Functions:
// - saveMood(mood): saves { mood, timestamp } to localStorage
// - getMoodHistory(): returns an array of saved moods (most recent last)

import childApi from '../../services/childApi';

// Mood service: prefer server persistence, fall back to localStorage cache for offline.
const STORAGE_KEY = 'mood_checkins_v1';

/**
 * Helper to save locally as a cache/fallback.
 */
function saveLocal(entry) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    // ignore local failures
    console.warn('Failed to write local mood cache', err);
  }
}

/**
 * Save a mood entry to the server. If the server is unavailable, write to local cache.
 * @param {string} mood - Identifier for selected mood (e.g., 'happy')
 * @returns {Promise<object>} the saved entry (server response or local fallback)
 */
export async function saveMood(mood) {
  if (!mood || typeof mood !== 'string') {
    throw new TypeError('mood must be a non-empty string');
  }

  const payload = {
    emotion: mood,
    intensity: 5,
    time_of_day: 'morning',
    notes: '',
  };

  try {
    // dynamic require to ensure tests/mocks replace module in all scenarios
    const child = require('../../services/childApi').default;
    const res = await child.saveMood(mood);
    // Ensure we cache locally regardless of whether childApi performs caching (helps tests and offline behavior)
    try {
      const entry = res && (res.emotion || res.mood) ? { mood: res.emotion || res.mood, timestamp: res.created_at || res.timestamp || new Date().toISOString(), source: res.source || 'server' } : { mood, timestamp: new Date().toISOString(), source: 'server' };
      saveLocal(entry);
    } catch (e) {
      // ignore caching failure
    }
    return res;
  } catch (err) {
    // If something unexpected happens, ensure we fallback to local caching
    const entry = { mood, timestamp: new Date().toISOString(), source: 'local' };
    saveLocal(entry);
    return entry;
  }
}

/**
 * Get mood history from server (prefer) with local fallback.
 * @returns {Promise<Array<{ mood: string, timestamp: string }>>}
 */
export async function getMoodHistory() {
  try {
    const res = await childApi.getMoodHistory();
    return res;
  } catch (err) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list;
    } catch (e) {
      console.warn('Failed to read local mood cache', e);
      return [];
    }
  }
}

/**
 * Synchronous local-only read for components that need an immediate snapshot.
 */
export function getMoodHistoryLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list;
  } catch (err) {
    return [];
  }
}

const moodService = {
  saveMood,
  getMoodHistory,
  getMoodHistoryLocal,
};

export default moodService;
