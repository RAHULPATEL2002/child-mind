import React from 'react';
import { Link } from 'react-router-dom';

const COLORS = [
  { id: 'blue', label: 'Blue', hex: '#60a5fa' },
  { id: 'red', label: 'Red', hex: '#f87171' },
  { id: 'green', label: 'Green', hex: '#34d399' },
  { id: 'yellow', label: 'Yellow', hex: '#fbbf24' },
  { id: 'purple', label: 'Purple', hex: '#c084fc' },
];

const SHAPES = ['circle', 'square'];
const DURATION_SECONDS = 30;
const NUM_ITEMS = 20;

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeItems() {
  const items = [];
  for (let i = 0; i < NUM_ITEMS; i++) {
    const color = rand(COLORS);
    const shape = rand(SHAPES);
    items.push({
      id: `item-${i}-${Math.random().toString(36).slice(2, 8)}`,
      color: color.id,
      colorHex: color.hex,
      shape,
      tapped: false,
      isTarget: color.id === 'blue' && shape === 'circle',
    });
  }
  return shuffle(items);
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const AttentionBooster = () => {
  const [items, setItems] = React.useState(() => makeItems());
  const [running, setRunning] = React.useState(false);
  const [secondsLeft, setSecondsLeft] = React.useState(DURATION_SECONDS);
  const [score, setScore] = React.useState(0);
  const [message, setMessage] = React.useState(null); // { text, type }
  const [targetsTotal, setTargetsTotal] = React.useState(() => items.filter((it) => it.isTarget).length);
  const [targetsFound, setTargetsFound] = React.useState(0);
  const timerRef = React.useRef(null);

  React.useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const startGame = () => {
    // Reset and start
    const newItems = makeItems();
    setItems(newItems);
    setTargetsTotal(newItems.filter((it) => it.isTarget).length);
    setTargetsFound(0);
    setScore(0);
    setMessage(null);
    setSecondsLeft(DURATION_SECONDS);
    setRunning(true);

    // timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          setRunning(false);
          setMessage({ text: `Time's up! You found ${targetsFound} targets.`, type: 'info' });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const handleTap = (id) => {
    if (!running || secondsLeft <= 0) return;
    setItems((prev) => {
      return prev.map((it) => {
        if (it.id !== id) return it;
        if (it.tapped) return it; // already tapped

        const tapped = { ...it, tapped: true };

        if (it.isTarget) {
          setScore((s) => s + 1);
          setTargetsFound((t) => t + 1);
          setMessage({ text: 'Great! ✅', type: 'success' });
        } else {
          setMessage({ text: 'Try again — find the blue circles!', type: 'error' });
        }

        // clear message shortly
        window.setTimeout(() => setMessage(null), 900);

        return tapped;
      });
    });
  };

  const resetGame = () => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    setItems(makeItems());
    setRunning(false);
    setSecondsLeft(DURATION_SECONDS);
    setScore(0);
    setTargetsFound(0);
    setMessage(null);
  };

  const targetsRemaining = Math.max(0, targetsTotal - targetsFound);

  return (
    <section aria-label="Attention booster" style={{ padding: 12 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Tap all BLUE circles</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Tap all BLUE circles</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>Find and tap the blue circular items. No rush — the game lasts 30 seconds.</div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{secondsLeft}s</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>Time left</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
        <button
          type="button"
          onClick={startGame}
          disabled={running}
          style={{ padding: '8px 12px', borderRadius: 9999, border: 'none', background: running ? '#94a3b8' : '#60a5fa', color: '#fff', fontWeight: 700, cursor: running ? 'default' : 'pointer' }}
        >
          Start
        </button>

        <button
          type="button"
          onClick={resetGame}
          style={{ padding: '8px 12px', borderRadius: 9999, border: '1px solid #e6eef8', background: '#fff', color: '#0f172a', fontWeight: 700 }}
        >
          Reset
        </button>

        <div style={{ marginLeft: 'auto', fontSize: 13, color: '#374151' }}>
          Score: <strong>{score}</strong> • Targets left: <strong>{targetsRemaining}</strong>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(64px, 1fr))', gap: 12 }}>
        {items.map((it) => (
          <div
            key={it.id}
            role="button"
            tabIndex={0}
            aria-pressed={it.tapped}
            onClick={() => handleTap(it.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleTap(it.id); }}
            style={{
              height: 72,
              borderRadius: it.shape === 'circle' ? '50%' : 12,
              background: it.tapped ? '#f3f4f6' : it.colorHex,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: it.tapped ? 'none' : '0 8px 20px rgba(16,24,40,0.08)',
              cursor: running && !it.tapped ? 'pointer' : 'default',
              transition: 'transform 140ms ease, opacity 140ms ease',
              opacity: it.tapped ? 0.6 : 1,
              transform: it.tapped ? 'scale(0.98)' : 'scale(1)',
              border: it.shape === 'circle' ? 'none' : '2px solid rgba(255,255,255,0.3)'
            }}
          >
            {/* For accessibility provide text description */}
            <span aria-hidden style={{ color: '#0f172a', fontWeight: 700, fontSize: 12 }}>{it.shape === 'circle' ? '○' : '▭'}</span>
          </div>
        ))}
      </div>

      <div style={{ minHeight: 28, display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: 10 }}>
        <div role="status" aria-live="polite" style={{ padding: '6px 12px', borderRadius: 9999, background: message ? (message.type === 'success' ? '#E6F4EA' : '#FFF1F2') : 'transparent', color: message ? (message.type === 'success' ? '#065f46' : '#7f1d1d') : 'transparent', fontWeight: 700 }}>
          {message ? message.text : ''}
        </div>
      </div>

      {(!running && secondsLeft === 0) && (
        <div style={{ marginTop: 12, textAlign: 'center', fontWeight: 800, color: '#0f172a' }}>🎉 Time's up! You scored {score}.</div>
      )}
    </section>
  );
};

export default AttentionBooster;
