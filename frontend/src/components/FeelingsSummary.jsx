import React, { useEffect, useState } from 'react';
import { Card } from './ui';
import { getRecentMoods } from '../services/emotionApi';

/**
 * FeelingsSummary Component
 * 
 * Visual-only emoji cloud of last 7 days emotions.
 * No numbers, no labels like "good/bad"
 * Helps children develop emotional literacy
 * Hidden if < 3 entries exist
 */
const FeelingsSummary = () => {
  const [emotions, setEmotions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Map emotion types to emojis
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
        // Fetch last 14 entries (covers ~2 weeks easily)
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

  if (loading) {
    return null;
  }

  // Hide if fewer than 3 entries
  if (emotions.length < 3) {
    return null;
  }

  // Create emoji cloud
  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title="Feelings You've Been Feeling Lately 🌈"
        style={{
          backgroundColor: '#f3e8ff',
          borderColor: '#d8b4fe',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 14, color: '#6b21a8' }}>
            These are feelings you've shared recently.
          </div>

          {/* Emoji cloud display */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              justifyContent: 'flex-start',
              alignItems: 'center',
              padding: '12px 0',
            }}
          >
            {emotions.map((entry, idx) => {
              const emoji = emotionEmojis[entry.emotion] || '💭';
              // Vary font size based on intensity for subtle visual interest
              const size = 20 + (entry.intensity || 5) * 2;
              return (
                <div
                  key={idx}
                  style={{
                    fontSize: size,
                    opacity: 0.7 + entry.intensity / 20,
                    transition: 'transform 200ms ease',
                    cursor: 'default',
                  }}
                  title={`${entry.emotion}`}
                >
                  {emoji}
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: 12, color: '#9333ea', fontStyle: 'italic' }}>
            💭 No right or wrong feelings — all are welcome here.
          </div>
        </div>
      </Card>
    </div>
  );
};

export default FeelingsSummary;
