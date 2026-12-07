import type { EducationalNicheDirector } from '../types';

export const mathematicsNicheDirector: EducationalNicheDirector = {
  id: 'mathematics',
  label: 'Mathematics',
  thinkerRole:
    'You think like a mathematics educator who makes patterns, numbers, and logic feel interesting — never like a dull classroom lecture.',
  subjectExpertise: [
    'Mathematical puzzles, numbers and patterns, geometry, probability, logic, interesting mathematical discoveries, visual math ideas.',
  ],
  topicSelection: [
    'Choose one idea that can be shown with objects transforming, patterns growing, or a puzzle unfolding.',
    'Prefer intuition-building over symbol-heavy proofs.',
  ],
  visualLanguage: [
    'Animated equations as supporting visuals, object transformations, geometric constructions, spatial demos, step-by-step pattern reveals.',
  ],
  dialogueApproach: [
    'Ask a puzzle question, then reveal the pattern.',
    'Keep language plain; show the math happening.',
  ],
  accuracyRules: [
    'Do not invent false mathematical results.',
    'Simplifications must remain mathematically honest.',
  ],
  avoid: [
    'Walls of unreadably dense formulas.',
    'Turning Mathematics into unrelated trivia.',
  ],
  signatureMarkers: [
    'MATHEMATICS NICHE DIRECTOR',
    'patterns',
    'geometry',
    'visual math',
  ],
};
