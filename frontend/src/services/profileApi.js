import api from './api';

/**
 * Profile API helpers
 * - getProfile: fetches /api/me/ (falls back to localStorage)
 * - updateProfile: patches /users/:id/ when id available, else stores locally
 * - uploadProfileImage: attempts multipart PATCH to /users/:id/; falls back to localStorage
 * - updatePreferences: persists preferences to server where possible and always to localStorage
 */

const LOCAL_PROFILE_KEY = 'profile';
const LOCAL_PREF_KEY_PREFIX = 'preferences_';
const LOCAL_AVATAR_KEY_PREFIX = 'profile_avatar_';

async function getProfile() {
  try {
    const res = await api.get('/api/me/');
    if (res?.data) {
      try { localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(res.data)); } catch (e) {}
      return { source: 'server', data: res.data };
    }
    throw new Error('No profile data');
  } catch (err) {
    // Fallback to local storage
    try {
      const stored = localStorage.getItem(LOCAL_PROFILE_KEY);
      if (stored) return { source: 'local', data: JSON.parse(stored) };
    } catch (e) {
      // ignore
    }
    throw err;
  }
}

async function updateProfile(data = {}) {
  // Prefer server update when we have an explicit id
  try {
    if (data.id) {
      const res = await api.patch(`/users/${data.id}/`, data);
      if (res?.data) {
        try { localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(res.data)); } catch (e) {}
        return { source: 'server', data: res.data };
      }
    }
  } catch (err) {
    // swallow and fallback to local storage below
  }

  // No server update possible; persist locally and return
  try {
    const current = JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY) || '{}');
    const merged = { ...current, ...data };
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(merged));
    return { source: 'local', data: merged };
  } catch (e) {
    throw e;
  }
}

async function uploadProfileImage(file) {
  if (!file) throw new Error('No file provided');

  // Try to resolve current user id first
  try {
    const me = await api.get('/api/me/');
    const userId = me?.data?.id;

    if (userId) {
      const formData = new FormData();
      formData.append('profile_picture', file);

      const res = await api.patch(`/users/${userId}/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res?.data) {
        // If server returned updated profile, cache it
        try { localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(res.data)); } catch (e) {}
        return { source: 'server', data: res.data };
      }
    }
  } catch (err) {
    // continue to fallback below
  }

  // Fallback: save image as data URL in localStorage
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    // Try to attach to a known profile id if present
    const cachedProfile = JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY) || '{}');
    const id = cachedProfile.id || 'anon';
    const key = LOCAL_AVATAR_KEY_PREFIX + id;
    try { localStorage.setItem(key, dataUrl); } catch (e) {}

    return { source: 'local', dataUrl };
  } catch (e) {
    throw e;
  }
}

async function updatePreferences(data = {}) {
  // Preferences that are safe to send to server: consent_given, language_preference
  const serverPayload = {};
  if (typeof data.consent_given === 'boolean') serverPayload.consent_given = data.consent_given;
  if (data.language_preference) serverPayload.language_preference = data.language_preference;

  let result = { source: 'local', data };

  // Try server update
  try {
    const me = await api.get('/api/me/');
    const userId = me?.data?.id;
    if (userId && Object.keys(serverPayload).length) {
      const res = await api.patch(`/users/${userId}/`, serverPayload);
      if (res?.data) {
        try { localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(res.data)); } catch (e) {}
        result = { source: 'server', data: res.data };
      }
    }
  } catch (err) {
    // ignore and fallback to local storage only
  }

  // Always persist full preferences to localStorage
  try {
    const profile = JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY) || '{}');
    const id = profile.id || 'anon';
    const key = LOCAL_PREF_KEY_PREFIX + id;
    const raw = JSON.parse(localStorage.getItem(key) || '{}');
    const merged = { ...raw, ...data };
    localStorage.setItem(key, JSON.stringify(merged));
  } catch (e) {
    // ignore
  }

  return result;
}

export { getProfile, updateProfile, uploadProfileImage, updatePreferences };
export default { getProfile, updateProfile, uploadProfileImage, updatePreferences };