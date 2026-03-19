import React, { useMemo } from 'react';
import { Card } from './ui';

const TIPS = [
  'Listening calmly and without judgment helps children feel safe sharing their emotions.',
  'Gentle conversation can help your child feel supported.',
  'Creating space for emotions builds trust between you and your child.',
  'Reflecting back what you hear shows your child you understand them.',
  'Validation matters more than trying to "fix" feelings.',
  'Regular check-ins help children feel heard and supported.',
  'Children learn emotional skills by watching how you handle your own feelings.',
  'A calm presence is often the best response to difficult emotions.',
];

/**
 * ParentSupportTip Component
 * 
 * Rotating support messages for parents
 * Static array, no CTA buttons
 */
const ParentSupportTip = () => {
  // Rotate daily
  const todaysTip = useMemo(() => {
    const today = new Date();
    const start = new Date(today.getFullYear(), 0, 0);
    const diff = today - start;
    const dayOfYear = Math.floor(diff / (24 * 60 * 60 * 1000));
    return TIPS[dayOfYear % TIPS.length];
  }, []);

  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title="Support Tip for Parents 💡"
        style={{
          backgroundColor: '#fef3c7',
          borderColor: '#fcd34d',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 15, color: '#92400e', lineHeight: 1.6 }}>
            {todaysTip}
          </div>
          <div style={{ fontSize: 12, color: '#b45309', fontStyle: 'italic' }}>
            💛 Small moments of connection matter most.
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ParentSupportTip;
