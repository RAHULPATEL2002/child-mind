import React from 'react';
import CHALLENGES from './challengesData';

const SELECT_KEY_PREFIX = 'daily_challenge_selected_';
const COMPLETED_KEY_PREFIX = 'daily_challenge_completed_';

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function pickRandomChallenge() {
  if (!Array.isArray(CHALLENGES) || CHALLENGES.length === 0) return null;
  const idx = Math.floor(Math.random() * CHALLENGES.length);
  return CHALLENGES[idx];
}

const DailyChallenge = () => {
  const [challenge, setChallenge] = React.useState(null);
  const [completed, setCompleted] = React.useState(false);
  const [celebrate, setCelebrate] = React.useState(false);

  React.useEffect(() => {
    const day = getTodayKey();

    // Load or create today's selected challenge
    try {
      const raw = localStorage.getItem(SELECT_KEY_PREFIX + day);
      if (raw) {
        const parsed = JSON.parse(raw);
        const found = CHALLENGES.find((c) => c.id === parsed.id);
        if (found) setChallenge(found);
        else {
          // fallback: pick new
          const picked = pickRandomChallenge();
          setChallenge(picked);
          localStorage.setItem(SELECT_KEY_PREFIX + day, JSON.stringify({ id: picked.id, selectedAt: new Date().toISOString() }));
        }
      } else {
        const picked = pickRandomChallenge();
        setChallenge(picked);
        localStorage.setItem(SELECT_KEY_PREFIX + day, JSON.stringify({ id: picked.id, selectedAt: new Date().toISOString() }));
      }

      // Load completion
      const comp = localStorage.getItem(COMPLETED_KEY_PREFIX + day);
      setCompleted(!!comp);
    } catch (err) {
      console.error('DailyChallenge load error', err);
    }
  }, []);

  const handleComplete = () => {
    if (!challenge) return;
    const day = getTodayKey();
    const payload = { id: challenge.id, timestamp: new Date().toISOString() };
    try {
      localStorage.setItem(COMPLETED_KEY_PREFIX + day, JSON.stringify(payload));
      setCompleted(true);
      setCelebrate(true);
      // stop celebration after short time
      window.setTimeout(() => setCelebrate(false), 1800);
    } catch (err) {
      console.error('Failed to save completion', err);
    }
  };

  if (!challenge) {
    return (
      <div style={{ padding: 16, borderRadius: 12, background: '#ffffff', boxShadow: '0 6px 18px rgba(16,24,40,0.04)' }}>
        <div style={{ textAlign: 'center', color: '#374151' }}>Loading challenge…</div>
      </div>
    );
  }

  return (
    <section
      aria-label="Daily challenge"
      style={{
        padding: 16,
        borderRadius: 12,
        background: 'linear-gradient(180deg,#FFF8F3 0%, #F6FFF9 100%)',
        boxShadow: '0 8px 24px rgba(16,24,40,0.05)',
        maxWidth: 560,
        margin: '0 auto',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            aria-hidden
            style={{
              fontSize: 36,
              width: 60,
              height: 60,
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fff',
              boxShadow: '0 6px 14px rgba(16,24,40,0.06)',
            }}
          >
            {challenge.emoji}
          </div>

          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{challenge.title}</div>
            <div style={{ fontSize: 13, color: '#475569', marginTop: 6 }}>{challenge.description}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <button
            type="button"
            onClick={handleComplete}
            disabled={completed}
            aria-pressed={completed}
            style={{
              padding: '10px 14px',
              borderRadius: 9999,
              background: completed ? '#d1fae5' : '#60a5fa',
              color: completed ? '#065f46' : '#fff',
              border: 'none',
              cursor: completed ? 'default' : 'pointer',
              fontWeight: 700,
              boxShadow: completed ? 'none' : '0 8px 20px rgba(96,165,250,0.18)',
              transition: 'transform 160ms ease, background 160ms',
            }}
          >
            {completed ? 'Completed' : 'I Did It!'}
          </button>

          <div style={{ minHeight: 28 }}>
            <div
              role="status"
              aria-live="polite"
              style={{
                opacity: celebrate ? 1 : completed ? 1 : 0,
                transform: celebrate ? 'translateY(0)' : 'translateY(6px)',
                transition: 'opacity 200ms ease, transform 200ms ease',
                fontSize: 14,
                color: '#065f46',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {celebrate ? (
                <>
                  <span style={{ fontSize: 20 }}>🎉</span>
                  <span>Nice job! You completed today’s challenge.</span>
                </>
              ) : completed ? (
                <span>Completed ✅</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Simple floating confetti effect using emoji (pure CSS-ish with inline style) */}
      {celebrate && (
        <div
          aria-hidden
          style={{
            position: 'relative',
            marginTop: 12,
            height: 36,
            overflow: 'visible',
          }}
        >
          <div style={{ position: 'absolute', left: '10%', animation: 'bounceConfetti 900ms ease-out' }}>
            🎈
          </div>
          <div style={{ position: 'absolute', left: '40%', animation: 'bounceConfetti 1100ms ease-out' }}>
            ✨
          </div>
          <div style={{ position: 'absolute', left: '70%', animation: 'bounceConfetti 1000ms ease-out' }}>
            🎉
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounceConfetti { 
          0% { transform: translateY(0) scale(0.9); opacity: 0 }
          20% { opacity: 1 }
          100% { transform: translateY(-36px) scale(1); opacity: 0 }
        }
      `}</style>
    </section>
  );
};

export default DailyChallenge;
