import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from '../components/ui';
import useChildAnalytics from '../analytics/useChildAnalytics';
import api from '../services/api';
import MoodComplianceView from '../components/MoodComplianceView';
import ChildEmotionalWellBeing from '../components/ChildEmotionalWellBeing';
import EmotionalBalanceWeekly from '../components/EmotionalBalanceWeekly';
import ParentSupportTip from '../components/ParentSupportTip';
import ParentWeeklyInsight from '../components/ParentWeeklyInsight';
import ClinicalEthicsDisclaimer from '../components/ClinicalEthicsDisclaimer';

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: 16,
};

const ParentDashboard = () => {
  const navigate = useNavigate();
  const { moodFrequency, riskFlags, gamesSummary, activitySummary, recentMoods } =
    useChildAnalytics();

  const [parentApiData, setParentApiData] = React.useState(null);
  const [apiLoading, setApiLoading] = React.useState(true);

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'test') {
      setApiLoading(false);
      return undefined;
    }
    let mounted = true;
    api.get('/api/parent/dashboard/')
      .then((res) => {
        if (!mounted) return;
        setParentApiData(res.data);
      })
      .catch(() => {
        if (!mounted) return;
        setParentApiData(null);
      })
      .finally(() => {
        if (mounted) setApiLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const recentCounts = { happy: 0, sad: 0, angry: 0 };
  const last7 = (recentMoods || []).slice(0, 7);
  last7.forEach((r) => {
    if (r.mood === 'happy') recentCounts.happy += 1;
    if (r.mood === 'sad') recentCounts.sad += 1;
    if (r.mood === 'angry') recentCounts.angry += 1;
  });

  const alerts = [];
  const recentLow = (recentCounts.sad || 0) + (recentCounts.angry || 0);
  if (recentLow >= 3) {
    alerts.push({
      id: 'r_recent',
      level: 'high',
      title: 'More challenging moments recently',
      message: `Your child reported more challenging moments ${recentLow} times in the last ${last7.length} check-ins.`,
    });
  } else if (riskFlags.level === 'high') {
    alerts.push({
      id: 'r1',
      level: 'high',
      title: 'Extra support may help this week',
      message: 'This week included several challenging moments. Gentle check-ins and support can help.',
    });
  } else if (riskFlags.level === 'medium') {
    alerts.push({
      id: 'r2',
      level: 'medium',
      title: 'Some days were more challenging',
      message: 'A few days looked tougher than usual. Consistent support helps children feel secure.',
    });
  } else {
    alerts.push({
      id: 'r0',
      level: 'low',
      title: 'Steady week',
      message: 'Your child showed steady engagement this week. Keep encouraging open conversations.',
    });
  }

  const hasLocalData =
    (riskFlags.totalEntries || 0) > 0 ||
    (gamesSummary.totalSessions || 0) > 0 ||
    (activitySummary.totalCompleted || 0) > 0 ||
    (recentMoods || []).length > 0 ||
    Object.keys(moodFrequency || {}).length > 0;

  const hasApiData = !!parentApiData?.child;
  const hasData = hasLocalData || hasApiData;

  if (!hasData && !apiLoading) {
    return (
      <div>
        <header style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#0b1220' }}>Parent Dashboard</div>
            <div style={{ color: '#475569', fontSize: 14 }}>Overview for your child - calm insights at a glance</div>
          </div>
          <Button variant="secondary" onClick={() => navigate('/profile')} ariaLabel="Manage children">
            Manage
          </Button>
        </header>

        <Card title="No data yet">
          <div style={{ color: '#475569' }}>
            No activity available - when your child does a quick check-in, plays a short game, or
            completes a challenge, you&apos;ll see helpful summaries here.
          </div>
        </Card>
      </div>
    );
  }

  const childName = parentApiData?.child?.name || 'Your child';
  const checkins = parentApiData?.mood_checkins_completed || 0;
  const streak = parentApiData?.streaks?.current_streak || 0;

  return (
    <div>
      <header style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#0b1220' }}>Parent Dashboard</div>
          <div style={{ color: '#475569', fontSize: 14 }}>Overview for your child - calm insights at a glance</div>
        </div>
        <Button variant="secondary" onClick={() => navigate('/profile')} ariaLabel="Manage children">
          Manage
        </Button>
      </header>

      <div style={gridStyle}>
        <ClinicalEthicsDisclaimer />
        <ChildEmotionalWellBeing />
        <EmotionalBalanceWeekly />
        <ParentSupportTip />
        <ParentWeeklyInsight />

        <Card title="Weekly Mood Summary">
          <p style={{ marginTop: 0, color: '#334155' }}>
            {parentApiData?.weekly_summary?.summary_text ||
              'Your child showed more calm moments this week.'}
          </p>
          <p style={{ margin: '6px 0', color: '#475569' }}>
            Mood check-ins completed: <strong>{checkins}</strong>
          </p>
          <p style={{ margin: '6px 0', color: '#475569' }}>
            Current streak: <strong>{streak}</strong>
          </p>
          <p style={{ margin: '6px 0', color: '#64748b', fontSize: 13 }}>
            Child: <strong>{childName}</strong>
          </p>
        </Card>

        <MoodComplianceView childId={parentApiData?.child?.id} />

        <Card title="Support Insights">
          {alerts.map((a) => (
            <div key={a.id} style={{ marginBottom: 10 }}>
              <strong>{a.title}</strong>
              <div style={{ color: '#475569', fontSize: 13 }}>{a.message}</div>
            </div>
          ))}
          {parentApiData?.crisis_banner?.show && (
            <div style={{ marginTop: 10, color: '#b91c1c', fontWeight: 600 }}>
              {parentApiData.crisis_banner.message}
            </div>
          )}
        </Card>

        <Card title="Recommended Articles">
          {(parentApiData?.article_recommendations || []).slice(0, 4).map((article) => (
            <div key={article.id} style={{ marginBottom: 8 }}>
              <strong>{article.title}</strong>
              <div style={{ color: '#64748b', fontSize: 13 }}>{article.summary}</div>
            </div>
          ))}
          {(!parentApiData?.article_recommendations ||
            parentApiData.article_recommendations.length === 0) && (
            <div style={{ color: '#64748b' }}>No article recommendations available yet.</div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ParentDashboard;
