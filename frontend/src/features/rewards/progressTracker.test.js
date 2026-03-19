import React from 'react';
import { render, screen, act } from '@testing-library/react';
import ProgressTracker from './ProgressTracker';

beforeEach(() => {
  localStorage.clear();
});

function isoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

test('tracks completed challenges and does not auto-claim badges', async () => {
  localStorage.setItem(
    `daily_challenge_completed_${isoDate(-1)}`,
    JSON.stringify({ id: 'challenge-1', timestamp: `${isoDate(-1)}T10:00:00.000Z` })
  );
  localStorage.setItem(
    `daily_challenge_completed_${isoDate(0)}`,
    JSON.stringify({ id: 'challenge-2', timestamp: `${isoDate(0)}T10:00:00.000Z` })
  );

  await act(async () => {
    render(<ProgressTracker />);
  });

  expect(screen.getByText(/2\/7 challenges/i)).toBeInTheDocument();
  expect(screen.getByText(/2-day streak/i)).toBeInTheDocument();
  expect(localStorage.getItem('claimed_badges_v1')).toBeNull();
});

test('updates progress when challenge completion storage events arrive', async () => {
  await act(async () => {
    render(<ProgressTracker />);
  });
  expect(screen.getByText(/0\/7 challenges/i)).toBeInTheDocument();

  const key = `daily_challenge_completed_${isoDate(0)}`;
  localStorage.setItem(key, JSON.stringify({ id: 'challenge-3', timestamp: `${isoDate(0)}T12:00:00.000Z` }));

  await act(async () => {
    window.dispatchEvent(new StorageEvent('storage', { key }));
  });

  expect(screen.getByText(/1\/7 challenges/i)).toBeInTheDocument();
});
