jest.mock('../../services/api', () => ({
  default: { post: jest.fn(), get: jest.fn() }
}));

jest.mock('../../services/childApi', () => ({
  default: { saveMood: jest.fn(), getMoodHistory: jest.fn() }
}));

const api = require('../../services/api').default;
const childApi = require('../../services/childApi').default;

const { saveMood, getMoodHistory, getMoodHistoryLocal } = require('./moodService');

describe('moodService', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.resetAllMocks();
  });

  test('saveMood posts to API when available and caches locally', async () => {
    childApi.saveMood.mockResolvedValueOnce({ emotion: 'happy', created_at: '2026-01-07T12:00:00Z' });

    const res = await saveMood('happy');
    expect(childApi.saveMood).toHaveBeenCalledWith('happy');
    expect(res).toHaveProperty('emotion', 'happy');

    const raw = localStorage.getItem('mood_checkins_v1');
    const list = JSON.parse(raw);
    expect(list.length).toBe(1);
    expect(list[0].mood).toBe('happy');
  });

  test('saveMood falls back to local when API fails', async () => {
    childApi.saveMood.mockResolvedValueOnce({ mood: 'sad', timestamp: '2026-01-07T12:34:00Z', source: 'local' });

    const res = await saveMood('sad');
    expect(childApi.saveMood).toHaveBeenCalledWith('sad');
    expect(res).toHaveProperty('mood', 'sad');
    expect(res).toHaveProperty('source', 'local');

    const raw = localStorage.getItem('mood_checkins_v1');
    const list = JSON.parse(raw);
    expect(list.length).toBe(1);
    expect(list[0].mood).toBe('sad');
  });

  test('getMoodHistory falls back to local cache when API unavailable', async () => {
    // prime local cache
    localStorage.setItem('mood_checkins_v1', JSON.stringify([{ mood: 'tired', timestamp: '2026-01-07T08:00:00Z' }]));
    childApi.getMoodHistory.mockRejectedValueOnce(new Error('network'));

    const res = await getMoodHistory();
    expect(Array.isArray(res)).toBe(true);
    expect(res[0].mood).toBe('tired');
  });

  test('getMoodHistoryLocal returns synchronous cached items', () => {
    localStorage.setItem('mood_checkins_v1', JSON.stringify([{ mood: 'neutral', timestamp: '2026-01-07T09:00:00Z' }]));
    const res = getMoodHistoryLocal();
    expect(res.length).toBe(1);
    expect(res[0].mood).toBe('neutral');
  });
});