import api from './api';

export async function reportGameSession({ gameKey, score = null, durationSeconds = null, metadata = {} }) {
  const payload = { game_key: gameKey, score, duration_seconds: durationSeconds, metadata };
  try {
    const res = await api.post('/api/game-sessions/', payload);
    return res.data;
  } catch (err) {
    // On failure, persist via childApi fallback (local storage)
    try {
      const childApi = (await import('./childApi')).default;
      await childApi.saveGameSession(gameKey, score);
    } catch (e) {
      // ignore
    }
    throw err;
  }
}

export async function logAIEmotion({ detectedEmotion, confidence = 0, inputText = '', matches = [] }) {
  const payload = { detected_emotion: detectedEmotion, confidence, input_text: inputText, matches };
  const res = await api.post('/api/ai-logs/', payload);
  return res.data;
}

export async function claimReward(rewardId) {
  const res = await api.post(`/api/rewards/${rewardId}/claim/`);
  return res.data;
}

export async function createReward({ rewardType = 'badge', key, metadata = {} }) {
  const payload = { reward_type: rewardType, key, metadata };
  const res = await api.post('/api/rewards/', payload);
  return res.data;
}

const backendService = {
  reportGameSession,
  logAIEmotion,
  claimReward,
  createReward
};

export default backendService;
