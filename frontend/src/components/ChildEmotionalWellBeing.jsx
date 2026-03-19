import React, { useState, useEffect } from 'react';
import { Card } from './ui';
import { getSummary } from '../services/emotionApi';

/**
 * ChildEmotionalWellBeing Component
 * 
 * PSYCHOLOGY-SAFE VIEW for parents
 * Shows weekly mood consistency only (no raw logs, no intensity numbers)
 * 
 * RULES:
 * - Do NOT show individual mood entries
 * - Do NOT show intensity numbers
 * - Do NOT show timestamps
 */
const ChildEmotionalWellBeing = ({ childId }) => {
  const [data, setData] = useState({
    streak_count: 0,
    today_logged: false,
    total_entries: 0,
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

  // Calculate days this week (assume 7-day week)
  // This would ideally come from server, but we'll use streak as proxy
  const daysThisWeek = Math.min(data.streak_count || 0, 7);

  return (
    <div style={{ marginBottom: 16 }}>
      <Card
        title="Your Child's Emotional Well-Being"
        style={{
          backgroundColor: '#f0fdf4',
          borderColor: '#86efac',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Main message */}
          <div style={{ fontSize: 15, color: '#15803d', lineHeight: 1.6 }}>
            Your child shared their feelings on {daysThisWeek} out of 7 days this week.
            <br />
            This helps build emotional awareness and healthy habits.
          </div>

          {/* Progress visual */}
          <div>
            <div style={{ display: 'flex', gap: 4 }}>
              {[...Array(7)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: i < daysThisWeek ? '#22c55e' : '#e6eef8',
                    transition: 'background-color 300ms ease',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Encouraging text */}
          <div style={{ fontSize: 13, color: '#65a30d', fontStyle: 'italic' }}>
            💚 Consistency builds confidence. Keep supporting their journey.
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ChildEmotionalWellBeing;
