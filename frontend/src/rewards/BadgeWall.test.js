import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BadgeWall from './BadgeWall';

// Mock analytics hook to return 4 games so game_explorer is earned
jest.mock('../analytics/useChildAnalytics', () => {
  return jest.fn(() => ({
    moodFrequency: {},
    streak: 0,
    weeklyMoodCounts: { days: [], counts: {} },
    gamesSummary: { byKey: { memory: 1, breathing: 1, attention: 1, emotion: 1 } },
  }));
});

// Mock backendService dynamic import calls
jest.mock('../services/backendService', () => ({
  createReward: jest.fn().mockResolvedValue({ id: 999 }),
  claimReward: jest.fn().mockResolvedValue({}),
}));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

test('allows claiming an earned badge and persists to localStorage', async () => {
  render(<BadgeWall />);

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
  render(<BadgeWall />);

  // dispatch event and ensure UI updates
  window.dispatchEvent(new CustomEvent('claimedBadgesUpdated', { detail: { newlyClaimed: ['first_mood'] } }));

  await waitFor(() => {
    // The First Mood Check badge should show 'Claimed ✅' text (button disabled)
    const claimedBtn = screen.getByRole('button', { name: /first mood check claimed/i });
    expect(claimedBtn).toBeInTheDocument();
    expect(claimedBtn).toBeDisabled();
  });
});