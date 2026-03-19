import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import BadgeWall from './BadgeWall';

jest.mock('../analytics/useChildAnalytics', () => ({
  __esModule: true,
  default: () => ({
    moodFrequency: {},
    streak: 0,
    weeklyMoodCounts: { days: [], counts: {} },
    gamesSummary: {
      byKey: {
        memory_match: 1,
        breathing_game: 1,
        attention_booster: 1,
        emotion_match: 1,
      },
    },
  }),
}));

// Mock backendService dynamic import calls
jest.mock('../services/backendService', () => ({
  createReward: jest.fn().mockResolvedValue({ id: 999 }),
  claimReward: jest.fn().mockResolvedValue({}),
}));

const analyticsFixture = {
  moodFrequency: {},
  streak: 0,
  weeklyMoodCounts: { days: [], counts: {} },
  gamesSummary: {
    byKey: {
      memory_match: 1,
      breathing_game: 1,
      attention_booster: 1,
      emotion_match: 1,
    },
  },
};

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

test('allows claiming an earned badge and persists to localStorage', async () => {
  render(<BadgeWall analyticsOverride={analyticsFixture} />);

  // Find the Claim button for the game_explorer badge
  const claimButton = await screen.findByRole('button', { name: /Claim Game Explorer/i });
  expect(claimButton).toBeInTheDocument();

  fireEvent.click(claimButton);

  await waitFor(() => {
    const raw = localStorage.getItem('claimed_badges_v1');
    expect(raw).not.toBeNull();
    const claimed = JSON.parse(raw);
    expect(claimed).toContain('game_explorer');

    // The claim button should update to 'Claimed ✅' and be disabled
    const claimedBtn = screen.getByRole('button', { name: /game explorer claimed/i });
    expect(claimedBtn).toBeInTheDocument();
    expect(claimedBtn).toBeDisabled();
  });

  // ensure backend functions were called
  const backend = require('../services/backendService');
  expect(backend.createReward).toHaveBeenCalled();
  expect(backend.claimReward).toHaveBeenCalled();
});

test('updates UI when claimed badges change via event', async () => {
  // pre-populate claimed badges and render
  localStorage.setItem('claimed_badges_v1', JSON.stringify(['first_mood']));
  render(<BadgeWall analyticsOverride={analyticsFixture} />);

  // dispatch event and ensure UI updates
  act(() => {
    window.dispatchEvent(new CustomEvent('claimedBadgesUpdated', { detail: { newlyClaimed: ['first_mood'] } }));
  });

  await waitFor(() => {
    // The First Mood Check badge should show 'Claimed ✅' text (button disabled)
    const claimedBtn = screen.getByRole('button', { name: /first mood check claimed/i });
    expect(claimedBtn).toBeInTheDocument();
    expect(claimedBtn).toBeDisabled();
  });
});
