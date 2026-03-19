import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import GamesDashboard from './GamesDashboard';
import EmotionMatchGame from './emotional/EmotionMatchGame';

test('navigates to emotion match game when clicking Play', async () => {
  render(
    <MemoryRouter initialEntries={["/child/games"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/child/games" element={<GamesDashboard />} />
        <Route path="/games/emotion" element={<EmotionMatchGame />} />
      </Routes>
    </MemoryRouter>
  );

  const playButton = screen.getByRole('button', { name: /Play Emotion Match game/i });
  expect(playButton).toBeInTheDocument();

  fireEvent.click(playButton);

  const heading = await screen.findByRole('heading', { name: /Match the feeling/i });
  expect(heading).toBeInTheDocument();
});
