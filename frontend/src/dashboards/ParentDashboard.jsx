import React from 'react';
import { Card, Button, ProgressBar } from '../components/ui';
import useChildAnalytics from '../analytics/useChildAnalytics';
import { readClaimed } from '../features/rewards/claimedBadges';

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 18,
};

const titleStyle = {
  fontSize: 26,
  fontWeight: 700,
  color: '#0b1220',
};

const subtitleStyle = {
  color: '#475569',
  fontSize: 14,
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: 16,
};

const alertPill = (level) => {
  const base = {
    padding: '6px 10px',
    borderRadius: 9999,
    color: '#fff',
    fontWeight: 600,
    fontSize: 13,
  };

  switch (level) {
    case 'high':
      return { ...base, background: '#ef4444' };
    case 'medium':
      return { ...base, background: '#f59e0b' };
    default:
      return { ...base, background: '#10b981' };
  }
};

const ParentDashboard = () => {
  const child = { name: 'Alex', age: 8, lastMood: '🙂', screenTimeAvg: 2.4 };

  const { moodFrequency, weeklyMoodCounts, streak, riskFlags, gamesSummary, activitySummary, recentMoods } = useChildAnalytics();

  // Simple derived values for charts
  const moodTotals = (weeklyMoodCounts.days || []).map((d) => {
    const c = weeklyMoodCounts.counts[d] || {};
    return Object.values(c).reduce((s, v) => s + v, 0);
  });
  const moodMax = Math.max(1, ...moodTotals);

  const activityMax = Math.max(1, ...(Object.values(activitySummary.counts || {}) || [0]));

  const topGames = Object.entries(gamesSummary.byKey || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const gamesMax = Math.max(1, ...topGames.map((t) => t[1]));

  // Mood counts for last 7 entries (recentMoods) and weekly totals
  const recentCounts = { happy: 0, sad: 0, angry: 0 };
  const last7 = (recentMoods || []).slice(0, 7);
  last7.forEach((r) => {
    if (r.mood === 'happy') recentCounts.happy += 1;
    if (r.mood === 'sad') recentCounts.sad += 1;
    if (r.mood === 'angry') recentCounts.angry += 1;
  });

  const weeklyTotals = { happy: 0, sad: 0, angry: 0 };
  (weeklyMoodCounts.days || []).forEach((d) => {
    const c = weeklyMoodCounts.counts[d] || {};
    weeklyTotals.happy += c['happy'] || 0;
    weeklyTotals.sad += c['sad'] || 0;
    weeklyTotals.angry += c['angry'] || 0;
  });

  const gamesPlayed = gamesSummary.totalSessions || 0;
  const totalCompletions = activitySummary.totalCompleted || 0;
  const badgeCount = (readClaimed() || []).length;

  const alerts = [];
  // alert if sad+angry in the most recent 7 entries are >= 3
  const recentLow = (recentCounts.sad || 0) + (recentCounts.angry || 0);
  if (recentLow >= 3) {
    alerts.push({ id: 'r_recent', level: 'high', title: 'Frequent low moods', message: `Sad or angry moods reported ${recentLow} times in the last ${last7.length} entries.` });
  } else if (riskFlags.level === 'high') {
    alerts.push({ id: 'r1', level: 'high', title: 'Mood risk', message: 'High proportion of low moods this week — consider checking in.' });
  } else if (riskFlags.level === 'medium') {
    alerts.push({ id: 'r2', level: 'medium', title: 'Watch mood patterns', message: 'There are some signs of low mood this week.' });
  } else {
    alerts.push({ id: 'r0', level: 'low', title: 'All good', message: 'All good — no concerning patterns detected.' });
  }

  const hasData = ((riskFlags.totalEntries || 0) > 0) || ((gamesPlayed || 0) > 0) || ((totalCompletions || 0) > 0) || ((recentMoods || []).length > 0) || (Object.keys(moodFrequency || {}).length > 0);

  if (!hasData) {
    return (
      <div>
        <header style={headerStyle}>
          <div>
            <div style={titleStyle}>Parent Dashboard</div>
            <div style={subtitleStyle}>Overview for your child — calm insights at a glance</div>
          </div>
          <div>
            <Button variant="secondary" onClick={() => alert('Manage children — placeholder')} ariaLabel="Manage children">Manage</Button>
          </div>
        </header>

        <div style={{ maxWidth: 720 }}>
          <Card title="No data yet">
            <div style={{ color: '#475569' }}>No activity available — when your child does a quick check-in, plays a short game, or completes a challenge, you'll see helpful summaries here. Try prompting a short mood check or game to get started.</div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header style={headerStyle}>
        <div>
          <div style={titleStyle}>Parent Dashboard</div>
          <div style={subtitleStyle}>Overview for your child — calm insights at a glance</div>
        </div>
        <div>
          <Button variant="secondary" onClick={() => alert('Manage children — placeholder')} ariaLabel="Manage children">Manage</Button>
        </div>
      </header>

      <div style={gridStyle}>
        <Card title="Quick stats">
          <div style={{ display: 'flex', gap: 12, flexDirection: 'column' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ fontSize: 13, color: '#64748b', width: 160 }}>Recent moods (last {recentMoods.length} entries)</div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{recentCounts.happy}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Happy</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{recentCounts.sad}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Sad</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{recentCounts.angry}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Angry</div>
                </div>
              </div>

              <div style={{ marginTop: 8, display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>Weekly moods — <span style={{ fontWeight: 700 }}>H {weeklyTotals.happy}</span> • <span style={{ fontWeight: 700 }}>S {weeklyTotals.sad}</span> • <span style={{ fontWeight: 700 }}>A {weeklyTotals.angry}</span></div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
              <div style={{ fontSize: 13, color: '#475569' }}>Challenges completed (last 7 days): <strong>{totalCompletions}</strong></div>
              <div style={{ fontSize: 13, color: '#475569' }}>Games played (total): <strong>{gamesPlayed}</strong></div>
              <div style={{ fontSize: 13, color: '#475569' }}>Badges claimed: <strong>{badgeCount}</strong></div>
            </div>
          </div>
        </Card>

        <Card title="Child Overview">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{child.name} <span style={{ fontWeight: 500, color: '#64748b' }}>({child.age})</span></div>
              <div style={{ marginTop: 6, color: '#475569' }}>Last mood: <span aria-hidden>{child.lastMood}</span></div>
            </div>
            <div style={{ width: 160 }}>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>Engagement</div>
              <ProgressBar percentage={62} color="#60a5fa" height={10} ariaLabel="Engagement level" />
            </div>
          </div>
        </Card>

        <Card title="Mood trends (weekly)">
          <div style={{ color: '#475569', marginBottom: 12 }}>
            Weekly summary of check-ins. Bars show number of mood entries per day.
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'end', height: 96 }}>
            {(weeklyMoodCounts.days || []).map((d, i) => {
              const total = moodTotals[i] || 0;
              const pct = Math.round((total / moodMax) * 100);
              const weekday = new Date(d).toLocaleDateString(undefined, { weekday: 'short' });
              return (
                <div key={d} style={{ textAlign: 'center', width: 28 }}>
                  <div style={{ height: 64, display: 'flex', alignItems: 'end', justifyContent: 'center' }}>
                    <div style={{ width: 20, height: `${pct}%`, background: '#60a5fa', borderRadius: 6, transition: 'height 400ms' }} />
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11, color: '#475569' }}>{weekday}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: '#0f172a', fontWeight: 700 }}>Most frequent mood: <span style={{ fontWeight: 500 }}>{Object.keys(moodFrequency || {}).sort((a,b)=> (moodFrequency[b]||0)-(moodFrequency[a]||0))[0] || '—'}</span></div>
            <div style={{ fontSize: 13, color: '#64748b' }}>Streak: <strong>{streak} days</strong></div>
          </div>
        </Card>

        <Card title="Activity completion">
          <div style={{ color: '#475569', marginBottom: 8 }}>Daily challenge completions (last 7 days)</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'end', height: 64 }}>
            {(activitySummary.days || []).map((d) => {
              const val = activitySummary.counts[d] || 0;
              const pct = Math.round((val / activityMax) * 100);
              const weekday = new Date(d).toLocaleDateString(undefined, { weekday: 'short' });
              return (
                <div key={d} style={{ textAlign: 'center', width: 28 }}>
                  <div style={{ height: 48, display: 'flex', alignItems: 'end', justifyContent: 'center' }}>
                    <div style={{ width: 20, height: `${pct}%`, background: '#34d399', borderRadius: 6, transition: 'height 400ms' }} />
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11, color: '#475569' }}>{weekday}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 13, color: '#0f172a', fontWeight: 700 }}>Completion rate: <span style={{ fontWeight: 500 }}>{activitySummary.completionRate}%</span></div>
            <div style={{ fontSize: 13, color: '#64748b' }}>{activitySummary.totalCompleted} completions</div>
          </div>
        </Card>

        <Card title="Game engagement">
          <div style={{ color: '#475569', marginBottom: 8 }}>Recent game sessions and activity</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 13, color: '#64748b' }}>Total sessions: <strong>{gamesSummary.totalSessions}</strong></div>
            {topGames.map(([key, count]) => {
              const pct = Math.round((count / gamesMax) * 100);
              const label = key.replace(/[^a-z0-9_-]/gi, '').slice(0, 18) || key;
              return (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 140, fontSize: 13, color: '#475569' }}>{label}</div>
                  <div style={{ flex: 1, height: 10, background: '#e6eef8', borderRadius: 6 }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#60a5fa', borderRadius: 6 }} />
                  </div>
                  <div style={{ width: 40, textAlign: 'right', fontSize: 13, color: '#64748b' }}>{count}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Alerts">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {alerts.map((a) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={alertPill(a.level)}>{a.level.toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{a.title}</div>
                    <div style={{ color: '#64748b', fontSize: 13 }}>{a.message}</div>
                  </div>
                </div>
                <div>
                  <Button variant="secondary" onClick={() => alert(`Acknowledge ${a.id} — placeholder`)} ariaLabel={`Acknowledge alert ${a.id}`}>Acknowledge</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Screen time">
          <div style={{ color: '#475569' }}>
            Daily average: <strong>{child.screenTimeAvg} hrs</strong>
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ marginBottom: 8 }}>
              <ProgressBar percentage={Math.min(100, (child.screenTimeAvg / 6) * 100)} color="#34d399" height={10} ariaLabel="Screen time" />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="primary" onClick={() => alert('Set limits — placeholder')} ariaLabel="Set limits">Set limits</Button>
              <Button variant="secondary" onClick={() => alert('View details — placeholder')} ariaLabel="View screen time details">Details</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ParentDashboard;
