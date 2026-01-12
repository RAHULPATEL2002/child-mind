import React from 'react';
import { useNavigate } from 'react-router-dom';
import classifyText from './emotionClassifier';
import { saveMood } from '../features/mood/moodService';
import BreathingGame from '../games/emotional/BreathingGame';

const SUGGESTIONS = {
  happy: [{ type: 'game', label: 'Play a game' } , { type: 'activity', label: 'Draw your mood' }],
  sad: [{ type: 'breathing', label: 'Try breathing' }, { type: 'activity', label: 'Draw your mood' }],
  angry: [{ type: 'breathing', label: 'Try breathing' }, { type: 'activity', label: 'Take a walk' }],
  tired: [{ type: 'activity', label: 'Quiet time' } , { type: 'breathing', label: 'Gentle breaths' }],
  anxious: [{ type: 'breathing', label: 'Try breathing' }, { type: 'talk', label: 'Talk to an adult' }],
  neutral: [{ type: 'game', label: 'Play a fun game' }, { type: 'activity', label: 'Draw or color' }],
};

const kindnessReplies = {
  happy: ["That’s wonderful — I’m happy for you!"],
  sad: ["I’m sorry you’re feeling sad. It’s okay — I’m here with you."],
  angry: ["I hear you. When we’re angry, slow breaths can help."],
  tired: ["It sounds like your body needs a rest. Maybe a quiet moment would help."],
  anxious: ["That sounds worrying. Try a few slow breaths — you’re not alone."],
  neutral: ["Thanks for telling me — that helps me understand how you feel."],
};

const EmotionChat = () => {
  const [text, setText] = React.useState('');
  const [lastResult, setLastResult] = React.useState(null);
  const [savedMsg, setSavedMsg] = React.useState(false);
  const [showBreathing, setShowBreathing] = React.useState(false);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e && e.preventDefault();
    const trimmed = (text || '').trim();
    if (!trimmed) {
      setLastResult({ emotion: 'neutral', confidence: 0.45, message: 'Try typing how you feel in a few words.' });
      return;
    }

    const result = classifyText(trimmed);

    // store detected emotion using existing mood service
    try {
      await saveMood(result.emotion);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 1200);
    } catch (err) {
      // ignore — offline fallback applied in service
    }

    const replies = kindnessReplies[result.emotion] || kindnessReplies.neutral;

    setLastResult({ ...result, reply: replies[Math.floor(Math.random() * replies.length)] });

    setText('');
  };

  const handleSuggestion = (s) => {
    if (s.type === 'game') {
      navigate('/games');
    } else if (s.type === 'breathing') {
      setShowBreathing(true);
      // scroll into view or focus handled by rendering below
    } else if (s.type === 'activity') {
      setLastResult((r) => ({ ...r, message: `Try: ${s.label} — it's a nice way to express how you feel.` }));
    } else if (s.type === 'talk') {
      setLastResult((r) => ({ ...r, message: 'Talking to a parent or teacher can help. Would you like to tell someone?' }));
    }
  };

  return (
    <section aria-label="Emotion chat" style={{ padding: 12 }}>
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>How are you feeling?</div>

      <form onSubmit={onSubmit} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a few words about how you feel"
          aria-label="Type how you feel"
          style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #e6eef8' }}
        />
        <button type="submit" style={{ padding: '10px 14px', borderRadius: 10, background: '#60a5fa', color: '#fff', border: 'none', fontWeight: 700 }}>Tell</button>
      </form>

      <div style={{ minHeight: 48, marginBottom: 12 }}>
        {savedMsg && (
          <div role="status" aria-live="polite" style={{ padding: '8px 12px', background: '#E6F4EA', color: '#065f46', borderRadius: 9999, display: 'inline-block', fontWeight: 700 }}>Saved!</div>
        )}
      </div>

      <div style={{ minHeight: 72 }}>
        {lastResult ? (
          <div style={{ padding: 12, borderRadius: 12, background: '#fff', boxShadow: '0 6px 18px rgba(16,24,40,0.04)' }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>{lastResult.reply}</div>
            <div style={{ color: '#475569', marginBottom: 8 }}>{`I detected: ${lastResult.emotion} (confidence ${Math.round(lastResult.confidence * 100)}%)`}</div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(SUGGESTIONS[lastResult.emotion] || SUGGESTIONS.neutral).map((s) => (
                <button key={s.label} type="button" onClick={() => handleSuggestion(s)} style={{ padding: '8px 12px', borderRadius: 9999, border: '1px solid #e6eef8', background: '#fff', cursor: 'pointer' }}>{s.label}</button>
              ))}
            </div>

            {lastResult.message && <div style={{ marginTop: 8, color: '#6b7280' }}>{lastResult.message}</div>}
          </div>
        ) : (
          <div style={{ color: '#6b7280' }}>I’m here to listen — type how you feel and I’ll try to help.</div>
        )}
      </div>

      {showBreathing && (
        <div style={{ marginTop: 12 }}>
          <BreathingGame />
        </div>
      )}
    </section>
  );
};

export default EmotionChat;