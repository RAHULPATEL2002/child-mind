import React from 'react';
import { Link } from 'react-router-dom';
import { reportGameSession } from '../../services/backendService';
import childApi from '../../services/childApi';

const EMOJIS = ['😀', '😢', '😡', '😴', '😨', '😍', '🤩', '😎']; // 8 pairs => 16 cards

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const createDeck = () => {
  const deck = [];
  EMOJIS.forEach((emoji) => {
    deck.push({ id: `${emoji}-a-${Math.random().toString(36).slice(2, 9)}`, emoji, matched: false, flipped: false });
    deck.push({ id: `${emoji}-b-${Math.random().toString(36).slice(2, 9)}`, emoji, matched: false, flipped: false });
  });
  return shuffle(deck);
};

const Card = ({ card, onClick, disabled }) => {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={card.flipped || card.matched}
      onClick={() => !disabled && onClick(card.id)}
      onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) onClick(card.id); }}
      style={{
        width: 84,
        height: 112,
        borderRadius: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: card.flipped || card.matched ? '#fff' : '#f8fafc',
        boxShadow: card.matched ? '0 10px 28px rgba(16,24,40,0.12)' : '0 6px 18px rgba(16,24,40,0.06)',
        cursor: disabled ? 'default' : 'pointer',
        transition: 'transform 180ms ease, background 180ms ease',
        transform: card.flipped ? 'rotateY(0deg) scale(1.02)' : 'rotateY(0deg) scale(1)',
        perspective: 800,
        textAlign: 'center',
        fontSize: 36,
        userSelect: 'none',
      }}
    >
      <div aria-hidden style={{ transform: card.flipped || card.matched ? 'none' : 'translateY(0)', fontSize: 36 }}>{card.flipped || card.matched ? card.emoji : '❓'}</div>
    </div>
  );
};

const MemoryMatchGame = () => {
  const [deck, setDeck] = React.useState(() => createDeck());
  const [firstPick, setFirstPick] = React.useState(null);
  const [secondPick, setSecondPick] = React.useState(null);
  const [moves, setMoves] = React.useState(0);
  const [matches, setMatches] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState(null);
  const [startTime, setStartTime] = React.useState(Date.now());

  const timeoutRef = React.useRef(null);
  const [reported, setReported] = React.useState(false);

  React.useEffect(() => {
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, []);

  const flipCard = (id) => {
    if (busy) return;
    setDeck((prev) => {
      const card = prev.find((c) => c.id === id);
      if (!card || card.flipped || card.matched) return prev;
      return prev.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    });

    if (!firstPick) {
      setFirstPick(id);
      setMessage(null);
      return;
    }

    if (firstPick && !secondPick) {
      setSecondPick(id);
      setBusy(true);

      // increment moves (one move per pair attempt)
      setMoves((m) => m + 1);

      // evaluate match after small delay to let UI show flip
      timeoutRef.current = setTimeout(() => {
        setDeck((prev) => {
          const first = prev.find((c) => c.id === firstPick);
          const second = prev.find((c) => c.id === id);
          if (!first || !second) return prev;

          if (first.emoji === second.emoji) {
            // mark matched
            setMatches((s) => s + 1);
            setMessage({ text: 'Great! 🎉', type: 'success' });
            return prev.map((c) => (c.emoji === first.emoji ? { ...c, matched: true, flipped: true } : c));
          }

          // not a match: flip back
          setMessage({ text: 'Try again 🙂', type: 'error' });
          return prev.map((c) => (c.id === firstPick || c.id === id ? { ...c, flipped: false } : c));
        });

        setFirstPick(null);
        setSecondPick(null);
        setBusy(false);

        // clear message
        setTimeout(() => setMessage(null), 900);
      }, 700);
    }
  };

  const resetGame = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setDeck(createDeck());
    setFirstPick(null);
    setSecondPick(null);
    setMoves(0);
    setMatches(0);
    setBusy(false);
    setMessage(null);
    setStartTime(Date.now());
  };

  const totalPairs = EMOJIS.length;
  const allMatched = matches === totalPairs;

  // report completion when all matched
  React.useEffect(() => {
    if (!allMatched || reported) return;
    setReported(true);

    (async () => {
      try {
        const duration = Math.max(1, Math.round((Date.now() - startTime) / 1000));
        const score = Math.max(0, totalPairs * 100 - moves * 10);
        // persist through childApi (handles server+local fallback)
        try { await childApi.saveGameSession('memory_match', score); } catch (e) {}
        // also attempt the main backend report
        try { await reportGameSession({ gameKey: 'memory_match', score, durationSeconds: duration, metadata: { moves, matches } }); } catch (e) {}
      } catch (err) {
        // ignore
      }
    })();
  }, [allMatched, reported, startTime, moves, matches, totalPairs]);
  return (
    <section aria-label="Memory match game" style={{ padding: 16 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Memory Match</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 18 }}>Memory Match</h3>
        <div style={{ fontSize: 14, color: '#475569' }}>Moves: <strong>{moves}</strong> • Matches: <strong>{matches}/{totalPairs}</strong></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, justifyItems: 'center', marginBottom: 12 }}>
        {deck.map((card) => (
          <Card key={card.id} card={card} onClick={flipCard} disabled={busy || card.matched} />
        ))}
      </div>

      <div style={{ minHeight: 28, display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 12 }}>
        {message && (
          <div role="status" aria-live="polite" style={{ padding: '6px 12px', borderRadius: 9999, background: message.type === 'success' ? '#E6F4EA' : '#FEF3F2', color: message.type === 'success' ? '#065f46' : '#7f1d1d', fontWeight: 700 }}>{message.text}</div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          onClick={resetGame}
          style={{ padding: '8px 14px', borderRadius: 9999, background: '#60a5fa', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}
        >
          Reset
        </button>

        {allMatched && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#065f46' }}>
            <span style={{ fontSize: 20 }}>🎉</span>
            <span>All pairs matched! Great job!</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default MemoryMatchGame;
