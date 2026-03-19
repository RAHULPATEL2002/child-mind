import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TherapistDashboard from './TherapistDashboard';
import useChildAnalytics from '../analytics/useChildAnalytics';

jest.mock('../analytics/useChildAnalytics', () => ({
  __esModule: true,
  default: jest.fn(),
}));

beforeEach(() => {
  useChildAnalytics.mockImplementation(() => ({
    moodFrequency: { happy: 2, sad: 1, angry: 0 },
    weeklyMoodCounts: { days: [], counts: {} },
    streak: 2,
    riskFlags: { sadCount: 1, totalEntries: 3, level: 'low' },
    gamesSummary: { totalSessions: 3, byKey: {} },
    activitySummary: { days: [], counts: {}, totalCompleted: 1, completionRate: 14 },
    recentMoods: [{ mood: 'happy' }, { mood: 'sad' }, { mood: 'happy' }]
  }));
});

test('renders assigned children and shows per-child summary on view', async () => {
  render(<TherapistDashboard />);

  const alex = screen.getByText(/Alex/);
  expect(alex).toBeInTheDocument();

  const viewButton = screen.getAllByRole('button', { name: /View summary/i })[0];
  fireEvent.click(viewButton);

  // After clicking, expect to see games and Challenges counts in the summary
  expect(await screen.findByText(/Games:/i)).toBeInTheDocument();
  expect(await screen.findByText(/Challenges:/i)).toBeInTheDocument();
});
