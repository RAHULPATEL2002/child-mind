import React, { useMemo } from 'react';
import { Card } from './ui';

/**
 * HelperTip Component
 * 
 * Daily rotating evidence-based coping skill tips.
 * Read-only, no tracking required.
 * Changes daily based on date.
 */
const HelperTip = () => {
  const tips = [
    {
      emoji: '🫁',
      title: 'Breathing Break',
      text: 'Take 3 slow breaths before reacting. It helps your brain think clearly.',
    },
    {
      emoji: '🧠',
      title: 'Feelings are OK',
      text: "It's okay to feel confused, angry, or sad sometimes. All feelings are normal.",
    },
    {
      emoji: '💬',
      title: 'Talk It Out',
      text: 'Talking to someone you trust can really help when things feel hard.',
    },
    {
      emoji: '🚶',
      title: 'Take a Break',
      text: 'When you feel upset, take a short walk or get some water. Your body needs it.',
    },
    {
      emoji: '💪',
      title: 'You Are Strong',
      text: 'Every time you work with your feelings, you get stronger. You are doing great!',
    },
    {
      emoji: '🎵',
      title: 'Music or Movement',
      text: 'Listen to your favorite song or dance a little. Movement helps feelings move.',
    },
    {
      emoji: '✍️',
      title: 'Write It Down',
      text: 'Writing or drawing about your feelings can help you understand them better.',
    },
    {
      emoji: '🤝',
      title: 'Ask for Help',
      text: 'Everyone needs help sometimes. It is brave to ask, not weak.',
    },
    {
      emoji: '😴',
      title: 'Rest Matters',
      text: 'Sleep helps your feelings feel better. Try to get good rest at night.',
    },
    {
      emoji: '🌟',
      title: 'Be Kind to Yourself',
      text: "You are doing your best. That's enough. Be as kind to yourself as you are to friends.",
    },
  ];

  // Select tip based on day of year (deterministic, changes daily)
  const todaysTip = useMemo(() => {
    const today = new Date();
    const start = new Date(today.getFullYear(), 0, 0);
    const diff = today - start;
    const dayOfYear = Math.floor(diff / (24 * 60 * 60 * 1000));
    return tips[dayOfYear % tips.length];
  }, []);

  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title="Today's Helper Tip 💡"
        style={{
          backgroundColor: '#fef3c7',
          borderColor: '#fcd34d',
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ fontSize: 32, flexShrink: 0 }}>{todaysTip.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#92400e', marginBottom: 4 }}>
              {todaysTip.title}
            </div>
            <div style={{ fontSize: 14, color: '#78350f', lineHeight: 1.5 }}>
              {todaysTip.text}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default HelperTip;
