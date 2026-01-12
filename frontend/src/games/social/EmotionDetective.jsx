import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui';

const SCENARIO = "Your friend looks sad. What do you do?";

const CHOICES = [
  { id: 'ask', emoji: '💬', label: 'Ask what’s wrong', feedback: 'That’s kind — asking shows you care!', positive: true },
  { id: 'joke', emoji: '😄', label: 'Make a joke', feedback: 'Maybe — sometimes jokes help, but asking first is kinder.', positive: false },
  { id: 'give-space', emoji: '🤝', label: 'Give them space', feedback: 'Giving space can be good if they need it, then check in later.', positive: true },
];

const EmotionDetective = () => {
  const [selected, setSelected] = React.useState(null);

  const handleSelect = (choice) => {
    setSelected(choice);
  };

  const handleTryAgain = () => setSelected(null);

  return (
    <section aria-label="Emotion detective" style={{ padding: 16 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Emotion Detective</span>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Emotion Detective</div>
        <div style={{ color: '#475569', marginTop: 8 }}>{SCENARIO}</div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        {CHOICES.map((c) => (
          <div key={c.id} style={{ textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => handleSelect(c)}
              aria-label={c.label}
              style={{
                width: 96,
                height: 96,
                borderRadius: 18,
                fontSize: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: selected && selected.id === c.id ? '#E6F4EA' : '#fff',
                boxShadow: '0 8px 20px rgba(16,24,40,0.06)',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <span aria-hidden>{c.emoji}</span>
            </button>
            <div style={{ marginTop: 8, fontSize: 13, color: '#374151' }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ minHeight: 48 }}>
        {selected ? (
          <div role="status" aria-live="polite" style={{ padding: 12, borderRadius: 12, background: selected.positive ? '#E6F4EA' : '#FFF1F2', color: selected.positive ? '#065f46' : '#7f1d1d', fontWeight: 700 }}>
            <span style={{ marginRight: 8 }}>{selected.positive ? 'Great choice! 🎉' : 'Good try!'}</span>
            <span style={{ fontWeight: 500 }}>{selected.feedback}</span>
            <div style={{ marginTop: 10 }}>
              <Button variant="secondary" onClick={handleTryAgain} ariaLabel="Try another scenario">Try another</Button>
            </div>
          </div>
        ) : (
          <div style={{ color: '#6b7280' }}>Pick a choice to see a gentle tip.</div>
        )}
      </div>
    </section>
  );
};

export default EmotionDetective;
