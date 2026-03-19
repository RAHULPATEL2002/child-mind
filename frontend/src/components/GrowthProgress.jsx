import React, { useEffect, useState } from 'react';
import { Card, ProgressBar } from './ui';
import { getSummary } from '../services/emotionApi';

/**
 * GrowthProgress Component
 * 
 * Replaces harsh streak language with positive growth framing.
 * Evidence-based child psychology approach:
 * - "Getting started" (0-3 days)
 * - "Building habits" (4-20 days)
 * - "Growing strong" (21+ days)
 * 
 * Focus on effort, not perfection.
 */
const GrowthProgress = () => {
  const [data, setData] = useState({
    streak_count: 0,
    total_entries: 0,
    today_logged: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const summary = await getSummary();
        setData(summary);
      } catch (err) {
        console.error('Error fetching summary:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return null;
  }

  const streak = data.streak_count || 0;

  // Determine growth stage based on streak
  let stage = 'Getting started';
  let stageEmoji = '🌱';
  let description = '';
  let progressPercent = 0;

  if (streak === 0) {
    stage = 'Getting started';
    stageEmoji = '🌱';
    description = 'Every journey begins with a single step. You are building awareness.';
    progressPercent = 10;
  } else if (streak < 4) {
    stage = 'Getting started';
    stageEmoji = '🌱';
    description = `You're noticing your feelings! ${streak} day${streak > 1 ? 's' : ''} of awareness.`;
    progressPercent = Math.min(30, 10 + streak * 5);
  } else if (streak < 21) {
    stage = 'Building habits';
    stageEmoji = '🌿';
    description = `Great work! You're building the habit of checking in with yourself. ${streak} days strong.`;
    progressPercent = Math.min(70, 30 + (streak - 3) * 2);
  } else {
    stage = 'Growing strong';
    stageEmoji = '🌳';
    description = `Incredible! You've been consistent for ${streak} days. Your emotional awareness is really growing.`;
    progressPercent = Math.min(100, 70 + (streak - 20) * 1.5);
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title={`You're Learning Skills ${stageEmoji}`}
        style={{
          backgroundColor: '#f0fdf4',
          borderColor: '#86efac',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Stage label */}
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: '#166534',
              textAlign: 'center',
              padding: '8px 12px',
              backgroundColor: '#dcfce7',
              borderRadius: 8,
            }}
          >
            {stage}
          </div>

          {/* Description */}
          <div style={{ fontSize: 14, color: '#15803d', lineHeight: 1.5 }}>
            {description}
          </div>

          {/* Progress bar */}
          <div>
            <ProgressBar
              percentage={progressPercent}
              color="#22c55e"
              height={12}
              ariaLabel="Growth progress"
            />
          </div>

          {/* Encouragement */}
          <div style={{ fontSize: 13, color: '#65a30d', fontStyle: 'italic', textAlign: 'center' }}>
            💚 Every check-in is progress. You're doing great!
          </div>

          {/* Optional: Today's status */}
          {data.today_logged && (
            <div
              style={{
                fontSize: 12,
                color: '#fff',
                backgroundColor: '#22c55e',
                padding: '8px 12px',
                borderRadius: 6,
                textAlign: 'center',
                fontWeight: 500,
              }}
            >
              ✅ You checked in today. Amazing!
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default GrowthProgress;
