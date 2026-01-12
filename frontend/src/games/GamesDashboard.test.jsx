import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import GamesDashboard from './GamesDashboard';
import EmotionMatchGame from './emotional/EmotionMatchGame';

test('navigates to emotion match game when clicking Play', async () => {
  render(
    <MemoryRouter initialEntries={["/child/games"]}>
      <Routes>
        <Route path="/child/games" element={<GamesDashboard />} />
        <Route path="/games/emotion" element={<EmotionMatchGame />} />
      </Routes>
    </MemoryRouter>
  );

  // find the first Play button for Emotion Match
  const playButton = screen.getByRole('button', { name: /Play/i, hidden: false });
  expect(playButton).toBeInTheDocument();

  fireEvent.click(playButton);

  // The EmotionMatchGame should render its heading
  const heading = await screen.findByText(/Match the feeling/i);
  expect(heading).toBeInTheDocument();
});