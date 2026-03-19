import React from 'react';
import { useQuery } from 'react-query';
import { getSummary } from '../services/emotionApi';

/**
 * DailyStreakReminder - Shows a card if child hasn't logged mood today
 * Displays current streak and encourages daily tracking
 */
const DailyStreakReminder = ({ onStreakUpdate }) => {
  const [showReminder, setShowReminder] = React.useState(false);
  const [streak, setStreak] = React.useState(0);

  // Fetch mood summary to get streak and today's status
  const { data: moodData, isLoading, isError } = useQuery(
    ['mood-summary'],
    async () => {
      try {
        const response = await getSummary();
        return response;
      } catch (err) {
        console.error('Failed to fetch mood summary:', err);
        throw err;
      }
    },
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 2,
    }
  );

  // Update reminder visibility based on mood data
  React.useEffect(() => {
    if (moodData) {
      setStreak(moodData.streak_count || 0);
      
      // Show reminder if no mood logged today
      const shouldShow = !moodData.today_logged;
      setShowReminder(shouldShow);
      
      // Notify parent component of streak
      if (onStreakUpdate) {
        onStreakUpdate(moodData.streak_count);
      }
    }
  }, [moodData, onStreakUpdate]);

  if (isLoading || isError || !showReminder) {
    return null;
  }

  const reminderCardStyle = {
    padding: 16,
    borderRadius: 12,
    background: 'linear-gradient(135deg, #FFF5E6 0%, #FFE9CC 100%)',
    border: '2px solid #FFB84D',
    marginBottom: 18,
    boxShadow: '0 4px 12px rgba(255, 180, 77, 0.15)',
  };

  const titleStyle = {
    fontSize: 18,
    fontWeight: 700,
    color: '#C25C00',
    marginBottom: 8,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  };

  const textStyle = {
    fontSize: 14,
    color: '#8B5A00',
    marginBottom: 12,
    lineHeight: 1.5,
  };

  const streakStyle = {
    fontSize: 24,
    fontWeight: 700,
    color: '#C25C00',
    marginBottom: 12,
  };

  const buttonStyle = {
    padding: '10px 16px',
    fontSize: 14,
    fontWeight: 600,
    borderRadius: 9999,
    border: 'none',
    background: '#FF8C00',
    color: 'white',
    cursor: 'pointer',
    transition: 'all 200ms ease',
    boxShadow: '0 2px 8px rgba(255, 140, 0, 0.2)',
    '&:hover': {
      background: '#E67E00',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(255, 140, 0, 0.3)',
    },
  };

  return (
    <div style={reminderCardStyle}>
      <div style={titleStyle}>
        <span>🌱</span>
        <span>You're building a habit</span>
      </div>
      
      <div style={textStyle}>
        Would you like to share how you're feeling today? There's no pressure — sharing when you feel like it helps you notice your emotions.
      </div>
      
      <div style={streakStyle}>
        You've checked in {streak} time{streak !== 1 ? 's' : ''}
      </div>
      
      <button
        style={buttonStyle}
        onClick={() => {
          // This will be handled by parent component navigation
          // Emit event or call parent callback
          window.dispatchEvent(new CustomEvent('navigateToMood'));
        }}
        onMouseEnter={(e) => {
          e.target.style.background = '#E67E00';
          e.target.style.transform = 'translateY(-1px)';
          e.target.style.boxShadow = '0 4px 12px rgba(255, 140, 0, 0.3)';
        }}
        onMouseLeave={(e) => {
          e.target.style.background = '#FF8C00';
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 2px 8px rgba(255, 140, 0, 0.2)';
        }}
      >
        Share My Feelings 💙
      </button>
    </div>
  );
};

export default DailyStreakReminder;
