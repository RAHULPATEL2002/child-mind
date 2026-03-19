import React, { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import './EmotionLog.css';

const EMOTIONS = ['happy', 'sad', 'angry', 'calm'];

const EmotionLog = () => {
  const [emotion, setEmotion] = useState('happy');
  const [intensity, setIntensity] = useState(5);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/api/emotion-entries/', { emotion, intensity, time_of_day: 'morning' });
      toast.success('Emotion logged successfully!');
      setEmotion('happy');
      setIntensity(5);
    } catch (err) {
      toast.error('Failed to save emotion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emotion-log container">
      <h1>Log an Emotion</h1>
      <form onSubmit={handleSubmit} className="emotion-form">
        <label>
          Emotion
          <select value={emotion} onChange={(e) => setEmotion(e.target.value)}>
            {EMOTIONS.map((em) => (
              <option key={em} value={em}>{em}</option>
            ))}
          </select>
        </label>

        <label>
          Intensity: {intensity}
          <input
            type="range"
            min="1"
            max="10"
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
          />
        </label>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Saving...' : 'Save'}
        </button>
      </form>
    </div>
  );
};

export default EmotionLog;
