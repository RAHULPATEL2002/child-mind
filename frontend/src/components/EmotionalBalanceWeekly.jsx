import React, { useState, useEffect } from 'react';
import { Card } from './ui';
import { getRecentMoods } from '../services/emotionApi';

/**
 * EmotionalBalanceWeekly Component
 * 
 * PSYCHOLOGY-SAFE VIEW for parents
 * Emoji-based summary of last 7 days
 * No numbers, no "good/bad" labels
 */
const EmotionalBalanceWeekly = () => {
  const [emotions, setEmotions] = useState([]);
  const [loading, setLoading] = useState(true);

  const emotionEmojis = {
    happy: '😊',
    sad: '😢',
    anxious: '😰',
    angry: '😠',
    calm: '😌',
    excited: '🤩',
    worried: '😟',
    frustrated: '😤',
    proud: '😊',
    lonely: '😔',
    confused: '🤔',
    tired: '😴',
  };

  useEffect(() => {
    const fetchEmotions = async () => {
      try {
        const response = await getRecentMoods(14);
        const entries = response.results || [];
        setEmotions(entries);
      } catch (err) {
        console.error('Error fetching emotions:', err);
        setEmotions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchEmotions();
  }, []);

  if (loading || emotions.length === 0) {
    return null;
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title="Emotional Balance (Weekly)"
        style={{
          backgroundColor: '#f3e8ff',
          borderColor: '#d8b4fe',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Emoji cloud */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              justifyContent: 'flex-start',
              alignItems: 'center',
              padding: '12px 0',
              minHeight: 48,
            }}
          >
            {emotions.slice(0, 14).map((entry, idx) => {
              const emoji = emotionEmojis[entry.emotion] || '💭';
              return (
                <div
                  key={idx}
                  style={{
                    fontSize: 24,
                    opacity: 0.8,
                  }}
                  title={`${entry.emotion}`}
                >
                  {emoji}
                </div>
              );
            })}
          </div>

          {/* Explanation text */}
          <div style={{ fontSize: 15, color: '#6b21a8', lineHeight: 1.6 }}>
            This week included a mix of calm, happy, and thoughtful moments.
            <br />
            Every feeling is a normal part of growing.
          </div>

          {/* Safety note */}
          <div style={{ fontSize: 12, color: '#9333ea', fontStyle: 'italic' }}>
            💜 There are no "good" or "bad" feelings — all are welcome.
          </div>
        </div>
      </Card>
    </div>
  );
};

export default EmotionalBalanceWeekly;
