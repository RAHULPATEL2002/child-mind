import React from 'react';
import { render, act, waitFor } from '@testing-library/react';
import ProgressTracker from './ProgressTracker';

beforeEach(() => {
  localStorage.clear();
});

test('auto-claims game_explorer badge when 4 different games present', async () => {
  // add four game keys to localStorage
  localStorage.setItem('game_memory_1', JSON.stringify({ key: 'memory_match' }));
  localStorage.setItem('game_breathing_1', JSON.stringify({ key: 'breathing_game' }));
  localStorage.setItem('game_attention_1', JSON.stringify({ key: 'attention_booster' }));
  localStorage.setItem('game_emotion_1', JSON.stringify({ key: 'emotion_match' }));

  await act(async () => {
    render(<ProgressTracker />);
  });

  await waitFor(() => {
    const raw = localStorage.getItem('claimed_badges_v1');
    expect(raw).not.toBeNull();
    const claimed = JSON.parse(raw);
    expect(claimed).toContain('game_explorer');
  });
});

test('dispatches claimedBadgesUpdated event with newlyClaimed details', async () => {
  const cb = jest.fn();
  window.addEventListener('claimedBadgesUpdated', (e) => cb(e.detail));

  // add four game keys to localStorage
  localStorage.setItem('game_memory_1', JSON.stringify({ key: 'memory_match' }));
  localStorage.setItem('game_breathing_1', JSON.stringify({ key: 'breathing_game' }));
  localStorage.setItem('game_attention_1', JSON.stringify({ key: 'attention_booster' }));
  localStorage.setItem('game_emotion_1', JSON.stringify({ key: 'emotion_match' }));

  await act(async () => {
    render(<ProgressTracker />);
  });

  await waitFor(() => {
    expect(cb).toHaveBeenCalled();
    const arg = cb.mock.calls[0][0];
    expect(arg).toHaveProperty('newlyClaimed');
    expect(arg.newlyClaimed).toContain('game_explorer');
  });
});