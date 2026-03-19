import React, { useEffect, useState } from 'react';
import { getSummary } from '../services/emotionApi';

/**
 * ParentWeeklyInsight Component
 * Shows parent how often child shared feelings (weekly)
 * Uses psychology-safe language, normalizes all sharing patterns
 * No quantification, no comparison, no pressure
 */
const ParentWeeklyInsight = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const data = await getSummary();
        setSummary(data);
      } catch (err) {
        console.error('Failed to fetch summary:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
    
    // Refetch every 5 minutes
    const interval = setInterval(fetchSummary, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getEngagementMessage = (streakCount) => {
    if (streakCount === 0) {
      return "Your child hasn't shared feelings yet this week. Starting a habit takes time — that's completely normal. No pressure needed.";
    }
    if (streakCount === 1) {
      return "Your child has shared their feelings once this week. That's a great start! Building emotional awareness happens at their own pace.";
    }
    if (streakCount <= 3) {
      return `Your child has checked in ${streakCount} times this week. They're learning to notice and express their feelings. Consistency grows naturally over time.`;
    }
    if (streakCount <= 6) {
      return `Your child has shared their feelings ${streakCount} times this week. They're developing a meaningful habit of emotional awareness. Wonderful progress!`;
    }
    return "Your child has shared their feelings every day this week. That's excellent consistency! They're building a strong habit of emotional literacy.";
  };

  const getSupportMessage = (streakCount) => {
    if (streakCount === 0 || streakCount === 1) {
      return "💡 Tip: Try casual conversations about feelings. 'How did that feel?' works better than 'You should track your mood.' Let them lead.";
    }
    if (streakCount <= 3) {
      return "💡 Tip: Notice and appreciate when they share. 'I'm glad you told me how you felt' reinforces emotional openness without pressure.";
    }
    return "💡 Tip: Ask curious questions about their feelings. 'What made you feel that way?' helps them explore emotions more deeply.";
  };

  if (loading) {
    return null;
  }

  if (error) {
    return null;
  }

  if (!summary) {
    return null;
  }

  const streakCount = summary.streak_count || 0;
  const engagementMessage = getEngagementMessage(streakCount);
  const supportMessage = getSupportMessage(streakCount);

  const cardStyle = {
    background: 'linear-gradient(135deg, #E0F2FE 0%, #F0F9FF 100%)',
    border: '1px solid #0EA5E9',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    boxShadow: '0 2px 8px rgba(14, 165, 233, 0.1)',
  };

  const headerStyle = {
    fontSize: 16,
    fontWeight: 700,
    color: '#0369A1',
    marginBottom: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  };

  const messageStyle = {
    fontSize: 14,
    lineHeight: 1.6,
    color: '#0C4A6E',
    marginBottom: 16,
  };

  const tipStyle = {
    fontSize: 13,
    lineHeight: 1.5,
    color: '#164E63',
    fontStyle: 'italic',
    padding: 12,
    background: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 8,
    borderLeft: '3px solid #0EA5E9',
    paddingLeft: 14,
  };

  return (
    <div style={cardStyle}>
      <div style={headerStyle}>
        <span>📊</span>
        <span>This Week's Engagement</span>
      </div>
      
      <div style={messageStyle}>
        {engagementMessage}
      </div>

      <div style={tipStyle}>
        {supportMessage}
      </div>
    </div>
  );
};

export default ParentWeeklyInsight;
