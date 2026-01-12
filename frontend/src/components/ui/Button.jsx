import React from 'react';

/**
 * Accessible rounded button with variants.
 * Props:
 * - variant: 'primary' | 'secondary'
 * - onClick: function
 * - disabled: boolean
 * - ariaLabel: string
 */

const styles = {
  base: {
    borderRadius: 9999,
    padding: '8px 14px',
    fontSize: 15,
    fontWeight: 600,
    border: 'none',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'background-color 150ms ease, transform 100ms ease, box-shadow 150ms ease',
  },
  variants: {
    primary: {
      background: '#2563eb',
      color: '#fff',
      boxShadow: '0 6px 12px rgba(37,99,235,0.12)',
    },
    secondary: {
      background: '#f3f4f6',
      color: '#111827',
      boxShadow: 'none',
    },
  },
  disabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
    transform: 'none',
  },
};

const Button = React.forwardRef(({
  variant = 'primary',
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  ariaLabel,
}, ref) => {
  const variantStyle = styles.variants[variant] || styles.variants.primary;
  const combined = {
    ...styles.base,
    ...variantStyle,
    ...(disabled ? styles.disabled : {}),
  };

  return (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      className={className}
      style={combined}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
});

export default Button;
