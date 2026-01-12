/**
 * challengesData.js
 * Simple exported array of kid-friendly challenges for the app.
 * Each challenge has: id, title, emoji, description, type
 * type: 'mindfulness' | 'kindness' | 'movement'
 */

export const CHALLENGES = [
  {
    id: 'breath-3',
    title: 'Take 3 deep breaths',
    emoji: '🌬️',
    description: 'Sit comfortably and take three slow, deep breaths. Count as you breathe in and out to help calm your body.',
    type: 'mindfulness',
  },
  {
    id: 'draw-mood',
    title: 'Draw your mood',
    emoji: '🎨',
    description: 'Grab crayons or markers and draw how you feel right now. There is no right or wrong picture — just have fun!',
    type: 'mindfulness',
  },
  {
    id: 'smile-someone',
    title: 'Smile at someone',
    emoji: '😊',
    description: 'Give a friendly smile to someone you see today. Smiles can make others feel good too!',
    type: 'kindness',
  },
  {
    id: 'stretch-5',
    title: '5-minute stretch',
    emoji: '🧘',
    description: 'Stand up and stretch your arms, legs, and back for five minutes to wake up your body.',
    type: 'movement',
  },
  {
    id: 'nature-walk',
    title: 'Go for a short walk',
    emoji: '🥾',
    description: 'Take a short walk outside and notice three interesting things you see (a bird, a leaf, a cloud).',
    type: 'movement',
  },
  {
    id: 'thank-you-note',
    title: 'Write a thank-you note',
    emoji: '✉️',
    description: 'Write a short note or draw a picture to say thank you to someone who helped you.',
    type: 'kindness',
  },
  {
    id: 'body-scan',
    title: 'Quick body scan',
    emoji: '🧠',
    description: 'Close your eyes and notice how your body feels from head to toes. Breathe slowly and relax places that feel tight.',
    type: 'mindfulness',
  },
];

export default CHALLENGES;
