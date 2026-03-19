import React from 'react';
import { useQuery } from 'react-query';
import { getCompliance } from '../services/emotionApi';

/**
 * MoodComplianceView - Parent dashboard section showing child's mood tracking compliance
 */
const MoodComplianceView = ({ childId }) => {
  const { data: complianceData, isLoading, isError } = useQuery(
    ['mood-compliance', childId],
    () => getCompliance(childId),
    {
      enabled: !!childId,
      staleTime: 10 * 60 * 1000, // 10 minutes
      cacheTime: 30 * 60 * 1000, // 30 minutes
      retry: 2,
    }
  );

  if (isLoading) {
    return <div style={{ padding: 16, textAlign: 'center' }}>Loading...</div>;
  }

  if (isError || !complianceData) {
    return null;
  }

  // Determine compliance badge
  const getComplianceBadge = (percentage) => {
    if (percentage >= 70) {
      return { emoji: '🟢', text: 'Good', color: '#10b981' };
    } else if (percentage >= 40) {
      return { emoji: '🟡', text: 'Improving', color: '#f59e0b' };
    } else {
      return { emoji: '🔴', text: 'Low', color: '#ef4444' };
    }
  };

  const badge = getComplianceBadge(complianceData.compliance_percentage);

  const containerStyle = {
    padding: 16,
    borderRadius: 12,
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    marginBottom: 16,
  };

  const titleStyle = {
    fontSize: 16,
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: 16,
  };

  const complianceRowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  };

  const labelStyle = {
    fontSize: 14,
    color: '#475569',
    fontWeight: 500,
  };

  const progressBarContainerStyle = {
    width: '100%',
    height: 8,
    background: '#e2e8f0',
    borderRadius: 9999,
    marginBottom: 8,
    overflow: 'hidden',
  };

  const progressBarFillStyle = {
    height: '100%',
    width: `${complianceData.compliance_percentage}%`,
    background: badge.color,
    transition: 'width 300ms ease',
  };

  const statsRowStyle = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
    marginBottom: 12,
  };

  const statBoxStyle = {
    padding: 12,
    borderRadius: 8,
    background: 'white',
    border: '1px solid #e2e8f0',
    textAlign: 'center',
  };

  const statValueStyle = {
    fontSize: 20,
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: 4,
  };

  const statLabelStyle = {
    fontSize: 12,
    color: '#64748b',
  };

  const badgeContainerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 8,
    background: 'white',
    border: `2px solid ${badge.color}`,
  };

  const badgeEmojiStyle = {
    fontSize: 20,
  };

  const badgeTextStyle = {
    fontSize: 14,
    fontWeight: 600,
    color: badge.color,
  };

  const insightStyle = {
    fontSize: 13,
    color: '#475569',
    lineHeight: 1.6,
    padding: 12,
    borderRadius: 8,
    background: '#f0f9ff',
    border: '1px solid #bfdbfe',
  };

  const getInsightText = () => {
    const { compliance_percentage, current_streak, days_tracked_this_week } = complianceData;
    
    if (compliance_percentage >= 70) {
      return `Great job! Your child is doing well with daily check-ins. Current streak: ${current_streak} days. Keep it up! 🌟`;
    } else if (compliance_percentage >= 40) {
      return `Your child is making progress with mood tracking. They've tracked ${days_tracked_this_week} days this week. Gentle reminders can help build the habit. 💙`;
    } else {
      return `Your child could benefit from more consistent mood tracking. Encourage them with a reminder about the benefits of daily check-ins. 🤝`;
    }
  };

  return (
    <div style={containerStyle}>
      <div style={titleStyle}>💙 Mood Tracking Progress</div>

      {/* Progress bar */}
      <div style={complianceRowStyle}>
        <span style={labelStyle}>This Week's Tracking</span>
      </div>
      <div style={progressBarContainerStyle}>
        <div style={progressBarFillStyle} />
      </div>
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
        {complianceData.days_tracked_this_week} of {complianceData.expected_days} days tracked
      </div>

      {/* Stats grid */}
      <div style={statsRowStyle}>
        <div style={statBoxStyle}>
          <div style={statValueStyle}>{complianceData.current_streak}</div>
          <div style={statLabelStyle}>Day Streak</div>
        </div>
        <div style={statBoxStyle}>
          <div style={statValueStyle}>{complianceData.compliance_percentage}%</div>
          <div style={statLabelStyle}>Compliance</div>
        </div>
      </div>

      {/* Compliance badge */}
      <div style={badgeContainerStyle}>
        <span style={badgeEmojiStyle}>{badge.emoji}</span>
        <span style={badgeTextStyle}>{badge.text}</span>
      </div>

      {/* Insight text */}
      <div style={{ marginTop: 12 }}>
        <div style={insightStyle}>
          {getInsightText()}
        </div>
      </div>
    </div>
  );
};

export default MoodComplianceView;
