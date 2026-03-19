import React from 'react';

/**
 * ClinicalEthicsDisclaimer Component
 * 
 * Non-diagnostic disclaimer per clinical ethics standards
 * Displayed in footer
 */
const ClinicalEthicsDisclaimer = () => {
  return (
    <div
      style={{
        padding: '12px 16px',
        backgroundColor: '#f0f9ff',
        borderTop: '1px solid #bfdbfe',
        borderRadius: '8px',
        marginTop: '16px',
      }}
    >
      <p style={{ fontSize: 12, color: '#1e40af', lineHeight: 1.6, margin: 0 }}>
        <strong>Important:</strong> ChildMind provides supportive tools for emotional awareness.
        This platform does not replace licensed medical care.
        For urgent concerns, please contact a qualified professional.
      </p>
    </div>
  );
};

export default ClinicalEthicsDisclaimer;
