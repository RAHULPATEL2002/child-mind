import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';
import '../styles/mood.css';

const EMOTIONS = [
  { value: 'happy', label: 'Happy', emoji: '😊', color: 'var(--emotion-happy)' },
  { value: 'sad', label: 'Sad', emoji: '😢', color: 'var(--emotion-sad)' },
  { value: 'anxious', label: 'Anxious', emoji: '😰', color: 'var(--emotion-anxious)' },
  { value: 'angry', label: 'Angry', emoji: '😠', color: 'var(--emotion-angry)' },
  { value: 'calm', label: 'Calm', emoji: '😌', color: 'var(--emotion-calm)' },
  { value: 'excited', label: 'Excited', emoji: '🤩', color: 'var(--emotion-excited)' },
  { value: 'worried', label: 'Worried', emoji: '😟', color: 'var(--emotion-worried)' },
  { value: 'frustrated', label: 'Frustrated', emoji: '😤', color: 'var(--emotion-frustrated)' },
  { value: 'proud', label: 'Proud', emoji: '🤗', color: 'var(--emotion-proud)' },
  { value: 'lonely', label: 'Lonely', emoji: '😔', color: 'var(--emotion-lonely)' },
  { value: 'confused', label: 'Confused', emoji: '😕', color: 'var(--emotion-confused)' },
  { value: 'tired', label: 'Tired', emoji: '😴', color: 'var(--emotion-tired)' },
];

const TIMES_OF_DAY = [
  { value: 'morning', label: 'Morning', emoji: '🌅' },
  { value: 'afternoon', label: 'Afternoon', emoji: '☀️' },
  { value: 'night', label: 'Night', emoji: '🌙' },
];

// Energy Level - Quick track
const ENERGY_LEVELS = [
  { value: 'very_low', emoji: '🔋', label: 'Very Low' },
  { value: 'low', emoji: '😴', label: 'Low' },
  { value: 'okay', emoji: '🙂', label: 'Okay' },
  { value: 'high', emoji: '⚡', label: 'High' },
  { value: 'very_high', emoji: '🚀', label: 'Very High' },
];

// Social Feeling - Quick track
const SOCIAL_FEELINGS = [
  { value: 'liked_others', emoji: '👫', label: 'Liked being with others' },
  { value: 'okay', emoji: '🙂', label: 'It was okay' },
  { value: 'didnt_matter', emoji: '😐', label: "Didn't matter" },
  { value: 'wanted_alone', emoji: '🙁', label: 'Wanted to be alone' },
];

// Day Type - Quick track
const DAY_TYPES = [
  { value: 'school_day', emoji: '🏫', label: 'School day' },
  { value: 'home_day', emoji: '🏠', label: 'Home day' },
  { value: 'play_day', emoji: '🎮', label: 'Play day' },
  { value: 'special_day', emoji: '🎉', label: 'Special day' },
];

// Body State - Quick track
const BODY_STATES = [
  { value: 'good', emoji: '💪', label: 'Good' },
  { value: 'okay', emoji: '😐', label: 'Okay' },
  { value: 'tired', emoji: '🤕', label: 'Tired' },
  { value: 'not_well', emoji: '🤢', label: 'Not well' },
];

// Day Highlight - Quick track
const DAY_HIGHLIGHTS = [
  { value: 'something_good', emoji: '⭐', label: 'Yes, something good' },
  { value: 'something_hard', emoji: '⚠️', label: 'Yes, something hard' },
  { value: 'normal_day', emoji: '❌', label: 'No, normal day' },
];

// Helper to get intensity emoji feedback
const getIntensityEmoji = (intensity) => {
  if (intensity <= 2) return '😌';
  if (intensity <= 4) return '😐';
  if (intensity <= 6) return '😊';
  if (intensity <= 8) return '😰';
  return '😭';
};

// Helper to format countdown as mm:ss
const formatCountdown = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
};

