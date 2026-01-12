import React from 'react';
import { render, screen } from '@testing-library/react';
import ParentDashboard from './ParentDashboard';

jest.mock('../analytics/useChildAnalytics', () => {
  return jest.fn(() => ({
    moodFrequency: { sad: 4, angry: 1, happy: 2 },
    weeklyMoodCounts: { days: [], counts: {} },
    streak: 0,
    riskFlags: { sadCount: 5, totalEntries: 7, level: 'high' },
    gamesSummary: { totalSessions: 2, byKey: {} },
    activitySummary: { days: [], counts: {}, totalCompleted: 1, completionRate: 14 },
    recentMoods: [ { mood: 'sad' }, { mood: 'sad' }, { mood: 'angry' }, { mood: 'sad' }, { mood: 'happy' } ]
  }));
});

test('shows frequent low moods alert when recent sad/angry > 3', () => {
  render(<ParentDashboard />);

  expect(screen.getByText(/Frequent low moods/i)).toBeInTheDocument();
  expect(screen.getByText(/Sad or angry moods reported/)).toBeInTheDocument();
});

test('shows No data yet when no analytics present', () => {
  const mock = require('../analytics/useChildAnalytics');
  mock.mockImplementation(() => ({
    moodFrequency: {},
    weeklyMoodCounts: { days: [], counts: {} },
    streak: 0,
    riskFlags: { sadCount: 0, totalEntries: 0, level: 'low' },
    gamesSummary: { totalSessions: 0, byKey: {} },
    activitySummary: { days: [], counts: {}, totalCompleted: 0, completionRate: 0 },
    recentMoods: []
  }));

  render(<ParentDashboard />);
  expect(screen.getByText(/No data yet/i)).toBeInTheDocument();
});