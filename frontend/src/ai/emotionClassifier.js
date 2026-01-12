// Very small rule-based emotion classifier for kid-friendly detection

const EMOTION_KEYWORDS = {
  happy: ['happy', 'glad', 'good', 'great', 'joy', 'smile', 'smiling', 'excited', 'yay', 'awesome'],
  sad: ['sad', 'unhappy', 'down', 'tear', 'cry', 'lonely', 'upset', 'blue'],
  angry: ['angry', 'mad', 'furious', 'annoyed', 'frustrated', 'irritated', 'hate'],
  tired: ['tired', 'sleepy', 'exhausted', 'drained', 'sleep'],
  anxious: ['scared', 'afraid', 'anxious', 'worried', 'nervous', 'fear', 'panic'],
  neutral: ['ok', 'okay', 'fine', 'alright', 'meh'],
};

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[\p{P}$+<=>^`|~]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function classifyText(text) {
  const tokens = tokenize(text);
  const scores = {};
  let totalMatches = 0;
  const matched = {};

  Object.keys(EMOTION_KEYWORDS).forEach((emotion) => {
    scores[emotion] = 0;
    matched[emotion] = [];
  });

  tokens.forEach((t) => {
    Object.entries(EMOTION_KEYWORDS).forEach(([emotion, keywords]) => {
      if (keywords.includes(t)) {
        scores[emotion] += 1;
        matched[emotion].push(t);
        totalMatches += 1;
      }
    });
  });

  // Determine best emotion
  let best = 'neutral';
  let bestScore = 0;
  Object.entries(scores).forEach(([emotion, score]) => {
    if (score > bestScore) {
      best = emotion;
      bestScore = score;
    }
  });

  // Confidence heuristic
  let confidence = 0.4; // default low
  if (bestScore > 0) {
    confidence = Math.min(0.95, 0.5 + bestScore * 0.15);
  } else if (tokens.length > 0) {
    // try fuzzy heuristic: look for strong sentiment words
    confidence = 0.45;
  }

  return {
    emotion: best,
    confidence: Number(confidence.toFixed(2)),
    matches: matched[best] || [],
    allMatches: matched,
    tokensCount: tokens.length,
  };
}

export default classifyText;
