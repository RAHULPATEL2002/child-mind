import api from './api';

/**
 * Emotion API Service
 * Handles emotion/mood tracking API calls
 */

/**
 * Create an emotion entry
 * @param {Object} data - Emotion entry data
 * @param {string} data.emotion - Emotion value (e.g., 'happy', 'sad')
 * @param {number} data.intensity - Intensity level (1-10, default 5)
 * @param {string} data.time_of_day - Time of day (e.g., 'morning', 'afternoon', 'night')
 * @param {string} [data.notes] - Optional notes
 * @param {number} [data.child] - Child ID (if required by backend)
 * @returns {Promise<Object>} - Created emotion entry
 */
export async function createEmotionEntry(data) {
  try {
    const response = await api.post('/api/emotion-entries/', data);
    return response.data;
  } catch (error) {
    console.log('Error creating emotion entry:', error.message);
    throw error;
  }
}

/**
 * Get recent moods
 * @param {number} [limit=1] - Number of entries to fetch
 * @returns {Promise<Object>} - Response containing emotion entries
 */
export async function getRecentMoods(limit = 1) {
  try {
    const response = await api.get(`/api/emotion-entries/?ordering=-created_at&limit=${limit}`);
    return response.data;
  } catch (error) {
    console.log('Error fetching recent moods:', error.message);
    throw error;
  }
}

/**
 * Get mood summary with streak and today's status
 * @returns {Promise<Object>} - { streak_count, last_mood_date, total_entries, today_logged }
 */
export async function getSummary() {
  try {
    const response = await api.get('/api/emotion-entries/summary/');
    return response.data;
  } catch (error) {
    console.log('Error fetching mood summary:', error.message);
    throw error;
  }
}

/**
 * Get mood compliance for a child (parent endpoint)
 * @param {string} childId - Child ID
 * @returns {Promise<Object>} - { days_tracked_this_week, expected_days, compliance_percentage, current_streak, last_mood_date }
 */
export async function getCompliance(childId) {
  try {
    const response = await api.get(`/api/emotion-entries/compliance/?child_id=${childId}`);
    return response.data;
  } catch (error) {
    console.log('Error fetching mood compliance:', error.message);
    throw error;
  }
}

/**
 * Get weekly mood summary for child popup
 * @returns {Promise<Object>} - { entry_count, most_common_emotion, mood_balance, show_popup }
 */
export async function getWeeklySummary() {
  try {
    const response = await api.get('/api/emotion-entries/weekly_mood_summary/');
    return response.data;
  } catch (error) {
    console.log('Error fetching weekly summary:', error.message);
    throw error;
  }
}

/**
 * Save a lightweight quick check-in (micro check-in)
 * Does not require full emotion entry - only captures quick_check_in field
 * @param {string} checkInValue - One of: 'okay', 'not_sure', 'not_great'
 * @returns {Promise<Object>} - Created emotion entry with quick_check_in
 */
export async function saveQuickCheckIn(checkInValue) {
  try {
    // Send lightweight check-in data
    const response = await api.post('/api/emotion-entries/', {
      quick_check_in: checkInValue,
    });
    return response.data;
  } catch (error) {
    console.log('Error saving quick check-in:', error.message);
    throw error;
  }
}

const emotionApi = {
  createEmotionEntry,
  getRecentMoods,
  getSummary,
  getCompliance,
  getWeeklySummary,
  saveQuickCheckIn,
};

export default emotionApi;
