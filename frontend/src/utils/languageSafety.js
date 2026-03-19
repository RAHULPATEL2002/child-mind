/**
 * Language Safety Utility
 * Ensures all UI text complies with psychology-safe wording standards
 * 
 * ALLOWED WORDS ONLY:
 * - feeling, shared, learning, support, growing, noticed, moment, skill, habit, aware
 * - practice, experience, explore, discover, gentle, calm, safe, care, listen
 * 
 * FORBIDDEN WORDS (MUST BE REMOVED):
 * - disorder, condition, diagnosis, risk level, abnormal, negative behavior
 * - warning, concerning, alarming, attention, crisis, severe, critical
 * - problem, issue, concern (when used negatively), deficit, weakness
 */

const FORBIDDEN_WORDS = [
  'disorder', 'condition', 'diagnosis', 'risk level', 'abnormal',
  'negative behavior', 'warning', 'concerning', 'alarming',
  'attention', 'crisis', 'severe', 'critical', 'problem',
  'deficit', 'weakness', 'issue', 'concern', 'psychiatric',
  'pathological', 'symptom', 'syndrome', 'clinical presentation'
];

const ALLOWED_WORDS = [
  'feeling', 'shared', 'learning', 'support', 'growing', 'noticed',
  'moment', 'skill', 'habit', 'aware', 'practice', 'experience',
  'explore', 'discover', 'gentle', 'calm', 'safe', 'care', 'listen'
];

/**
 * Check if text contains forbidden words (case-insensitive)
 * @param {string} text - Text to validate
 * @returns {object} - { isSafe: boolean, foundWords: string[] }
 */
export const validateLanguageSafety = (text) => {
  if (!text) return { isSafe: true, foundWords: [] };
  
  const textLower = text.toLowerCase();
  const found = FORBIDDEN_WORDS.filter(word => 
    textLower.includes(word.toLowerCase())
  );
  
  return {
    isSafe: found.length === 0,
    foundWords: found
  };
};

/**
 * Suggest safe replacement for forbidden words
 * @param {string} unsafeWord - Forbidden word
 * @returns {string} - Suggested safe replacement
 */
export const suggestSafeReplacement = (unsafeWord) => {
  const replacements = {
    'disorder': 'difference',
    'condition': 'pattern',
    'diagnosis': 'understanding',
    'risk level': 'insight',
    'abnormal': 'unique',
    'negative behavior': 'challenging moment',
    'warning': 'note',
    'concerning': 'interesting',
    'alarming': 'notable',
    'attention': 'awareness',
    'crisis': 'difficult time',
    'severe': 'significant',
    'critical': 'important',
    'problem': 'opportunity to learn',
    'deficit': 'area for growth',
    'weakness': 'strength to develop',
    'issue': 'experience',
    'concern': 'observation',
    'psychiatric': 'emotional wellness',
    'pathological': 'different',
    'symptom': 'sign',
    'syndrome': 'pattern',
    'clinical presentation': 'how they express themselves'
  };
  
  return replacements[unsafeWord.toLowerCase()] || 'update text';
};

/**
 * Check a component or UI text for language safety compliance
 * Returns warnings for any forbidden words found
 * @param {string} componentName - Name of component being checked
 * @param {object} textObject - Object containing all text to validate
 * @returns {array} - Array of violations with suggestions
 */
export const auditComponentLanguage = (componentName, textObject) => {
  const violations = [];
  
  const checkText = (key, value) => {
    if (typeof value === 'string') {
      const validation = validateLanguageSafety(value);
      if (!validation.isSafe) {
        validation.foundWords.forEach(word => {
          violations.push({
            component: componentName,
            field: key,
            text: value,
            forbiddenWord: word,
            suggestion: suggestSafeReplacement(word)
          });
        });
      }
    }
  };
  
  // Recursively check all string values
  const traverse = (obj) => {
    if (typeof obj === 'string') {
      const validation = validateLanguageSafety(obj);
      if (!validation.isSafe) {
        validation.foundWords.forEach(word => {
          violations.push({
            component: componentName,
            text: obj,
            forbiddenWord: word,
            suggestion: suggestSafeReplacement(word)
          });
        });
      }
    } else if (obj && typeof obj === 'object') {
      Object.entries(obj).forEach(([key, value]) => {
        checkText(key, value);
        traverse(value);
      });
    }
  };
  
  traverse(textObject);
  return violations;
};

/**
 * Get a report of language safety violations in component
 * For debugging and development
 */
export const generateLanguageSafetyReport = (violations) => {
  if (violations.length === 0) {
    return '✅ All text passes language safety standards';
  }
  
  let report = `⚠️ Language Safety Violations Found (${violations.length}):\n\n`;
  
  violations.forEach((v, i) => {
    report += `${i + 1}. "${v.forbiddenWord}" in component "${v.component}"\n`;
    report += `   Text: "${v.text}"\n`;
    report += `   Suggestion: Use "${v.suggestion}" instead\n\n`;
  });
  
  return report;
};

// Export all constants for reference
export { FORBIDDEN_WORDS, ALLOWED_WORDS };
