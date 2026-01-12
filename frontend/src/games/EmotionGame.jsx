import React, { useState, useEffect } from 'react';
import './EmotionGame.css';

const EMOTIONS = ['happy', 'sad', 'angry', 'calm'];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const EmotionGame = () => {
  const [target, setTarget] = useState(getRandom(EMOTIONS));
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);

  useEffect(() => {
    setTarget(getRandom(EMOTIONS));
  }, [round]);

  const handleClick = (choice) => {
    if (choice === target) {
      setScore((s) => s + 1);
    }
    setRound((r) => r + 1);
  };

  return (
    <div className="emotion-game container">
      <h1>Emotion Match</h1>
      <p className="lead">Click the emoji that matches the word:</p>

      <div className="target">Target: <strong>{target}</strong></div>

      <div className="options">
        {EMOTIONS.map((em) => (
          <button key={em} className="em-btn" onClick={() => handleClick(em)}>
            {em}
          </button>
        ))}
      </div>

      <div className="status">
        <div>Score: {score}</div>
        <div>Round: {round}</div>
      </div>
    </div>
  );
};

export default EmotionGame;
