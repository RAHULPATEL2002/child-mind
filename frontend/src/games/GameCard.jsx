import React from 'react';
import { Button } from '../components/ui';

/**
 * GameCard
 * Props:
 * - title: string
 * - emoji: string
 * - description: string
 * - onClick: function
 */
const GameCard = ({ title, emoji = '🎮', description = '', onClick }) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick && onClick(); }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        padding: 18,
        borderRadius: 16,
        background: 'linear-gradient(180deg,#ffffff 0%, #fbfdff 100%)',
        boxShadow: '0 8px 24px rgba(16,24,40,0.06)',
        minWidth: 200,
        maxWidth: 280,
        cursor: 'pointer',
      }}
    >
      <div
        aria-hidden
        style={{
          fontSize: 48,
          width: 86,
          height: 86,
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#fff',
          boxShadow: '0 8px 20px rgba(16,24,40,0.04)',
        }}
      >
        <span style={{ fontSize: 40 }}>{emoji}</span>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{title}</div>
        {description && <div style={{ fontSize: 13, color: '#6b7280', marginTop: 6 }}>{description}</div>}
      </div>

      <div style={{ marginTop: 6 }}>
        <Button variant="primary" onClick={(e) => { e.stopPropagation(); onClick && onClick(); }} ariaLabel={`Play ${title}`}>
          Play
        </Button>
      </div>
    </div>
  );
};

export default GameCard;
