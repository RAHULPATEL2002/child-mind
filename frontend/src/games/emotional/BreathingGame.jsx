import React from 'react';
import { Link } from 'react-router-dom';
import { reportGameSession } from '../../services/backendService';
import childApi from '../../services/childApi';

const CYCLE_MS = 10000; // total cycle: inhale 4s, hold 2s, exhale 4s
const INHALE_MS = 4000;
const HOLD_MS = 2000;

const GuidanceText = ({ phase }) => {
  if (phase === 'inhale') return (
    <div style={{ fontSize: 16, fontWeight: 700 }}>Breathe in <span aria-hidden>🌬️</span></div>
  );
  if (phase === 'hold') return (
    <div style={{ fontSize: 16, fontWeight: 700 }}>Hold <span aria-hidden>✋</span></div>
  );
  return (
    <div style={{ fontSize: 16, fontWeight: 700 }}>Breathe out <span aria-hidden>😌</span></div>
  );
};

const BreathingGame = () => {
  const [running, setRunning] = React.useState(false);
  const [phase, setPhase] = React.useState('inhale');
  const intervalRef = React.useRef(null);
  const startRef = React.useRef(null);

  // Update phase based on elapsed time
  React.useEffect(() => {
    if (!running) return;

    startRef.current = Date.now();

    intervalRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startRef.current) % CYCLE_MS;

      if (elapsed < INHALE_MS) setPhase('inhale');
      else if (elapsed < INHALE_MS + HOLD_MS) setPhase('hold');
      else setPhase('exhale');
    }, 120);

    // set initial phase immediately
    const elapsed = 0;
    if (elapsed < INHALE_MS) setPhase('inhale');

    return () => {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [running]);

  const handleStartStop = async () => {
    if (running) {
      setRunning(false);
      setPhase('inhale');
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      // report a session
      try {
        const start = startRef.current || Date.now();
        const duration = Math.max(1, Math.round((Date.now() - start) / 1000));
        // Ensure we persist a session locally/server via childApi (fallback inside)
        try { await childApi.saveGameSession('breathing_exercise', null); } catch (e) {}
        // Also attempt the main backend report (if available)
        try { await reportGameSession({ gameKey: 'breathing_exercise', score: null, durationSeconds: duration, metadata: {} }); } catch (e) {}
      } catch (err) {
        // ignore
      }
    } else {
      setRunning(true);
    }
  };

  // CSS for animation - uses a 10s keyframe that matches inhale/hold/exhale
  const circleStyle = {
    width: 180,
    height: 180,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)',
    boxShadow: '0 10px 30px rgba(16,24,40,0.08)',
    transition: 'box-shadow 200ms ease, transform 200ms ease',
    animationName: 'breathe-scale',
    animationDuration: `${CYCLE_MS}ms`,
    animationIterationCount: 'infinite',
    animationTimingFunction: 'cubic-bezier(.2, .8, .2, 1)',
    animationPlayState: running ? 'running' : 'paused',
  };

  const outerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  };

  return (
    <section aria-label="Guided breathing" style={outerStyle}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Breathing exercise</span>
      </div>

      <div aria-hidden style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>Breathing exercise</div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div style={circleStyle}>
            <div style={{ width: 120, height: 120, borderRadius: '50%', background: running ? '#e6f4ff' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#0f172a', fontWeight: 700 }}>
              <span>{phase === 'inhale' ? 'In' : phase === 'hold' ? 'Hold' : 'Out'}</span>
            </div>
          </div>

          <div aria-live="polite">
            <GuidanceText phase={phase} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={handleStartStop}
          aria-pressed={running}
          style={{
            padding: '8px 14px',
            borderRadius: 9999,
            border: 'none',
            background: running ? '#ef4444' : '#60a5fa',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 700,
            boxShadow: '0 6px 18px rgba(16,24,40,0.08)'
          }}
        >
          {running ? 'Stop' : 'Start'}
        </button>

        <button
          type="button"
          onClick={() => { setRunning(false); setPhase('inhale'); if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; } }}
          style={{
            padding: '8px 14px',
            borderRadius: 9999,
            border: '1px solid #e6eef8',
            background: '#fff',
            color: '#0f172a',
            cursor: 'pointer',
            fontWeight: 700,
          }}
        >
          Reset
        </button>
      </div>

      <style>{`
        @keyframes breathe-scale {
          0% { transform: scale(1); }
          40% { transform: scale(1.6); }
          60% { transform: scale(1.6); }
          100% { transform: scale(1); }
        }
      `}</style>
    </section>
  );
};

export default BreathingGame;
