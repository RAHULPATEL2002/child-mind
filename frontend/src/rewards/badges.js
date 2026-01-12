// Badge definitions and helpers

export const BADGES = [
  {
    id: 'first_mood',
    title: 'First Mood Check',
    emoji: '⭐',
    description: 'Completed your first mood check-in',
    claimed: false,
    unlockCondition: (analytics = {}) => {
      const totalMoods = Object.values(analytics.moodFrequency || {}).reduce((s, v) => s + v, 0);
      return totalMoods >= 1;
    },
  },
  {
    id: 'three_day_streak',
    title: '3-Day Streak',
    emoji: '🔥',
    description: 'Completed mood check-ins for 3 days in a row',
    claimed: false,
    unlockCondition: (analytics = {}) => {
      return (analytics.streak || 0) >= 3;
    },
  },
  {
    id: 'calm_master',
    title: 'Calm Master',
    emoji: '🧘',
    description: 'Majority calm or neutral moods in the last week',
    claimed: false,
    unlockCondition: (analytics = {}) => {
      const weekly = analytics.weeklyMoodCounts || { days: [], counts: {} };
      let calm = 0;
      let total = 0;
      (weekly.days || []).forEach((d) => {
        const dayCounts = weekly.counts[d] || {};
        calm += (dayCounts['neutral'] || 0) + (dayCounts['happy'] || 0);
        total += Object.values(dayCounts).reduce((s, v) => s + v, 0);
      });
      return total > 0 && calm / total >= 0.6;
    },
  },
  {
    id: 'game_explorer',
    title: 'Game Explorer',
    emoji: '🎮',
    description: 'Played 4 different games',
    claimed: false,
    unlockCondition: (analytics = {}) => {
      const gameKeys = Object.keys(analytics.gamesSummary?.byKey || {});
      return gameKeys.length >= 4;
    },
  },
];

export function getBadgeById(id) {
  return BADGES.find((b) => b.id === id);
}

export default BADGES;
