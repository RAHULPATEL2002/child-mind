import React from 'react';
import { Link } from 'react-router-dom';
import { Button, EmojiButton } from '../../components/ui';

const EMOTIONS = [
  { id: 'happy', emoji: '😀', label: 'Happy', color: '#FFD166' },
  { id: 'sad', emoji: '😢', label: 'Sad', color: '#9AD3BC' },
  { id: 'angry', emoji: '😡', label: 'Angry', color: '#FF8A80' },
  { id: 'sleepy', emoji: '😴', label: 'Sleepy', color: '#CBB9FF' },
  { id: 'scared', emoji: '😨', label: 'Scared', color: '#A0E7E5' },
];

function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const EmotionMatchGame = () => {
  const [emojiOrder] = React.useState(() => shuffleArray(EMOTIONS));
  const [labelOrder] = React.useState(() => shuffleArray(EMOTIONS));

  const [selectedEmoji, setSelectedEmoji] = React.useState(null);
  const [matched, setMatched] = React.useState(new Set());
  const [score, setScore] = React.useState(0);
  const [message, setMessage] = React.useState(null); // { text, type }
  const [wrongFlash, setWrongFlash] = React.useState(false);

  const handleSelectEmoji = (id) => {
    if (matched.has(id)) return;
    setSelectedEmoji(id);
    setMessage(null);
  };

  const clearMessageAfter = (ms = 1200) => {
    window.setTimeout(() => setMessage(null), ms);
  };

  const handleSelectLabel = (id) => {
    if (matched.has(id)) return;
    if (!selectedEmoji) {
      setMessage({ text: 'Tap an emoji first!', type: 'info' });
      clearMessageAfter(1200);
      return;
    }

    if (selectedEmoji === id) {
      // correct
      setMatched((prev) => new Set(prev).add(id));
      setScore((s) => s + 1);
      setMessage({ text: 'Great Job! 🎉', type: 'success' });
      setSelectedEmoji(null);
      clearMessageAfter(1400);
    } else {
      // wrong
      setMessage({ text: "Not quite — try again!", type: 'error' });
      setWrongFlash(true);
      setSelectedEmoji(null);
      window.setTimeout(() => setWrongFlash(false), 500);
      clearMessageAfter(1200);
    }
  };

  const resetGame = () => {
    setSelectedEmoji(null);
    setMatched(new Set());
    setScore(0);
    setMessage(null);
  };

  const allMatched = matched.size === EMOTIONS.length;

  return (
    <section aria-label="Emotion match game" style={{ padding: 16 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Match the feeling</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>Match the feeling</h3>
        <div style={{ fontSize: 14, color: '#475569' }}>Score: <strong>{score}</strong></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))', gap: 12, marginBottom: 16 }}>
        {emojiOrder.map((e) => {
          const isSelected = selectedEmoji === e.id;
          const isMatched = matched.has(e.id);
          return (
            <div key={e.id} style={{ textAlign: 'center' }}>
              <div
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => handleSelectEmoji(e.id)}
                onKeyDown={(ev) => { if (ev.key === 'Enter') handleSelectEmoji(e.id); }}
                style={{
                  display: 'inline-flex',
                  width: 84,
                  height: 84,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isMatched ? '#d1fae5' : isSelected ? (e.color || '#fff') : '#fff',
                  boxShadow: isMatched ? '0 8px 20px rgba(16,24,40,0.08)' : '0 6px 16px rgba(16,24,40,0.06)',
                  fontSize: 36,
                  cursor: isMatched ? 'default' : 'pointer',
                  transition: 'transform 160ms ease, background 160ms ease',
                  transform: isSelected ? 'scale(1.06)' : 'scale(1)'
                }}
              >
                <span aria-hidden>{e.emoji}</span>
              </div>
              <div style={{ marginTop: 8, fontSize: 13, color: isMatched ? '#065f46' : '#374151' }}>{isMatched ? 'Matched' : ''}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 12 }}>
        {labelOrder.map((l) => {
          const isMatched = matched.has(l.id);
          return (
            <Button
              key={l.id}
              variant={isMatched ? 'secondary' : 'primary'}
              onClick={() => handleSelectLabel(l.id)}
              ariaLabel={`Select label ${l.label}`}
              style={{ minWidth: 140, padding: '12px 18px', borderRadius: 12, fontSize: 16, opacity: isMatched ? 0.6 : 1, cursor: isMatched ? 'default' : 'pointer' }}
              disabled={isMatched}
            >
              {l.label}
            </Button>
          );
        })}
      </div>

      <div style={{ minHeight: 28, display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 12 }}>
        {message && (
          <div
            role="status"
            aria-live="polite"
            style={{
              padding: '6px 12px',
              borderRadius: 9999,
              background: message.type === 'success' ? '#E6F4EA' : message.type === 'error' ? '#FFEAEA' : '#F0F9FF',
              color: message.type === 'success' ? '#065f46' : message.type === 'error' ? '#991b1b' : '#0f172a',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              transform: wrongFlash ? 'translateY(2px)' : 'translateY(0)',
              transition: 'transform 120ms ease',
            }}
          >
            {message.type === 'success' && <span aria-hidden>🎉</span>}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <Button variant="secondary" onClick={resetGame} ariaLabel="Reset game">Reset</Button>
        {allMatched && (
          <div style={{ fontSize: 14, color: '#065f46', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>🎉 All matched! Great job!</div>
        )}
      </div>
    </section>
  );
};

export default EmotionMatchGame;
