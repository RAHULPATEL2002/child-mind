import React from 'react';
import { useQuery } from 'react-query';
import { getWeeklySummary } from '../services/emotionApi';

/**
 * WeeklyMoodSummaryPopup - Shows once per week (on Monday or 7 days after last shown)
 * Displays mood summary and encourages reflection
 */
const WeeklyMoodSummaryPopup = ({ onClose }) => {
  const [showPopup, setShowPopup] = React.useState(false);
  const [weeklyData, setWeeklyData] = React.useState(null);

  // Fetch weekly summary
  const { data: summaryData, isLoading, isError } = useQuery(
    ['weekly-mood-summary'],
    async () => {
      try {
        const response = await getWeeklySummary();
        return response;
      } catch (err) {
        console.error('Failed to fetch weekly summary:', err);
        throw err;
      }
    },
    {
      staleTime: 60 * 60 * 1000, // 1 hour
      cacheTime: 2 * 60 * 60 * 1000, // 2 hours
      retry: 1,
    }
  );

  // Check if should show popup
  React.useEffect(() => {
    if (summaryData && summaryData.show_popup && summaryData.entry_count >= 3) {
      try {
        const lastShownWeek = parseInt(localStorage.getItem('weekly_summary_last_shown_v1') || '0', 10);
        const currentWeek = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
        
        // Show if never shown or shown more than 7 days ago
        if (currentWeek > lastShownWeek) {
          setWeeklyData(summaryData);
          setShowPopup(true);
          
          // Mark as shown this week
          try {
            localStorage.setItem('weekly_summary_last_shown_v1', currentWeek.toString());
          } catch (err) {
            // silent fail
          }
        }
      } catch (err) {
        console.error('Error checking weekly summary timing:', err);
      }
    }
  }, [summaryData]);

  const handleClose = () => {
    setShowPopup(false);
    if (onClose) {
      onClose();
    }
  };

  if (isLoading || isError || !showPopup || !weeklyData) {
    return null;
  }

  // Mood balance text - PSYCHOLOGY-SAFE WORDING
  const getMoodBalanceText = (balance) => {
    // Rotate safe messages that normalize feelings
    const messages = [
      "This week had a mix of easy and challenging moments.\nThank you for sharing how you felt 💙",
      "You took time to notice your feelings this week.\nThat's a strong and healthy habit 🌱",
      "Some days felt calm, and some felt busy.\nAll feelings are okay here.",
      "You've been learning about your emotions this week.\nThat's what growing looks like 💚",
      "This week showed different feelings at different times.\nThat's completely normal and healthy 🌈",
    ];
    
    const today = new Date();
    const weekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
    return messages[weekNum % messages.length];
  };

  // Emotion display
  const getEmotionEmoji = (emotion) => {
    const emojiMap = {
      happy: '😊',
      sad: '😢',
      anxious: '😰',
      angry: '😠',
      calm: '😌',
      excited: '🤩',
      worried: '😟',
      frustrated: '😤',
      proud: '😎',
      lonely: '😔',
      confused: '😕',
      tired: '😴',
    };
    return emojiMap[emotion] || '💭';
  };

  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(15, 23, 42, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 16,
    animation: 'fadeIn 300ms ease',
  };

  const popupStyle = {
    background: 'white',
    borderRadius: 20,
    padding: 32,
    maxWidth: 400,
    boxShadow: '0 20px 60px rgba(15, 23, 42, 0.3)',
    textAlign: 'center',
    animation: 'slideUp 300ms ease',
  };

  const titleStyle = {
    fontSize: 28,
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: 24,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  };

  const emojiStyle = {
    fontSize: 48,
  };

  const contentStyle = {
    marginBottom: 24,
  };

  const labelStyle = {
    fontSize: 12,
    color: '#64748b',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  };

  const emotionDisplayStyle = {
    fontSize: 56,
    marginBottom: 12,
  };

  const emotionNameStyle = {
    fontSize: 18,
    fontWeight: 600,
    color: '#0f172a',
    marginBottom: 16,
    textTransform: 'capitalize',
  };

  const balanceTextStyle = {
    fontSize: 15,
    color: '#475569',
    lineHeight: 1.6,
    marginBottom: 12,
  };

  const bottomTextStyle = {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
    marginBottom: 24,
  };

  const buttonStyle = {
    padding: '12px 24px',
    fontSize: 16,
    fontWeight: 600,
    borderRadius: 9999,
    border: 'none',
    background: '#3b82f6',
    color: 'white',
    cursor: 'pointer',
    transition: 'all 200ms ease',
    width: '100%',
    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
  };

  return (
    <div style={overlayStyle}>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      
      <div style={popupStyle}>
        <div style={titleStyle}>
          <span style={emojiStyle}>🌈</span>
          <span>This Week at a Glance</span>
        </div>
        
        <div style={contentStyle}>
          <div style={labelStyle}>Most Shared Feeling</div>
          <div style={emotionDisplayStyle}>
            {getEmotionEmoji(weeklyData.most_common_emotion)}
          </div>
          <div style={emotionNameStyle}>
            {weeklyData.most_common_emotion ? weeklyData.most_common_emotion.charAt(0).toUpperCase() + weeklyData.most_common_emotion.slice(1) : 'Mixed feelings'}
          </div>
          
          <div style={balanceTextStyle}>
            {getMoodBalanceText(weeklyData.mood_balance)}
          </div>
          
          <div style={bottomTextStyle}>
            You shared {weeklyData.entry_count} feeling{weeklyData.entry_count !== 1 ? 's' : ''} this week! 🎉
          </div>
        </div>
        
        <button
          style={buttonStyle}
          onClick={handleClose}
          onMouseEnter={(e) => {
            e.target.style.background = '#2563eb';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = '#3b82f6';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
          }}
        >
          Okay 👍
        </button>
      </div>
    </div>
  );
};

export default WeeklyMoodSummaryPopup;
