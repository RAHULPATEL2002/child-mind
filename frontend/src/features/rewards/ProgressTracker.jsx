import React from 'react';
import { ProgressBar } from '../../components/ui';
import CHALLENGES from '../challenges/challengesData';


const COMPLETED_KEY_PREFIX = 'daily_challenge_completed_';

function loadCompletedEntries() {
  const entries = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(COMPLETED_KEY_PREFIX)) continue;
      const day = key.slice(COMPLETED_KEY_PREFIX.length);
      try {
        const val = JSON.parse(localStorage.getItem(key));
        if (val && val.id) entries.push({ id: val.id, timestamp: val.timestamp || null, day });
      } catch (err) {
        // ignore malformed entries
      }
    }
  } catch (err) {
    console.error('Failed to load completed entries', err);
  }

  // sort by day ascending
  entries.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  return entries;
}

function computeStreak(daysSet) {
  // Count consecutive days ending today that are present in daysSet
  let streak = 0;
  let cur = new Date();
  while (true) {
    const key = cur.toISOString().slice(0, 10);
    if (daysSet.has(key)) {
      streak += 1;
      cur.setDate(cur.getDate() - 1);
    } else break;
  }
  return streak;
}

const ProgressTracker = ({ className = '' }) => {
  const [totalCompletions, setTotalCompletions] = React.useState(0);
  const [uniqueCompletedCount, setUniqueCompletedCount] = React.useState(0);
  const [percentage, setPercentage] = React.useState(0);
  const [streak, setStreak] = React.useState(0);

  const refresh = React.useCallback(() => {
    const entries = loadCompletedEntries();

    setTotalCompletions(entries.length);

    const uniqueIds = new Set(entries.map((e) => e.id));
    setUniqueCompletedCount(uniqueIds.size);

    const pct = CHALLENGES && CHALLENGES.length > 0 ? Math.round((uniqueIds.size / CHALLENGES.length) * 100) : 0;
    setPercentage(pct);

    const daysSet = new Set(entries.map((e) => e.day));
    setStreak(computeStreak(daysSet));

    // NOTE: We intentionally do NOT auto-claim badges here. Badges must be claimed by the user from the BadgeWall.
    // This keeps user intent explicit and avoids surprising persistence of badges.
    // If additional badge hints are needed, consider computing 'earned' and surfacing that in the UI, but do not persist here.
  }, [streak]);

  React.useEffect(() => {
    refresh();

    // Listen to storage events so other tabs can update
    const onStorage = (e) => {
      if (e.key && e.key.startsWith(COMPLETED_KEY_PREFIX)) refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refresh]);

  const stars = Math.min(5, Math.round((uniqueCompletedCount / Math.max(1, CHALLENGES.length)) * 5));

  return (
    <section aria-label="Progress tracker" className={className} style={{ padding: 12, borderRadius: 12, background: '#fff', boxShadow: '0 6px 18px rgba(16,24,40,0.04)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Your progress</div>
        <div style={{ fontSize: 12, color: '#64748b' }}>{uniqueCompletedCount}/{CHALLENGES.length} challenges</div>
      </div>

      <div style={{ marginBottom: 10 }}>
        <ProgressBar percentage={percentage} color="#f59e0b" height={12} ariaLabel="Challenges progress" />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <div aria-hidden style={{ display: 'flex', gap: 6 }}>
          {Array.from({ length: stars }).map((_, i) => (
            <span key={i} style={{ fontSize: 18, color: '#f59e0b', transform: 'scale(1)', transition: 'transform 220ms ease' }}>⭐</span>
          ))}
          {stars === 0 && <span style={{ fontSize: 13, color: '#94a3b8' }}>No stars yet — keep going!</span>}
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 13, color: '#475569' }}>
          {totalCompletions} total completions
        </div>
      </div>

      <div style={{ fontSize: 13, color: '#0f172a', fontWeight: 600 }}>
        {streak > 0 ? (
          <span>🔥 {streak}-day streak! Keep it up!</span>
        ) : (
          <span>No streak yet — complete today’s challenge to start one.</span>
        )}
      </div>
    </section>
  );
};

export default ProgressTracker;
