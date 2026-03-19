import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useAuth } from '../contexts/AuthContext';
import * as rewardsApi from '../services/rewardsApi';
import '../../styles/rewards.css';

const AVATARS = ['😊', '😎', '🤗', '😍', '🥳', '🦸', '🧠', '💪'];

/**
 * RewardsSection Component
 * Displays avatar selector, badges summary, and badge wall with real backend data
 */
const RewardsSection = ({ className = '', childId = null, isReadOnly = false }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [showClaimAnimation, setShowClaimAnimation] = useState({});

  // Fetch rewards from backend
  const { data: rewards = [], isLoading, refetch } = useQuery(
    ['rewards', childId],
    () => {
      if (childId && user?.role === 'parent') {
        return rewardsApi.getChildRewards(childId);
      }
      return rewardsApi.getRewards();
    },
    {
      enabled: !!user,
      staleTime: 30000, // 30 seconds
    }
  );

  // Claim reward mutation
  const claimMutation = useMutation(
    (rewardId) => rewardsApi.claimReward(rewardId),
    {
      onSuccess: (data) => {
        if (data) {
          // Show animation
          setShowClaimAnimation(prev => ({
            ...prev,
            [data.id]: true,
          }));
          // Clear animation after 1s
          setTimeout(() => {
            setShowClaimAnimation(prev => {
              const newState = { ...prev };
              delete newState[data.id];
              return newState;
            });
          }, 1000);
          // Refetch to get updated status
          refetch();
          queryClient.invalidateQueries('rewards');
        }
      },
      onError: (error) => {
        console.log('Error claiming reward:', error.message);
      },
    }
  );

  // Handlers
  const handleAvatarSelect = (avatar) => {
    setSelectedAvatar(avatar);
  };

  const handleClaimBadge = (rewardId) => {
    if (!isReadOnly) {
      claimMutation.mutate(rewardId);
    }
  };

// Calculate earned and claimed badges
  const claimedCount = rewards.filter(r => r.claimed_at).length;
  const earnedCount = rewards.filter(r => !r.claimed_at && r.status === 'earned').length;
  const claimedBadges = rewards.filter(r => r.claimed_at).slice(-2);

  // Render badge state indicator and button
  const renderBadgeButton = (reward) => {
    if (isReadOnly) {
      return null; // Parents can't claim rewards
    }

    if (reward.status === 'locked') {
      return (
        <button className="badge-button locked" disabled title="Complete requirements to unlock">
          Locked
        </button>
      );
    }

    if (reward.status === 'claimed' || reward.claimed_at) {
      return (
        <button className="badge-button claimed" disabled>
          Claimed
        </button>
      );
    }

    if (reward.status === 'earned') {
      return (
        <button
          className={`badge-button claim ${showClaimAnimation[reward.id] ? 'claiming' : ''}`}
          onClick={() => handleClaimBadge(reward.id)}
          aria-label={`Claim ${reward.metadata?.title} badge`}
          disabled={claimMutation.isLoading}
        >
          Claim Badge
        </button>
      );
    }

    return null;
  };

  const renderBadgeStatus = (reward) => {
    if (reward.status === 'locked') {
      return <div className="badge-status locked">Locked</div>;
    }

    if (reward.status === 'claimed' || reward.claimed_at) {
      return <div className="badge-status claimed">Claimed</div>;
    }

    if (reward.status === 'earned') {
      return <div className="badge-status earned">Ready</div>;
    }

    return null;
  };

  // Loading state
  if (isLoading) {
    return (
      <section className={`rewards-section ${className}`}>
        <h2 className="rewards-title">My Rewards</h2>
        <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
          Loading rewards...
        </div>
      </section>
    );
  }

  return (
    <section className={`rewards-section ${className}`}>
      {/* Title */}
      <h2 className="rewards-title">{isReadOnly ? 'Achievements' : 'My Rewards'}</h2>

      {/* Avatar Selector - Only show for child, not read-only */}
      {!isReadOnly && (
        <div className="avatar-selector">
          <label className="avatar-selector-label">Choose Your Avatar:</label>
          <div className="avatar-scroll-container">
            {AVATARS.map((avatar) => (
              <button
                key={avatar}
                className={`avatar-button ${selectedAvatar === avatar ? 'selected' : ''}`}
                onClick={() => handleAvatarSelect(avatar)}
                aria-label={`Select avatar ${avatar}`}
                aria-pressed={selectedAvatar === avatar}
              >
                {avatar}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Earned Badges Summary */}
      <div className="badges-summary">
        <div className="badges-summary-content">
          <h4>{isReadOnly ? 'Claimed Badges' : 'Your Badges'}</h4>
          <p className="badges-count">
            {claimedCount} claimed
            {!isReadOnly && earnedCount > 0 && ` · ${earnedCount} ready to claim`}
          </p>
          <div className="badges-preview">
            {claimedBadges.length > 0 ? (
              claimedBadges.map((reward) => (
                <div key={reward.id} className="badge-preview-item">
                  {reward.metadata?.icon || '🏆'}
                </div>
              ))
            ) : (
              <div className="badge-preview-item empty">
                <span>🎯</span>
              </div>
            )}
          </div>
        </div>
        {!isReadOnly && (
          <button className="view-badges-btn" aria-label="View all badges">
            View All
          </button>
        )}
      </div>

      {/* Badge Wall */}
      <div className="badges-wall">
        {rewards.length > 0 ? (
          rewards.map((reward) => (
            <div
              key={reward.id}
              className={`badge-card ${reward.status || (reward.claimed_at ? 'claimed' : 'locked')} ${
                showClaimAnimation[reward.id] ? 'claiming' : ''
              }`}
            >
              <div className="badge-icon">{reward.metadata?.icon || '🏆'}</div>
              <div className="badge-content">
                <h5 className="badge-title">{reward.metadata?.title || reward.key}</h5>
                <p className="badge-description">
                  {reward.metadata?.description || 'Reward badge'}
                </p>
                <div>{renderBadgeStatus(reward)}</div>
              </div>
              {renderBadgeButton(reward)}
            </div>
          ))
        ) : (
          <div className="badges-empty">
            <div className="badges-empty-icon">🎯</div>
            <p className="badges-empty-text">
              {isReadOnly
                ? 'No badges earned yet'
                : 'No badges available yet. Keep exploring to earn rewards!'}
            </p>
            <p className="badges-empty-hint">
              {isReadOnly
                ? 'Badges will appear here as they are earned'
                : 'Start by logging your mood or playing games'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default RewardsSection;
