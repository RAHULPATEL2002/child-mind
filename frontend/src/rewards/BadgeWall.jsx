import React from 'react';
import { Button } from '../components/ui';
import BADGES from './badges';
import useChildAnalytics from '../analytics/useChildAnalytics';

import { readClaimed, writeClaimed, emitClaimedUpdated } from '../features/rewards/claimedBadges';

function computeEarned(analytics) {
  return BADGES.filter((b) => typeof b.unlockCondition === 'function' ? b.unlockCondition(analytics) : false).map((b) => b.id);
}

const BadgeCard = ({ badge, claimed, earned, onClaim }) => {
  const isLocked = !earned;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, background: claimed ? '#fff' : '#f3f4f6', minWidth: 140 }}>
      <div style={{ fontSize: 36 }}>{badge.emoji}</div>
      <div style={{ fontWeight: 700, textAlign: 'center' }}>{badge.title}</div>
      <div style={{ fontSize: 12, color: '#6b7280', textAlign: 'center' }}>{badge.description}</div>
      <div style={{ marginTop: 6 }}>
        {claimed ? (
          <Button variant="primary" disabled ariaLabel={`${badge.title} claimed`}>Claimed ✅</Button>
        ) : isLocked ? (
          <Button variant="primary" disabled ariaLabel={`${badge.title} locked`}>Locked 🔒</Button>
        ) : (
          <Button variant="primary" onClick={() => onClaim(badge.id)} ariaLabel={`Claim ${badge.title}`}>Claim</Button>
        )}
      </div>
    </div>
  );
};
const BadgeWall = ({ className = '', analyticsOverride = null }) => {
  const liveAnalytics = useChildAnalytics();
  const analytics = analyticsOverride || liveAnalytics;
  const [claimed, setClaimed] = React.useState(() => readClaimed());
  const [earnedIds, setEarnedIds] = React.useState([]);

  React.useEffect(() => {
    setEarnedIds(computeEarned(analytics));
  }, [analytics]);

  // Sync claimed badges when localStorage or custom events update
  React.useEffect(() => {
    const refreshClaimed = () => setClaimed(readClaimed());
    window.addEventListener('storage', refreshClaimed);
    window.addEventListener('claimedBadgesUpdated', refreshClaimed);
    return () => {
      window.removeEventListener('storage', refreshClaimed);
      window.removeEventListener('claimedBadgesUpdated', refreshClaimed);
    };
  }, []);

  const handleClaim = async (id) => {
    if (!earnedIds.includes(id) || claimed.includes(id)) return;

    // optimistic update locally (claim immediately)
    const next = Array.from(new Set([...claimed, id]));
    setClaimed(next);
    writeClaimed(next);
    try {
      emitClaimedUpdated([id]);
    } catch (err) {}

    // Disable button by state above; attempt to persist to server but do not revert UI on failure
    try {
      const reward = await import('../services/backendService').then((m) => m.createReward({ rewardType: 'badge', key: id }));
      if (reward && reward.id) {
        await import('../services/backendService').then((m) => m.claimReward(reward.id));
      }
    } catch (err) {
      console.error('Failed to claim reward on server', err);
    }
  };

  return (
    <section aria-label="Badge wall" className={className} style={{ padding: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Badge wall</div>
        <div style={{ fontSize: 13, color: '#64748b' }}>{claimed.length}/{BADGES.length} claimed</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {BADGES.map((b) => (
          <BadgeCard key={b.id} badge={b} claimed={claimed.includes(b.id)} earned={earnedIds.includes(b.id)} onClaim={handleClaim} />
        ))}
      </div>

      <div style={{ marginTop: 12, fontSize: 13, color: '#6b7280' }}>Earned badges are available to claim; locked badges are disabled until criteria are met.</div>
    </section>
  );
};

export default BadgeWall;
