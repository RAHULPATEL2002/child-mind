import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, ProgressBar } from '../components/ui';
import MoodCheckIn from '../features/mood/MoodCheckIn';
import DailyChallenge from '../features/challenges/DailyChallenge';
import ProgressTracker from '../features/rewards/ProgressTracker';
import AvatarPicker from '../rewards/AvatarPicker';
import BadgeWall from '../rewards/BadgeWall';
import useChildAnalytics from '../analytics/useChildAnalytics';

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  marginBottom: 18,
};

const titleStyle = {
  fontSize: 28,
  fontWeight: 700,
  color: '#0f172a',
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  gap: 16,
};

const cardContentStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};

const bigButtonStyle = {
  padding: '14px 18px',
  fontSize: 16,
  borderRadius: 9999,
};

const largeEmojiStyle = { fontSize: 28 };

const ChildDashboard = () => {
  const [selectedMood, setSelectedMood] = React.useState(null);
  const [progress, setProgress] = React.useState(0);

  // Avatar selected (persisted in localStorage)
  const [selectedAvatar, setSelectedAvatar] = React.useState(() => {
    try { return localStorage.getItem('child_avatar_v1') || null; } catch (err) { return null; }
  });

  // Simple mapping from mood ids to user-facing labels
  const MOOD_LABELS = { happy: 'Happy', neutral: 'Ok', sad: 'Sad', angry: 'Angry', tired: 'Tired' };

  const handleMoodSave = (entry) => {
    const label = MOOD_LABELS[entry.mood] || entry.mood;
    setSelectedMood(label);
  };

  const navigate = useNavigate();
  const analytics = useChildAnalytics();

  // use analytics to show total mood check-ins
  const totalMoodEntries = Object.values(analytics.moodFrequency || {}).reduce((s, v) => s + v, 0);

  const [showBadges, setShowBadges] = React.useState(false);

  // Listen to storage events so avatar changes in other tabs are reflected
  React.useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'child_avatar_v1') {
        try { setSelectedAvatar(localStorage.getItem('child_avatar_v1') || null); } catch (err) { /* ignore */ }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);


  // Animate the progress bar on mount to a sample value (no API calls)
  React.useEffect(() => {
    const to = setTimeout(() => setProgress(45), 300);
    return () => clearTimeout(to);
  }, []);



  return (
    <div>
      <header style={headerStyle}>
        <div style={titleStyle}>Hi <span role="img" aria-label="waving">👋</span> Welcome back!</div>
      </header>

      <div style={{ marginBottom: 18 }}>
        <MoodCheckIn onSave={handleMoodSave} />
      </div>

      <div style={{ marginBottom: 18 }}>
        <Card title="Daily challenge">
          <DailyChallenge />
        </Card>
      </div>

      <div style={{ marginBottom: 18 }}>
        <Card title="My Progress 🌳">
          <ProgressTracker />
        </Card>
      </div>

      <div style={{ marginBottom: 18 }}>
        <Card title="Play Therapy 🎮">
          <div style={{ padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>Play Therapy 🎮</div>
              <div style={{ fontSize: 13, color: '#374151' }}>Explore games and activities to help you feel better.</div>
            </div>
            <div>
              <Button variant="primary" onClick={() => navigate('/child/games')} ariaLabel="Explore games">Explore Games</Button>
            </div>
          </div>
        </Card>
      </div>

      <div style={{ marginBottom: 18 }}>
        <Card title="My Rewards">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <AvatarPicker onChange={(a) => setSelectedAvatar(a)} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>Your badges</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{/* count claimed badges from localStorage */}
                  {(() => {
                    try { const raw = localStorage.getItem('claimed_badges_v1'); const arr = raw ? JSON.parse(raw) : []; return `${arr.length} earned`; } catch (err) { return '0 earned'; }
                  })()}
                </div>
                <div style={{ marginTop: 6, fontSize: 24 }}>{selectedAvatar || 'No avatar'}</div>
              </div>
            </div>

            <div>
              <Button variant="primary" onClick={() => setShowBadges((s) => !s)} ariaLabel="View badge wall">View Badges</Button>
            </div>
          </div>

          {showBadges && (
            <div style={{ marginTop: 12 }}>
              <BadgeWall />
            </div>
          )}
        </Card>
      </div>

      <div style={gridStyle}>
        <Card title="Recent mood">
          <div style={cardContentStyle}>
            <div style={{ fontSize: 14, color: '#111827' }}>
              {selectedMood ? `Last saved mood: ${selectedMood}` : 'No moods logged yet — try sharing how you feel.'}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{totalMoodEntries} total check-ins</div>
          </div>
        </Card>

        <Card title="Today's challenge">
          <div style={cardContentStyle}>
            <div style={{ fontSize: 15, color: '#111827' }}>
              Do a 5-minute breathing exercise to help calm your mind. Try to breathe slowly in and out.
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                variant="primary"
                onClick={() => navigate('/games/breathing')}
                style={bigButtonStyle}
                ariaLabel="Start challenge"
              >
                <span style={largeEmojiStyle}>🧘‍♀️</span>
                <span>Start challenge</span>
              </Button>
            </div>
          </div>
        </Card>

        <Card title="My Progress Tree">
          <div style={cardContentStyle}>
            <div style={{ fontSize: 13, color: '#374151' }}>You are doing great — keep going!</div>
            <div>
              <ProgressBar percentage={progress} color="#60a5fa" height={14} ariaLabel="Progress towards tree growth" />
            </div>
            <div>
              <Button
                variant="secondary"
                onClick={() => navigate('/child/rewards')}
                style={bigButtonStyle}
                ariaLabel="View progress"
              >
                View details
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Play games">
          <div style={cardContentStyle}>
            <div style={{ fontSize: 15 }}>Fun games to practice emotions and coping skills.</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                variant="primary"
                onClick={() => navigate('/games/emotion')}
                style={bigButtonStyle}
                ariaLabel="Play emotion game"
              >
                <span style={{ fontSize: 18 }}>🎮</span>
                <span>Play Emotion Game</span>
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ChildDashboard;