const EmotionTrackingPage = () => {
  const { user } = useAuth();
  const [selectedEmotion, setSelectedEmotion] = useState('');
  const [intensity, setIntensity] = useState(5);
  const [timeOfDay, setTimeOfDay] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [childId, setChildId] = useState(null);
  const [showContext, setShowContext] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Quick track fields
  const [energyLevel, setEnergyLevel] = useState('');
  const [socialFeeling, setSocialFeeling] = useState('');
  const [dayType, setDayType] = useState('');
  const [bodyState, setBodyState] = useState('');
  const [dayHighlight, setDayHighlight] = useState('');
  
  // Cooldown and daily limit state
  const [canSubmit, setCanSubmit] = useState(true);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [dailyLimitReached, setDailyLimitReached] = useState(false);
  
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

  // Fetch mood status (cooldown, daily remaining)
  const { data: moodStatus, refetch: refetchStatus } = useQuery(
    ['mood-status'],
    () => api.get('/api/emotion-entries/status/').then(res => res.data),
    {
      enabled: !!childId,
      refetchInterval: 5000, // Poll every 5 seconds
      staleTime: 2000, // Data fresh for 2 seconds
    }
  );

  // Update state when mood status changes
  useEffect(() => {
    if (moodStatus) {
      setCanSubmit(moodStatus.can_submit);
      setRemainingSeconds(moodStatus.remaining_seconds || 0);
      setDailyLimitReached(moodStatus.daily_remaining <= 0);
    }
  }, [moodStatus]);

  // Countdown timer effect
  useEffect(() => {
    if (!canSubmit && remainingSeconds > 0) {
      const timer = setInterval(() => {
        setRemainingSeconds(prev => {
          const updated = prev - 1;
          if (updated <= 0) {
            // Cooldown expired, can submit again
            setCanSubmit(true);
            return 0;
          }
          return updated;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [canSubmit, remainingSeconds]);

  const createEntryMutation = useMutation(
    (data) => api.post('/api/emotion-entries/', data),
    {
      onSuccess: () => {
        // Record mood save timestamp for dashboard 1-hour cooldown
        try {
          localStorage.setItem('lastMoodSavedAt', Date.now().toString());
        } catch (err) {
          // silent fail
        }
        
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
        queryClient.invalidateQueries(['emotion-entries', childId]);
        queryClient.invalidateQueries(['mood-status']);
        // Reset form
        setSelectedEmotion('');
        setIntensity(5);
        setTimeOfDay('');
        setLocation('');
        setNotes('');
        setShowContext(false);
        // Reset quick track fields
        setEnergyLevel('');
        setSocialFeeling('');
        setDayType('');
        setBodyState('');
        setDayHighlight('');
        
        // Refresh status immediately
        refetchStatus();
      },
      onError: (error) => {
        // Handle 429 - Daily limit reached
        if (error.response?.status === 429) {
          setDailyLimitReached(true);
          toast.error("You've shared enough moods for today 💙\nCome back tomorrow.");
          return;
        }
        
        // Other errors
        toast.error('Failed to save mood. Please try again.');
      },
    }
  );

  const handleSave = async () => {
    if (!selectedEmotion || !timeOfDay || !childId) {
      toast.error('Please complete all required steps');
      return;
    }

    createEntryMutation.mutate({
      child: childId,
      emotion: selectedEmotion,
      intensity: intensity,
      time_of_day: timeOfDay,
      context: location,
      notes: notes,
      // Quick track optional fields
      energy_level: energyLevel || null,
      social_feeling: socialFeeling || null,
      day_type: dayType || null,
      body_state: bodyState || null,
      day_highlight: dayHighlight || null,
    });
  };

  if (isLoading) {
    return (
      <div className="mood-page-loading">
        <div className="spinner"></div>
      </div>
    );
  }

  const selectedEmotionObj = EMOTIONS.find(e => e.value === selectedEmotion);

  return (
    <div className="mood-checkin-page">
      <div className="mood-container">
        
        {/* Success Message */}
        {showSuccess && (
          <div className="success-banner">
            <div className="success-content">
              <span className="success-icon">✨</span>
              <span className="success-text">Thanks for sharing 💙</span>
            </div>
          </div>
        )}

        {/* Step 1: Emotion Selection */}
        <div className="mood-step step-emotion">
          <div className="step-header">
            <h1 className="step-title">How are you feeling right now?</h1>
            <p className="step-subtitle">Your mood helps us understand you better 💙</p>
          </div>

          <div className="emotion-grid-wrapper">
            <div className="emotion-grid">
              {EMOTIONS.map((emotion) => (
                <button
                  key={emotion.value}
                  type="button"
                  className={`emotion-card ${selectedEmotion === emotion.value ? 'selected' : ''}`}
                  onClick={() => setSelectedEmotion(emotion.value)}
                  style={{
                    borderColor: selectedEmotion === emotion.value ? emotion.color : 'transparent',
                  }}
                  aria-pressed={selectedEmotion === emotion.value}
                >
                  <span className="emotion-emoji">{emotion.emoji}</span>
                  <span className="emotion-label">{emotion.label}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedEmotion && (
            <div className="step-selected-info">
              Selected: <strong>{selectedEmotionObj?.label}</strong> {selectedEmotionObj?.emoji}
            </div>
          )}
        </div>

        {/* Step 2: Intensity Slider - Only show after emotion selected */}
        {selectedEmotion && (
          <div className="mood-step step-intensity">
            <div className="step-header">
              <h2 className="step-title">How strong is this feeling?</h2>
              <p className="step-subtitle">This helps us understand your feelings better</p>
            </div>

            <div className="intensity-section">
              <div className="intensity-display">
                <span className="intensity-emoji">{getIntensityEmoji(intensity)}</span>
                <span className="intensity-value">{intensity}/10</span>
              </div>

              <input
                type="range"
                min="1"
                max="10"
                value={intensity}
                onChange={(e) => setIntensity(parseInt(e.target.value))}
                className="intensity-slider"
                aria-label="Feeling intensity"
              />

              <div className="intensity-labels">
                <span className="intensity-label-left">Very Mild</span>
                <span className="intensity-label-right">Very Strong</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Time of Day - Only show after intensity selected */}
        {selectedEmotion && (
          <div className="mood-step step-time">
            <div className="step-header">
              <h2 className="step-title">When is this?</h2>
            </div>

            <div className="time-grid">
              {TIMES_OF_DAY.map((time) => (
                <button
                  key={time.value}
                  type="button"
                  className={`time-card ${timeOfDay === time.value ? 'selected' : ''}`}
                  onClick={() => setTimeOfDay(time.value)}
                  aria-pressed={timeOfDay === time.value}
                >
                  <span className="time-emoji">{time.emoji}</span>
                  <span className="time-label">{time.label}</span>
                </button>
              ))}
            </div>

            {timeOfDay && (
              <div className="step-selected-info">
                Selected: <strong>{TIMES_OF_DAY.find(t => t.value === timeOfDay)?.label}</strong>
              </div>
            )}
          </div>
        )}

        {/* QUICK TRACK SECTIONS - Optional, fast emoji selections for better data quality */}

        {/* Energy Level - Quick track */}
        {selectedEmotion && (
          <div className="mood-step step-quick-track step-energy">
            <div className="step-header">
              <h2 className="step-title">How is your energy right now?</h2>
              <p className="step-subtitle">Optional • Helps us understand patterns</p>
            </div>
            <div className="quick-track-grid">
              {ENERGY_LEVELS.map((level) => (
                <button
                  key={level.value}
                  type="button"
                  className={`quick-track-card ${energyLevel === level.value ? 'selected' : ''}`}
                  onClick={() => setEnergyLevel(level.value)}
                  aria-pressed={energyLevel === level.value}
                >
                  <span className="quick-track-emoji">{level.emoji}</span>
                  <span className="quick-track-label">{level.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Social Feeling - Quick track */}
        {selectedEmotion && (
          <div className="mood-step step-quick-track step-social">
            <div className="step-header">
              <h2 className="step-title">How do you feel around people today?</h2>
              <p className="step-subtitle">Optional • Helps with social patterns</p>
            </div>
            <div className="quick-track-grid">
              {SOCIAL_FEELINGS.map((feeling) => (
                <button
                  key={feeling.value}
                  type="button"
                  className={`quick-track-card ${socialFeeling === feeling.value ? 'selected' : ''}`}
                  onClick={() => setSocialFeeling(feeling.value)}
                  aria-pressed={socialFeeling === feeling.value}
                >
                  <span className="quick-track-emoji">{feeling.emoji}</span>
                  <span className="quick-track-label">{feeling.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Day Type - Quick track */}
        {selectedEmotion && (
          <div className="mood-step step-quick-track step-day-type">
            <div className="step-header">
              <h2 className="step-title">What kind of day was this?</h2>
              <p className="step-subtitle">Optional • Adds context to your mood</p>
            </div>
            <div className="quick-track-grid">
              {DAY_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  className={`quick-track-card ${dayType === type.value ? 'selected' : ''}`}
                  onClick={() => setDayType(type.value)}
                  aria-pressed={dayType === type.value}
                >
                  <span className="quick-track-emoji">{type.emoji}</span>
                  <span className="quick-track-label">{type.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Body State - Quick track */}
        {selectedEmotion && (
          <div className="mood-step step-quick-track step-body">
            <div className="step-header">
              <h2 className="step-title">How does your body feel?</h2>
              <p className="step-subtitle">Optional • Physical + emotional connection</p>
            </div>
            <div className="quick-track-grid">
              {BODY_STATES.map((state) => (
                <button
                  key={state.value}
                  type="button"
                  className={`quick-track-card ${bodyState === state.value ? 'selected' : ''}`}
                  onClick={() => setBodyState(state.value)}
                  aria-pressed={bodyState === state.value}
                >
                  <span className="quick-track-emoji">{state.emoji}</span>
                  <span className="quick-track-label">{state.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Day Highlight - Quick track */}
        {selectedEmotion && (
          <div className="mood-step step-quick-track step-highlight">
            <div className="step-header">
              <h2 className="step-title">Was something special today?</h2>
              <p className="step-subtitle">Optional • Flags important moments</p>
            </div>
            <div className="quick-track-grid">
              {DAY_HIGHLIGHTS.map((highlight) => (
                <button
                  key={highlight.value}
                  type="button"
                  className={`quick-track-card ${dayHighlight === highlight.value ? 'selected' : ''}`}
                  onClick={() => setDayHighlight(highlight.value)}
                  aria-pressed={dayHighlight === highlight.value}
                >
                  <span className="quick-track-emoji">{highlight.emoji}</span>
                  <span className="quick-track-label">{highlight.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: Context (Optional Collapsible) - Only show after time selected */}
        {selectedEmotion && timeOfDay && (
          <div className="mood-step step-context">
            <button
              type="button"
              className={`context-toggle ${showContext ? 'expanded' : ''}`}
              onClick={() => setShowContext(!showContext)}
            >
              <span className="toggle-icon">{showContext ? '−' : '+'}</span>
              <span className="toggle-text">Tell us more (optional)</span>
            </button>

            {showContext && (
              <div className="context-fields">
                <div className="context-field">
                  <label htmlFor="location">Where are you?</label>
                  <input
                    type="text"
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="At school, at home, playing outside..."
                    className="context-input"
                  />
                </div>

                <div className="context-field">
                  <label htmlFor="notes">What made you feel this way?</label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Tell us what happened..."
                    rows="3"
                    className="context-textarea"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Save Button - Sticky, only enabled when ready */}
        {selectedEmotion && timeOfDay && (
          <div className="mood-save-section">
            {/* Daily limit reached message */}
            {dailyLimitReached && (
              <div className="mood-limit-message">
                <span className="limit-icon">💙</span>
                <span className="limit-text">You've shared enough moods for today</span>
                <span className="limit-subtext">Come back tomorrow</span>
              </div>
            )}

            {/* Cooldown countdown message */}
            {!dailyLimitReached && !canSubmit && remainingSeconds > 0 && (
              <div className="mood-cooldown-message">
                <span className="cooldown-icon">⏱️</span>
                <span className="cooldown-text">Next check-in available in: {formatCountdown(remainingSeconds)}</span>
              </div>
            )}

            <button
              type="button"
              className="btn-save-mood"
              onClick={handleSave}
              disabled={createEntryMutation.isLoading || !canSubmit || dailyLimitReached}
              aria-disabled={!canSubmit || dailyLimitReached}
              style={
                (!canSubmit || dailyLimitReached) ? {
                  opacity: 0.6,
                  cursor: 'not-allowed',
                } : {}
              }
            >
              {createEntryMutation.isLoading ? (
                <>
                  <span className="save-spinner"></span>
                  Saving...
                </>
              ) : (
                <>
                  💾 Save my mood
                </>
              )}
            </button>
          </div>
        )}

        {/* Recent Entries - Show history below */}
        {entries && entries.length > 0 && (
          <div className="recent-entries-section">
            <h2 className="entries-title">Your Recent Moods</h2>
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
                      {entry.context && <div className="entry-context">📍 {entry.context}</div>}
                      {entry.notes && <div className="entry-notes">💭 {entry.notes}</div>}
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






