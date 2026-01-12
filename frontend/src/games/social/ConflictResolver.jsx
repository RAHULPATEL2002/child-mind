import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui';

const SCENARIO = 'Two kids both want the same toy. What do you do?';

const OPTIONS = [
  { id: 'calm-suggest', text: 'Suggest taking turns', calm: true, feedback: 'Nice — taking turns is fair and calm.' },
  { id: 'calm-share', text: 'Offer to share', calm: true, feedback: 'Great — sharing helps everyone feel good.' },
  { id: 'angry-grab', text: 'Grab the toy', calm: false, feedback: 'That might make things worse — try a calm idea instead.' },
];

const ConflictResolver = () => {
  const [selected, setSelected] = React.useState(null);

  const handleChoose = (opt) => setSelected(opt);
  const handleTryAgain = () => setSelected(null);

  return (
    <section aria-label="Conflict resolver" style={{ padding: 16 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Conflict Resolver</span>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Conflict Resolver</div>
        <div style={{ color: '#475569', marginTop: 8 }}>{SCENARIO}</div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => handleChoose(o)}
            style={{ padding: '10px 12px', borderRadius: 12, background: '#fff', border: '1px solid #e6eef8', cursor: 'pointer', fontWeight: 700 }}
          >
            {o.text}
          </button>
        ))}
      </div>

      <div style={{ minHeight: 48 }}>
        {selected ? (
          <div role="status" aria-live="polite" style={{ padding: 12, borderRadius: 12, background: selected.calm ? '#E6F4EA' : '#FFF1F2', color: selected.calm ? '#065f46' : '#7f1d1d', fontWeight: 700 }}>
            <div style={{ marginBottom: 8 }}>{selected.calm ? 'Good choice! ✅' : 'Hmm — that might lead to more trouble.'}</div>
            <div style={{ fontWeight: 500 }}>{selected.feedback}</div>
            <div style={{ marginTop: 10 }}>
              <Button variant="secondary" onClick={handleTryAgain} ariaLabel="Try another approach">Try another</Button>
            </div>
          </div>
        ) : (
          <div style={{ color: '#6b7280' }}>Pick a response to see tips for resolving the conflict.</div>
        )}
      </div>
    </section>
  );
};

export default ConflictResolver;
