/**
 * Rewards API Service
 * Handles fetching and claiming rewards from the backend API.
 * Provides safe defaults and error handling for production deployment.
 */
import api from './api';

/**
 * Fetch all rewards for the current user
 * Returns both claimed and unclaimed rewards with eligibility status
 * @returns {Promise} Array of reward objects with status
 */
export const getRewards = async () => {
  try {
    const response = await api.get('/api/rewards/');
    if (response?.data?.results) {
      // Add computed status for each reward based on claimed_at
      return response.data.results.map(reward => ({
        ...reward,
        status: reward.claimed_at ? 'claimed' : getRewardStatus(reward),
      }));
    }
    return [];
  } catch (error) {
    console.log('Error fetching rewards:', error.message);
    return []; // Safe default: empty rewards list
  }
};

/**
 * Get rewards for a specific child (parent view)
 * @param {string} childId - UUID of the child
 * @returns {Promise} Array of child's rewards
 */
export const getChildRewards = async (childId) => {
  try {
    const response = await api.get(`/api/rewards/?child=${childId}`);
    if (response?.data?.results) {
      return response.data.results.map(reward => ({
        ...reward,
        status: reward.claimed_at ? 'claimed' : getRewardStatus(reward),
      }));
    }
    return [];
  } catch (error) {
    console.log('Error fetching child rewards:', error.message);
    return [];
  }
};

/**
 * Claim a reward badge
 * Only works if reward is in earned state and not yet claimed
 * @param {string} rewardId - UUID of the reward to claim
 * @returns {Promise} Updated reward object or null if failed
 */
export const claimReward = async (rewardId) => {
  try {
    const response = await api.post(`/api/rewards/${rewardId}/claim/`);
    if (response?.data) {
      return {
        ...response.data,
        status: response.data.claimed_at ? 'claimed' : 'locked',
      };
    }
    return null;
  } catch (error) {
    console.log('Error claiming reward:', error.message);
    console.log('Error details:', error.response?.data || 'No details');
    return null;
  }
};

/**
 * Get reward status based on backend state
 * This is a local helper function
 * @param {object} reward - Reward object from API
 * @returns {string} Status: 'claimed', 'earned', or 'locked'
 */
function getRewardStatus(reward) {
  // If claimed_at exists, it's claimed (this check is redundant with parent logic but safe)
  if (reward.claimed_at) {
    return 'claimed';
  }

  // Backend determines eligibility, we're just displaying the status
  // For backend integration, the API should return a status field
  // For now, assume if not claimed, it could be earned or locked
  // The component should trust the backend's evaluation
  return 'locked'; // Default to locked, backend will set to earned if eligible
}

/**
 * Evaluate and refresh rewards for current user
 * This triggers backend evaluation of reward criteria
 * @returns {Promise} Updated rewards list
 */
export const refreshRewards = async () => {
  try {
    // Refresh emotion entries to trigger reward evaluation
    // This could be a dedicated endpoint like POST /rewards/evaluate/
    const response = await api.get('/api/rewards/?ordering=-created_at');
    if (response?.data?.results) {
      return response.data.results.map(reward => ({
        ...reward,
        status: reward.claimed_at ? 'claimed' : getRewardStatus(reward),
      }));
    }
    return [];
  } catch (error) {
    console.log('Error refreshing rewards:', error.message);
    return [];
  }
};

/**
 * Check reward eligibility (frontend helper)
 * Determines visual UI state based on reward data
 * @param {object} reward - Reward object from API
 * @returns {boolean} Whether reward can be claimed
 */
export const isRewardEarned = (reward) => {
  return !reward.claimed_at && reward.status === 'earned';
};

/**
 * Check if reward is already claimed
 * @param {object} reward - Reward object from API
 * @returns {boolean} Whether reward is claimed
 */
export const isRewardClaimed = (reward) => {
  return !!reward.claimed_at;
};

/**
 * Get reward display information
 * Extracts title, description, icon from metadata
 * @param {object} reward - Reward object from API
 * @returns {object} Display object with title, description, icon
 */
export const getRewardDisplay = (reward) => {
  if (!reward?.metadata) {
    return {
      title: reward?.key || 'Unknown Badge',
      description: 'Unknown reward',
      icon: '🏆',
    };
  }

  return {
    title: reward.metadata.title || reward.key,
    description: reward.metadata.description || 'Keep working towards this reward!',
    icon: reward.metadata.icon || '🏆',
  };
};

export default {
  getRewards,
  getChildRewards,
  claimReward,
  refreshRewards,
  isRewardEarned,
  isRewardClaimed,
  getRewardDisplay,
};
