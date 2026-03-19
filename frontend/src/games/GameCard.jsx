import React from 'react';

/**
 * GameCard - Child-friendly clickable game card
 * Props:
 * - title: string
 * - emoji: string
 * - description: string
 * - onClick: function
 */
const GameCard = ({ title, emoji = '🎮', description = '', onClick }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick && onClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      className="game-card"
    >
      <div className="game-card__icon">
        <span>{emoji}</span>
      </div>

      <div>
        <h4 className="game-card__title">{title}</h4>
        {description && <p className="game-card__description">{description}</p>}
      </div>

      <button
        type="button"
        className="game-card__button"
        onClick={(e) => {
          e.stopPropagation();
          onClick && onClick();
        }}
        aria-label={`Play ${title} game`}
      >
        Play
      </button>
    </div>
  );
};

export default GameCard;
