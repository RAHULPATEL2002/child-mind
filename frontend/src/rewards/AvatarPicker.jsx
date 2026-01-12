import React from 'react';

const AVATAR_KEY = 'child_avatar_v1';
const AVATARS = ['🐱','🐶','🦊','🐼','🦁','🐵'];

function readAvatar() {
  try { return localStorage.getItem(AVATAR_KEY) || null; } catch (err) { return null; }
}

function writeAvatar(value) {
  try { localStorage.setItem(AVATAR_KEY, value); } catch (err) {}
}

const AvatarPicker = ({ onChange }) => {
  const [selected, setSelected] = React.useState(() => readAvatar());

  const handleSelect = async (a) => {
    setSelected(a);
    writeAvatar(a);
    if (typeof onChange === 'function') onChange(a);

    // try to persist as a 'avatar' reward on server
    try {
      const key = `avatar_${encodeURIComponent(a)}`;
      await import('../services/backendService').then((m) => m.createReward({ rewardType: 'avatar', key }));
    } catch (err) {
      // ignore server errors; keep local selection
      console.warn('Failed to persist avatar to server', err);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {AVATARS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => handleSelect(a)}
            aria-label={`Select avatar ${a}`}
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              fontSize: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: selected === a ? '2px solid #60a5fa' : '1px solid #e6eef8',
              background: '#fff',
              cursor: 'pointer'
            }}
          >
            <span aria-hidden>{a}</span>
          </button>
        ))}
      </div>

      <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
        <div style={{ fontSize: 13, color: '#475569' }}>Selected avatar</div>
        <div style={{ fontSize: 36 }}>{selected || '—'}</div>
      </div>
    </div>
  );
};

export default AvatarPicker;