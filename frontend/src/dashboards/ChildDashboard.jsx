import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from '../components/ui';
import DailyChallenge from '../features/challenges/DailyChallenge';
import ProgressTracker from '../features/rewards/ProgressTracker';
import SafeSpaceReminder from '../components/SafeSpaceReminder';

const ONE_HOUR_MS = 60 * 60 * 1000;

const readMoodTimestamp = () => {
  try {
    const value = localStorage.getItem('lastMoodSavedAt') || localStorage.getItem('mood_last_saved_v1');
    return value ? parseInt(value, 10) : null;
  } catch (err) {
    return null;
  }
};

const ChildDashboard = () => {
  const navigate = useNavigate();
  const [isMoodCooldown, setIsMoodCooldown] = React.useState(false);

  const refreshCooldown = React.useCallback(() => {
    const lastSavedAt = readMoodTimestamp();
    if (!lastSavedAt) {
      setIsMoodCooldown(false);
      return;
    }
    const active = Date.now() - lastSavedAt < ONE_HOUR_MS;
    setIsMoodCooldown(active);
    if (!active) {
      try {
        localStorage.removeItem('lastMoodSavedAt');
        localStorage.removeItem('mood_last_saved_v1');
      } catch (err) {
        // ignore storage errors
      }
    }
  }, []);

  React.useEffect(() => {
    refreshCooldown();
    const interval = setInterval(refreshCooldown, 60 * 1000);
    window.addEventListener('focus', refreshCooldown);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refreshCooldown);
    };
  }, [refreshCooldown]);

  const handleMoodClick = () => {
    try {
      const now = Date.now().toString();
      localStorage.setItem('lastMoodSavedAt', now);
      localStorage.setItem('mood_last_saved_v1', now);
    } catch (err) {
      // ignore storage errors
    }
    setIsMoodCooldown(true);
    navigate('/child/mood');
  };

  return (
    <div>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 28, margin: 0, color: '#0f172a' }}>Welcome back</h1>
        <p style={{ marginTop: 6, color: '#475569' }}>
          Choose one activity to keep your day balanced and positive.
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <Card title="Save Your Mood 💙">
          <p style={{ color: '#334155' }}>Share how you feel. This card reopens after a 1-hour cooldown.</p>
          <Button variant="primary" onClick={handleMoodClick} disabled={isMoodCooldown} ariaLabel="Save your mood">
            {isMoodCooldown ? 'Mood saved for now ✅' : 'Save Your Mood'}
          </Button>
        </Card>

        <Card title="Today's Challenge 🎯">
          <DailyChallenge />
        </Card>

        <Card title="Play Games 🎮">
          <p style={{ color: '#334155' }}>One tap to start child-friendly activities and puzzles.</p>
          <Button variant="primary" onClick={() => navigate('/child/games')} ariaLabel="Play games">
            Play Games
          </Button>
        </Card>

        <Card title="My Progress Tree 🌳">
          <ProgressTracker />
        </Card>
      </div>

      <div style={{ marginTop: 16 }}>
        <SafeSpaceReminder />
      </div>
    </div>
  );
};

export default ChildDashboard;
