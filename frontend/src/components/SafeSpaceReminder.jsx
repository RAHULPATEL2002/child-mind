import React from 'react';
import { Card } from './ui';

/**
 * SafeSpaceReminder Component
 * 
 * Non-dismissible footer card reinforcing emotional safety & trust.
 * Trauma-informed design standard.
 * Should appear at the very bottom of the child dashboard.
 */
const SafeSpaceReminder = () => {
  return (
    <div style={{ marginTop: 32, marginBottom: 24 }}>
      <Card
        style={{
          backgroundColor: '#dbeafe',
          borderColor: '#7dd3fc',
          textAlign: 'center',
          padding: '16px',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 500,
            color: '#0c4a6e',
            lineHeight: 1.6,
          }}
        >
          <div style={{ fontSize: 20, marginBottom: 8 }}>💙</div>
          <div>
            This is a safe space.
            <br />
            There are no right or wrong feelings here.
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SafeSpaceReminder;
