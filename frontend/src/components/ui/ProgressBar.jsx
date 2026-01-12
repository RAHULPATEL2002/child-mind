import React from 'react';

/**
 * Percentage-based progress bar. Animated fill.
 * Props:
 * - percentage: number (0-100)
 * - color: string (CSS color)
 * - height: number (px)
 * - ariaLabel: string
 */

const ProgressBar = ({ percentage = 0, color = '#4ade80', height = 10, className = '', ariaLabel }) => {
  const pct = Math.max(0, Math.min(100, percentage));

  const containerStyle = {
    background: '#e6e6e6',
    borderRadius: height,
    overflow: 'hidden',
    width: '100%',
    height,
  };

  const barStyle = {
    width: `${pct}%`,
    height: '100%',
    background: color,
    transition: 'width 600ms ease',
  };

  return (
    <div
      className={className}
      role="progressbar"
      aria-label={ariaLabel || 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      style={containerStyle}
    >
      <div style={barStyle} />
    </div>
  );
};

export default ProgressBar;
