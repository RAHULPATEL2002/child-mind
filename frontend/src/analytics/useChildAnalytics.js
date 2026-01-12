// Simple analytics hook reading localStorage
// Exports a function useChildAnalytics() that returns { moodFrequency, weeklyMoodCounts, streak, riskFlags, gamesSummary }

import { useEffect, useMemo, useState } from 'react';

const MOOD_KEY = 'mood_checkins_v1';
const GAME_PREFIX = 'game_'; // read game_* keys for engagement
const CHALLENGE_COMPLETED_PREFIX = 'daily_challenge_completed_'; // YYYY-MM-DD

function parseMoodEntries() {
  try {
    const raw = localStorage.getItem(MOOD_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.map((e) => ({ mood: e.mood, timestamp: e.timestamp }));
  } catch (err) {
    console.error('Failed to parse mood entries', err);
    return [];
  }
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function isoDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export default function useChildAnalytics() {
  const [rawMoods, setRawMoods] = useState([]);
  const [rawGames, setRawGames] = useState([]);
  const [rawCompletions, setRawCompletions] = useState([]);

  useEffect(() => {
    // load on mount (try server, fallback to local cache)
    let mounted = true;

    async function load() {
        // Try to load consolidated analytics from server, otherwise build from local storage
      try {
        const data = await (await import('../services/childApi')).default.getParentAnalytics();
        if (!mounted) return;

        const moods = data.moodEntries || [];
        const games = data.gameSessions || [];
        const completions = data.completions || [];

        setRawMoods(moods.map((e) => ({ mood: e.mood || e.emotion, timestamp: e.timestamp || e.created_at })));
        setRawGames(games.map((g) => ({ key: g.key || g.game_key || 'unknown', score: g.score, duration_seconds: g.duration_seconds, created_at: g.timestamp || g.created_at })));
        setRawCompletions(completions.map((c) => ({ day: c.day, ...c })));
      } catch (err) {
        // fallback to previous local-loading behavior
        // moods
        if (!mounted) return;
        setRawMoods(parseMoodEntries());

        // game sessions
        try {
          const games = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(GAME_PREFIX)) {
              try {
                const val = JSON.parse(localStorage.getItem(key));
                games.push({ key, ...val });
              } catch (err) {
                // ignore
              }
            }
          }
          if (mounted) setRawGames(games);
        } catch (e) {
          // ignore
        }

        // completions (still local for now)
        try {
          const completions = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(CHALLENGE_COMPLETED_PREFIX)) {
              try {
                const val = JSON.parse(localStorage.getItem(key));
                completions.push({ day: key.slice(CHALLENGE_COMPLETED_PREFIX.length), ...val });
              } catch (err) {
                // ignore malformed
              }
            }
          }
          if (mounted) setRawCompletions(completions);
        } catch (err) {
          // ignore
        }
      }
    }

    load();

    // listen to storage to update across tabs
    const onStorage = (e) => {
      if (!e.key) return;
      if (e.key === MOOD_KEY) setRawMoods(parseMoodEntries());
      if (e.key && e.key.startsWith(GAME_PREFIX)) {
        // reload game entries
        const games = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(GAME_PREFIX)) {
            try {
              const val = JSON.parse(localStorage.getItem(key));
              games.push({ key, ...val });
            } catch (err) {}
          }
        }
        setRawGames(games);
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      mounted = false;
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const weeklyMoodCounts = useMemo(() => {
    // last 7 days counts per mood
    const end = new Date();
    const days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(end.getDate() - (6 - i)); // oldest to newest
      return d.toISOString().slice(0, 10);
    });

    const counts = {};
    days.forEach((day) => { counts[day] = {}; });

    rawMoods.forEach((entry) => {
      const day = isoDay(entry.timestamp);
      if (day in counts) {
        counts[day][entry.mood] = (counts[day][entry.mood] || 0) + 1;
      }
    });

    return { days, counts };
  }, [rawMoods]);

  const moodFrequency = useMemo(() => {
    const freq = {};
    rawMoods.forEach((e) => { freq[e.mood] = (freq[e.mood] || 0) + 1; });
    return freq;
  }, [rawMoods]);

  const streak = useMemo(() => {
    // count consecutive days with any mood entry up to today
    const daysWith = new Set(rawMoods.map((m) => isoDay(m.timestamp)));
    let s = 0;
    let cur = new Date();
    while (true) {
      const day = cur.toISOString().slice(0, 10);
      if (daysWith.has(day)) {
        s += 1;
        cur.setDate(cur.getDate() - 1);
      } else break;
    }
    return s;
  }, [rawMoods]);

  const riskFlags = useMemo(() => {
    // simple heuristic: if 'sad' count in last 7 days > threshold, flag
    const last7 = weeklyMoodCounts.days;
    let sadCount = 0;
    last7.forEach((day) => {
      const dayCounts = weeklyMoodCounts.counts[day] || {};
      sadCount += dayCounts['sad'] || 0;
    });
    const totalEntries = rawMoods.filter((m) => {
      const d = isoDay(m.timestamp);
      return weeklyMoodCounts.days.includes(d);
    }).length;

    let level = 'low';
    if (totalEntries === 0) level = 'low';
    else {
      const sadPct = (sadCount / totalEntries) * 100;
      if (sadPct > 40) level = 'high';
      else if (sadPct > 20) level = 'medium';
      else level = 'low';
    }

    return { sadCount, totalEntries, level };
  }, [weeklyMoodCounts, rawMoods]);

  const gamesSummary = useMemo(() => {
    // summarize games played counts by game key
    const counts = {};
    rawGames.forEach((g) => {
      const key = g.key || 'unknown_game';
      counts[key] = (counts[key] || 0) + 1;
    });
    return { totalSessions: rawGames.length, byKey: counts };
  }, [rawGames]);

  const activitySummary = useMemo(() => {
    // last 7 days completions
    const days = weeklyMoodCounts.days;
    const counts = {};
    days.forEach((d) => { counts[d] = 0; });
    rawCompletions.forEach((c) => {
      if (counts[c.day] !== undefined) counts[c.day] += 1;
    });
    const totalCompleted = rawCompletions.filter((c) => days.includes(c.day)).length;
    const completionRate = Math.round((totalCompleted / days.length) * 100);
    return { days, counts, totalCompleted, completionRate };
  }, [rawCompletions, weeklyMoodCounts]);

  // recent moods (most recent entries, up to 7)
  const recentMoods = useMemo(() => rawMoods.slice(0, 7).map((m) => ({ mood: m.mood, timestamp: m.timestamp })), [rawMoods]);

  return { moodFrequency, weeklyMoodCounts, streak, riskFlags, gamesSummary, activitySummary, recentMoods, refresh: () => { setRawMoods(parseMoodEntries()); } };
}
