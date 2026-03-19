import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ParentDashboard from './ParentDashboard';
import useChildAnalytics from '../analytics/useChildAnalytics';

jest.mock('../components/ChildEmotionalWellBeing', () => () => <div>Mock Child Emotional Well Being</div>);
jest.mock('../components/EmotionalBalanceWeekly', () => () => <div>Mock Emotional Balance Weekly</div>);
jest.mock('../components/ParentSupportTip', () => () => <div>Mock Parent Support Tip</div>);
jest.mock('../components/ParentWeeklyInsight', () => () => <div>Mock Parent Weekly Insight</div>);
jest.mock('../components/ClinicalEthicsDisclaimer', () => () => <div>Mock Clinical Ethics Disclaimer</div>);

jest.mock('../components/MoodComplianceView', () => {
  const MockMoodComplianceView = () => <div>Mock Mood Compliance</div>;
  return {
    __esModule: true,
    default: MockMoodComplianceView,
  };
});

jest.mock('../analytics/useChildAnalytics', () => ({
  __esModule: true,
  default: jest.fn(),
}));

beforeEach(() => {
  useChildAnalytics.mockImplementation(() => ({
    moodFrequency: { sad: 4, angry: 1, happy: 2 },
    weeklyMoodCounts: { days: [], counts: {} },
    streak: 0,
    riskFlags: { sadCount: 5, totalEntries: 7, level: 'high' },
    gamesSummary: { totalSessions: 2, byKey: {} },
    activitySummary: { days: [], counts: {}, totalCompleted: 1, completionRate: 14 },
    recentMoods: [{ mood: 'sad' }, { mood: 'sad' }, { mood: 'angry' }, { mood: 'sad' }, { mood: 'happy' }],
  }));
});

test('shows frequent low moods alert when recent sad/angry > 3', () => {
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ParentDashboard />
    </MemoryRouter>
  );

  expect(screen.getByText(/More challenging moments recently/i)).toBeInTheDocument();
  expect(screen.getByText(/reported more challenging moments/i)).toBeInTheDocument();
});

test('shows No data yet when no analytics present', () => {
  useChildAnalytics.mockImplementation(() => ({
    moodFrequency: {},
    weeklyMoodCounts: { days: [], counts: {} },
    streak: 0,
    riskFlags: { sadCount: 0, totalEntries: 0, level: 'low' },
    gamesSummary: { totalSessions: 0, byKey: {} },
    activitySummary: { days: [], counts: {}, totalCompleted: 0, completionRate: 0 },
    recentMoods: [],
  }));

  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ParentDashboard />
    </MemoryRouter>
  );
  expect(screen.getByText(/No data yet/i)).toBeInTheDocument();
});
