import React from 'react';

/**
 * Rounded card with soft shadow.
 * Props:
 * - title?: string
 * - children: ReactNode
 * - className?: string
 * - style?: object (overrides)
 */
const Card = ({ title, children, className = '', style = {} }) => {
  const containerStyle = {
    borderRadius: 12,
    background: '#ffffff',
    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
    padding: 16,
    boxSizing: 'border-box',
    ...style,
  };

  const titleStyle = {
    fontSize: 18,
    fontWeight: 600,
    marginBottom: 10,
    color: '#0f172a',
  };

  return (
    <div className={className} style={containerStyle}>
      {title && <div style={titleStyle}>{title}</div>}
      <div>{children}</div>
    </div>
  );
};

export default Card;
