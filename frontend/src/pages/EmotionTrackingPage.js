import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import './EmotionTrackingPage.css';

const EMOTIONS = [
  { value: 'happy', label: 'Happy', emoji: '😊', color: 'var(--emotion-happy)' },
  { value: 'sad', label: 'Sad', emoji: '😢', color: 'var(--emotion-sad)' },
  { value: 'anxious', label: 'Anxious', emoji: '😰', color: 'var(--emotion-anxious)' },
  { value: 'angry', label: 'Angry', emoji: '😠', color: 'var(--emotion-angry)' },
  { value: 'calm', label: 'Calm', emoji: '😌', color: 'var(--emotion-calm)' },
  { value: 'excited', label: 'Excited', emoji: '🤩', color: 'var(--emotion-excited)' },
  { value: 'worried', label: 'Worried', emoji: '😟', color: 'var(--emotion-worried)' },
  { value: 'frustrated', label: 'Frustrated', emoji: '😤', color: 'var(--emotion-frustrated)' },
  { value: 'proud', label: 'Proud', emoji: '😊', color: 'var(--emotion-proud)' },
  { value: 'lonely', label: 'Lonely', emoji: '😔', color: 'var(--emotion-lonely)' },
  { value: 'confused', label: 'Confused', emoji: '😕', color: 'var(--emotion-confused)' },
  { value: 'tired', label: 'Tired', emoji: '😴', color: 'var(--emotion-tired)' },
];

const TIMES_OF_DAY = [
  { value: 'morning', label: 'Morning', emoji: '🌅' },
  { value: 'afternoon', label: 'Afternoon', emoji: '☀️' },
  { value: 'night', label: 'Night', emoji: '🌙' },
];

const EmotionTrackingPage = () => {
  const { user } = useAuth();
  const [selectedEmotion, setSelectedEmotion] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [timeOfDay, setTimeOfDay] = useState('');
  const [notes, setNotes] = useState('');
  const [context, setContext] = useState('');
  const [childId, setChildId] = useState(null);
  const queryClient = useQueryClient();

  // Get child profile for current user
  const { data: children } = useQuery(
    'children',
    () => api.get('/api/children/').then(res => res.data),
    { enabled: !!user }
  );

  useEffect(() => {
    if (children?.length > 0) {
      setChildId(children[0].id);
    }
  }, [children]);

  const { data: entries, isLoading } = useQuery(
    ['emotion-entries', childId],
    () => api.get(`/api/emotion-entries/?child=${childId}`).then(res => res.data),
    { enabled: !!childId }
  );

  const createEntryMutation = useMutation(
    (data) => api.post('/api/emotion-entries/', data),
    {
      onSuccess: () => {
        toast.success('Emotion entry saved!');
        queryClient.invalidateQueries(['emotion-entries', childId]);
        setSelectedEmotion('');
        setIntensity(5);
        setTimeOfDay('');
        setNotes('');
        setContext('');
      },
      onError: () => {
        toast.error('Failed to save emotion entry');
      },
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedEmotion || !timeOfDay || !childId) {
      toast.error('Please fill in all required fields');
      return;
    }

    createEntryMutation.mutate({
      child: childId,
      emotion: selectedEmotion,
      intensity: intensity,
      time_of_day: timeOfDay,
      notes: notes,
      context: context,
    });
  };

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="emotion-tracking-page">
      <div className="container">
        <h1 className="page-title">How Are You Feeling?</h1>
        
        <form onSubmit={handleSubmit} className="emotion-form">
          <div className="form-section">
            <h2>Select Your Emotion</h2>
            <div className="emotion-grid">
              {EMOTIONS.map((emotion) => (
                <button
                  key={emotion.value}
                  type="button"
                  className={`emotion-btn ${selectedEmotion === emotion.value ? 'selected' : ''}`}
                  onClick={() => setSelectedEmotion(emotion.value)}
                  style={{
                    borderColor: selectedEmotion === emotion.value ? emotion.color : 'transparent',
                    backgroundColor: selectedEmotion === emotion.value ? `${emotion.color}20` : 'transparent',
                  }}
                  aria-pressed={selectedEmotion === emotion.value}
                >
                  <span className="emotion-emoji">{emotion.emoji}</span>
                  <span className="emotion-label">{emotion.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <h2>When is this?</h2>
            <div className="time-grid">
              {TIMES_OF_DAY.map((time) => (
                <button
                  key={time.value}
                  type="button"
                  className={`time-btn ${timeOfDay === time.value ? 'selected' : ''}`}
                  onClick={() => setTimeOfDay(time.value)}
                  aria-pressed={timeOfDay === time.value}
                >
                  <span className="time-emoji">{time.emoji}</span>
                  <span>{time.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-section">
            <label htmlFor="intensity">
              How strong is this feeling? ({intensity}/10)
            </label>
            <input
              type="range"
              id="intensity"
              min="1"
              max="10"
              value={intensity}
              onChange={(e) => setIntensity(parseInt(e.target.value))}
              className="intensity-slider"
            />
            <div className="intensity-labels">
              <span>Very Mild</span>
              <span>Very Strong</span>
            </div>
          </div>

          <div className="form-section">
            <label htmlFor="context">Where are you? (Optional)</label>
            <input
              type="text"
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g., at school, at home, playing outside"
            />
          </div>

          <div className="form-section">
            <label htmlFor="notes">Tell us more (Optional)</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="4"
              placeholder="What made you feel this way?"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={createEntryMutation.isLoading || !selectedEmotion || !timeOfDay}
          >
            {createEntryMutation.isLoading ? 'Saving...' : 'Save My Feeling'}
          </button>
        </form>

        {entries && entries.length > 0 && (
          <div className="recent-entries">
            <h2>Recent Entries</h2>
            <div className="entries-list">
              {entries.slice(0, 5).map((entry) => {
                const emotion = EMOTIONS.find(e => e.value === entry.emotion);
                return (
                  <div key={entry.id} className="entry-card">
                    <div className="entry-emoji">{emotion?.emoji}</div>
                    <div className="entry-details">
                      <div className="entry-emotion">{emotion?.label}</div>
                      <div className="entry-meta">
                        {entry.time_of_day} • Intensity: {entry.intensity}/10
                      </div>
                      {entry.notes && <div className="entry-notes">{entry.notes}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmotionTrackingPage;






