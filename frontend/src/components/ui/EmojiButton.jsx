import React from 'react';

/**
 * Large emoji button with hover animation.
 * Props:
 * - emoji: string (emoji character)
 * - onClick: function
 * - size: number (px)
 * - ariaLabel: string
 */

const EmojiButton = ({ emoji = '😊', onClick, className = '', ariaLabel, size = 56 }) => {
  const baseStyle = {
    width: size,
    height: size,
    borderRadius: '50%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: Math.floor(size * 0.6),
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    transition: 'transform 160ms ease, box-shadow 160ms ease',
  };

  const hoverStyle = {
    transform: 'scale(1.08)',
    boxShadow: '0 6px 18px rgba(16,24,40,0.08)',
  };

  const [hover, setHover] = React.useState(false);

  return (
    <button
      type="button"
      aria-label={ariaLabel || emoji}
      className={className}
      onClick={onClick}
      style={{ ...baseStyle, ...(hover ? hoverStyle : {}) }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <span aria-hidden="true">{emoji}</span>
    </button>
  );
};

export default EmojiButton;
