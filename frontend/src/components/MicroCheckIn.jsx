import React, { useState } from 'react';
import { Card, Button } from './ui';
import { saveQuickCheckIn } from '../services/emotionApi';

/**
 * MicroCheckIn Component
 * 
 * Light emotional awareness check-in for children.
 * 3 emoji options: 🙂 Okay, 😐 Not sure, 🙁 Not great
 * Optional - does NOT save full mood, only flags for trend tracking
 * Positioned below "Save Your Mood" card
 */
const MicroCheckIn = ({ onCheckIn = () => {} }) => {
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const options = [
    { emoji: '🙂', label: 'Okay', value: 'okay' },
    { emoji: '😐', label: 'Not sure', value: 'not_sure' },
    { emoji: '🙁', label: 'Not great', value: 'not_great' },
  ];

  const handleSelect = (value) => {
    setSelected(value);
  };

  const handleSubmit = async () => {
    if (!selected || loading) return;

    setLoading(true);
    try {
      // Save to backend
      await saveQuickCheckIn(selected);

      // Call parent callback
      onCheckIn(selected);
      setSubmitted(true);

      // Reset after 2 seconds
      setTimeout(() => {
        setSelected(null);
        setSubmitted(false);
        setLoading(false);
      }, 2000);
    } catch (err) {
      console.error('Error with micro check-in:', err);
      setLoading(false);
      // Show error briefly then reset
      setSubmitted(false);
      setSelected(null);
    }
  };

  if (submitted) {
    return (
      <div style={{ marginBottom: 16 }}>
        <Card style={{ backgroundColor: '#f0fdf4', borderColor: '#86efac' }}>
          <div style={{ textAlign: 'center', padding: '12px 0', fontSize: 14, color: '#166534' }}>
            ✅ Thanks for checking in!
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <Card title="Just checking in... 💙">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 14, color: '#475569' }}>
            How does today feel so far?
          </div>

          {/* Emoji buttons */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'space-around' }}>
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleSelect(opt.value)}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '16px 8px',
                  borderRadius: 12,
                  border: selected === opt.value ? '3px solid #3b82f6' : '2px solid #e2e8f0',
                  backgroundColor: selected === opt.value ? '#eff6ff' : '#f8fafc',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 200ms ease',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                <span style={{ fontSize: 28 }}>{opt.emoji}</span>
                <span style={{ fontSize: 12, fontWeight: 500, color: '#475569' }}>
                  {opt.label}
                </span>
              </button>
            ))}
          </div>

          {/* Submit button */}
          {selected && (
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={loading}
              style={{ padding: '10px 16px', fontSize: 14 }}
            >
              {loading ? '⏳ Saving...' : 'Got it 👍'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default MicroCheckIn;
