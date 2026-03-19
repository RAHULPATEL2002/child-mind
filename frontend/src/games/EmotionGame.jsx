import React, { useState, useEffect } from 'react';
import '../styles/emotionGame.css';

const EMOTIONS = ['happy', 'sad', 'angry', 'calm'];

const EMOTION_EMOJIS = {
  happy: '😊',
  sad: '😢',
  angry: '😠',
  calm: '😌',
};

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const EmotionGame = () => {
  const [target, setTarget] = useState(getRandom(EMOTIONS));
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [selectedEmotion, setSelectedEmotion] = useState(null);

  useEffect(() => {
    setTarget(getRandom(EMOTIONS));
    setSelectedEmotion(null);
  }, [round]);

  const handleClick = (choice) => {
    setSelectedEmotion(choice);
    
    if (choice === target) {
      setScore((s) => s + 1);
    }
    
    // Move to next round after brief delay
    setTimeout(() => {
      setRound((r) => r + 1);
    }, 600);
  };

  return (
    <div className="emotion-game container">
      <h1>Emotion Match</h1>
      <p className="lead">Tap the face that matches the feeling</p>

      <div className="emotion-game__target">
        <p className="emotion-game__target-label">Find this emotion:</p>
        <div className="emotion-game__target-value">{target}</div>
      </div>

      <div className="emotion-game__options">
        {EMOTIONS.map((em) => (
          <button
            key={em}
            className={`emotion-btn ${selectedEmotion === em ? 'selected' : ''}`}
            onClick={() => handleClick(em)}
            aria-label={`${em} emotion`}
            disabled={selectedEmotion !== null}
          >
            <span className="emotion-btn__emoji">{EMOTION_EMOJIS[em]}</span>
            <span className="emotion-btn__label">{em}</span>
          </button>
        ))}
      </div>

      <div className="emotion-game__status">
        <div className="status-item">
          <div className="status-item__label">Score</div>
          <div className="status-item__value">{score}</div>
        </div>
        <div className="status-item">
          <div className="status-item__label">Round</div>
          <div className="status-item__value">{round}</div>
        </div>
      </div>
    </div>
  );
};

export default EmotionGame;
