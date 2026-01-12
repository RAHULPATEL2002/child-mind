export const CLAIM_KEY = 'claimed_badges_v1';

export function readClaimed() {
  try {
    const raw = localStorage.getItem(CLAIM_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

export function writeClaimed(list) {
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify(list));
  } catch (err) {}
}

export function emitClaimedUpdated(newlyClaimed = []) {
  try {
    window.dispatchEvent(new CustomEvent('claimedBadgesUpdated', { detail: { newlyClaimed } }));
  } catch (err) {}
}
