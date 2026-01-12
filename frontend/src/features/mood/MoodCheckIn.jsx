import React from 'react';
import EmojiButton from '../../components/ui/EmojiButton';
import { saveMood } from './moodService';

const EMOJIS = [
  { id: 'happy', emoji: '😀', label: 'Happy', color: '#FFD166' },
  { id: 'neutral', emoji: '😐', label: 'Okay', color: '#A0E7E5' },
  { id: 'sad', emoji: '😢', label: 'Sad', color: '#9AD3BC' },
  { id: 'angry', emoji: '😡', label: 'Angry', color: '#FF8A80' },
  { id: 'tired', emoji: '😴', label: 'Tired', color: '#CBB9FF' },
];

const LABELS = EMOJIS.reduce((acc, e) => ({ ...acc, [e.id]: e.label }), {});

const MoodCheckIn = ({ onSave }) => {
  const [selected, setSelected] = React.useState(null);
  const [saved, setSaved] = React.useState(false);
  const [savedLabel, setSavedLabel] = React.useState('');
  const [saving, setSaving] = React.useState(false);

  const onSelect = async (id) => {
    if (saving) return;
    setSaving(true);
    setSelected(id);

    try {
      const entry = await saveMood(id);

      const label = LABELS[id] || id;
      setSavedLabel(label);
      setSaved(true);

      if (typeof onSave === 'function') onSave({ mood: id, label, entry });

      // Hide confirmation after a moment
      window.setTimeout(() => setSaved(false), 1600);
    } catch (err) {
      console.error('Failed to save mood:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Mood check-in"
      style={{
        padding: 16,
        borderRadius: 12,
        background: 'linear-gradient(180deg, #FFFDF7 0%, #F7FBFF 100%)',
        boxShadow: '0 8px 24px rgba(16,24,40,0.05)',
        maxWidth: 520,
        margin: '0 auto',
      }}
    >
      <h2
        style={{
          margin: 0,
          marginBottom: 12,
          color: '#284B63',
          fontSize: 20,
          textAlign: 'center',
        }}
      >
        How do you feel today?
      </h2>

      <div
        style={{
          display: 'flex',
          gap: 12,
          justifyContent: 'center',
          alignItems: 'center',
          padding: '10px 6px',
        }}
      >
        {EMOJIS.map((e) => {
          const isSelected = selected === e.id;
          const wrapperStyle = {
            borderRadius: 9999,
            padding: 6,
            transition: 'transform 220ms cubic-bezier(.2,.9,.3,1), background 220ms',
            transform: isSelected ? 'scale(1.06)' : 'scale(1)',
            background: isSelected ? e.color : 'transparent',
            boxShadow: isSelected ? '0 8px 20px rgba(16,24,40,0.12)' : 'none',
            display: 'inline-flex',
          };

          return (
            <div key={e.id} style={wrapperStyle}>
              <EmojiButton
                emoji={e.emoji}
                ariaLabel={e.label}
                onClick={() => onSelect(e.id)}
                size={64}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          height: 28,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 8,
        }}
      >
        <div
          role="status"
          aria-live="polite"
          style={{
            opacity: saved ? 1 : 0,
            transform: saved ? 'translateY(0)' : 'translateY(6px)',
            transition: 'opacity 200ms ease, transform 200ms ease',
            background: '#E6F4EA',
            color: '#0B6B3A',
            padding: '6px 12px',
            borderRadius: 9999,
            fontSize: 14,
          }}
        >
          {saved ? `${savedLabel} saved!` : ''}
        </div>
      </div>

      <p
        style={{
          marginTop: 12,
          textAlign: 'center',
          color: '#627D98',
          fontSize: 12,
        }}
      >
        Pick an emoji — your mood will be saved to your account when possible.
      </p>
    </section>
  );
};

export default MoodCheckIn;
