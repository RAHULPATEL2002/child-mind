import React from 'react';
import { Card, Button, ProgressBar } from '../components/ui';
import useChildAnalytics from '../analytics/useChildAnalytics';

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 18,
};

const titleStyle = {
  fontSize: 24,
  fontWeight: 700,
  color: '#0b1220',
};

const subtitleStyle = {
  color: '#6b7280',
  fontSize: 13,
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
  gap: 14,
};

const smallText = { fontSize: 13, color: '#374151' };
const denseRow = { display: 'flex', alignItems: 'center', gap: 10 };

const supportBadgeStyle = (level) => {
  const base = { padding: '4px 8px', borderRadius: 6, color: '#fff', fontSize: 12, fontWeight: 700 };
  if (level === 'high') return { ...base, background: '#ef4444' };
  if (level === 'medium') return { ...base, background: '#f59e0b', color: '#111827' };
  return { ...base, background: '#10b981' };
};

const supportLabel = (level) => {
  if (level === 'high') return 'EXTRA SUPPORT';
  if (level === 'medium') return 'CHECK-IN';
  return 'STEADY';
};

const TherapistDashboard = () => {
  // Static sample data (UI-only)
  const children = [
    { id: 1, name: 'Alex', age: 8, lastSession: '2026-01-03', supportLevel: 'low' },
    { id: 2, name: 'Jamie', age: 9, lastSession: '2025-12-20', supportLevel: 'medium' },
    { id: 3, name: 'Riley', age: 11, lastSession: '2026-01-01', supportLevel: 'high' },
  ];

  // Use analytics hook to power the summary (UI-only aggregation)
  const { moodFrequency, riskFlags, activitySummary } = useChildAnalytics();
  const [openChildId, setOpenChildId] = React.useState(null);

  const totalMoodEntries = Object.values(moodFrequency || {}).reduce((s, v) => s + v, 0);
  const averageMood = totalMoodEntries > 0 ? Math.round(((moodFrequency.happy || 0) / totalMoodEntries) * 100) : null;
  const engagements = activitySummary.completionRate || 0;
  const concerns = riskFlags.sadCount || 0;

  const alerts = [];
  if ((riskFlags && riskFlags.level === 'high') || concerns > 0) {
    alerts.push({
      id: 'support_analytics',
      level: 'high',
      title: 'Support attention',
      note: 'Some recent check-ins suggest this child may benefit from extra supportive follow-up.',
    });
  }

  return (
    <div>
      <header style={headerStyle}>
        <div>
          <div style={titleStyle}>Therapist Console</div>
          <div style={subtitleStyle}>Manage assigned children, review summaries, and plan supportive follow-ups</div>
        </div>
        <div>
          <Button variant="secondary" onClick={() => alert('Search - placeholder')} ariaLabel="Search">Search</Button>
        </div>
      </header>

      <div style={gridStyle}>
        <Card title="Assigned children">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {children.map((c) => (
              <div key={c.id}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1e293b', fontWeight: 700 }}>
                      {c.name.split(' ').map((s) => s[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{c.name} <span style={{ fontWeight: 500, color: '#64748b' }}>({c.age})</span></div>
                      <div style={{ ...smallText, marginTop: 4 }}>Last session: {c.lastSession}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={supportBadgeStyle(c.supportLevel)}>{supportLabel(c.supportLevel)}</div>
                    <Button variant="secondary" onClick={() => setOpenChildId(openChildId === c.id ? null : c.id)} ariaLabel={`View summary ${c.name}`}>{openChildId === c.id ? 'Close' : 'View summary'}</Button>
                  </div>
                </div>

                {openChildId === c.id && (
                  <div style={{ marginTop: 8, marginLeft: 52, padding: 12, borderRadius: 8, background: '#f8fafc' }}>
                    <ChildSummary child={c} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Emotional summary">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {averageMood === null ? (
              <div style={smallText}>No recent mood data to summarize.</div>
            ) : (
              <>
                <div style={denseRow}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: '#475569' }}>Average mood</div>
                    <div style={{ marginTop: 6 }}>
                      <ProgressBar percentage={averageMood} color="#60a5fa" height={10} ariaLabel="Average mood" />
                    </div>
                  </div>
                  <div style={{ width: 100, textAlign: 'right', fontWeight: 700 }}>{averageMood}%</div>
                </div>

                <div style={denseRow}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: '#475569' }}>Engagement</div>
                    <div style={{ marginTop: 6 }}>
                      <ProgressBar percentage={engagements} color="#94a3b8" height={10} ariaLabel="Engagement" />
                    </div>
                  </div>
                  <div style={{ width: 100, textAlign: 'right', fontWeight: 700 }}>{engagements}%</div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
                  <div style={{ fontSize: 13, color: '#475569' }}>Open support check-ins:</div>
                  <div style={{ fontWeight: 700 }}>{concerns}</div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="primary" onClick={() => alert('Add note - placeholder')} ariaLabel="Add note">Add note</Button>
                  <Button variant="secondary" onClick={() => alert('Export summary - placeholder')} ariaLabel="Export summary">Export</Button>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card title="Support alerts">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {alerts.map((a) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#92400e', fontWeight: 700 }}>!</div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{a.title}</div>
                    <div style={{ ...smallText, marginTop: 4 }}>{a.note}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="secondary" onClick={() => alert(`Acknowledge ${a.id} - placeholder`)} ariaLabel={`Acknowledge ${a.id}`}>Acknowledge</Button>
                  <Button variant="primary" onClick={() => alert(`Escalate ${a.id} - placeholder`)} ariaLabel={`Escalate ${a.id}`}>Escalate</Button>
                </div>
              </div>
            ))}

            {alerts.length === 0 && <div style={smallText}>No active support alerts.</div>}
          </div>
        </Card>

        <Card title="Session notes">
          <div style={{ ...smallText }}>Session notes are coming soon - for now you can add quick notes per child from their summary view.</div>
          <div style={{ marginTop: 10 }}>
            <textarea placeholder="Write a quick note..." rows={3} style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e6eef8' }} />
          </div>
        </Card>
      </div>
    </div>
  );
};

function ChildSummary({ child }) {
  const { moodFrequency, streak, gamesSummary, activitySummary } = useChildAnalytics();
  const hasData = (Object.values(moodFrequency || {}).reduce((s, v) => s + v, 0) > 0) || (gamesSummary.totalSessions > 0) || (activitySummary.totalCompleted > 0);

  if (!hasData) {
    return <div style={smallText}>No data yet for {child.name}. Encourage a quick check-in or a short game.</div>;
  }

  const happy = moodFrequency.happy || 0;
  const sad = moodFrequency.sad || 0;
  const angry = moodFrequency.angry || 0;

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', gap: 18 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{happy}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Happy</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{sad}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Sad</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{angry}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Angry</div>
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 13, color: '#475569' }}>Games: <strong>{gamesSummary.totalSessions}</strong></div>
        <div style={{ fontSize: 13, color: '#475569' }}>Challenges: <strong>{activitySummary.totalCompleted}</strong></div>
        <div style={{ marginTop: 6, fontSize: 12, color: '#64748b' }}>Streak: <strong>{streak} days</strong></div>
      </div>
    </div>
  );
}

export default TherapistDashboard;
