import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui';

const STEPS = [
  {
    id: 'step1',
    prompt: 'You see someone sitting alone at lunch. What do you do?',
    options: [
      { id: 'invite', text: 'Invite them to sit with you', positive: true },
      { id: 'ignore', text: 'Sit somewhere else', positive: false },
      { id: 'ask', text: 'Ask if they want to play', positive: true },
    ],
  },
  {
    id: 'step2',
    prompt: 'Your friend forgot their homework. What do you do?',
    options: [
      { id: 'help', text: 'Offer to help', positive: true },
      { id: 'tease', text: 'Tease them', positive: false },
      { id: 'tell', text: 'Tell the teacher', positive: true },
    ],
  },
  {
    id: 'step3',
    prompt: 'Someone is being left out of a game. What do you do?',
    options: [
      { id: 'include', text: 'Ask them to join', positive: true },
      { id: 'shrug', text: 'Do nothing', positive: false },
      { id: 'check', text: 'Check if they want help', positive: true },
    ],
  },
];

const RolePlayStories = () => {
  const [index, setIndex] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState(null);
  const [positiveCount, setPositiveCount] = React.useState(0);

  const step = STEPS[index];

  const handleSelect = (opt) => {
    setSelectedOption(opt);
  };

  const handleNext = () => {
    if (!selectedOption) return;
    if (selectedOption.positive) setPositiveCount((p) => p + 1);
    setSelectedOption(null);
    setIndex((i) => Math.min(STEPS.length - 1, i + 1));
  };

  const handleBack = () => {
    if (index === 0) return;
    setIndex((i) => i - 1);
    setSelectedOption(null);
  };

  const handleRestart = () => {
    setIndex(0);
    setSelectedOption(null);
    setPositiveCount(0);
  };

  return (
    <section aria-label="Role play stories" style={{ padding: 16 }}>
      <div style={{ marginBottom: 8, fontSize: 13, color: '#64748b' }}>
        <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link> &nbsp;→&nbsp; <span style={{ fontWeight: 700 }}>Role Play Stories</span>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>Role Play Stories</div>
        <div style={{ color: '#475569', marginTop: 8 }}>Choose how you would respond in each short story.</div>
      </div>

      <div style={{ padding: 12, borderRadius: 12, background: '#fff', boxShadow: '0 6px 18px rgba(16,24,40,0.04)', marginBottom: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{step.prompt}</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          {step.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt)}
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                border: selectedOption && selectedOption.id === opt.id ? '2px solid #60a5fa' : '1px solid #e6eef8',
                background: '#fff',
                textAlign: 'left',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              {opt.text}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
          <Button variant="secondary" onClick={handleBack} ariaLabel="Back" disabled={index === 0}>Back</Button>
          {index < STEPS.length - 1 ? (
            <Button variant="primary" onClick={handleNext} ariaLabel="Next" disabled={!selectedOption}>Next</Button>
          ) : (
            <Button variant="primary" onClick={handleRestart} ariaLabel="Restart">Restart</Button>
          )}

          <div style={{ marginLeft: 'auto', fontSize: 13, color: '#475569' }}>Positive choices: <strong>{positiveCount}</strong></div>
        </div>
      </div>

      <div style={{ fontSize: 13, color: '#6b7280' }}>No right or wrong — the point is to practice kind and helpful responses.</div>
    </section>
  );
};

export default RolePlayStories;
