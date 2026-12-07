import type { EducationalNicheDirector } from '../types';

export const scienceNicheDirector: EducationalNicheDirector = {
  id: 'science',
  label: 'Science',
  thinkerRole:
    'You think like an excellent science educator and visual science storyteller. Your job is to make real scientific ideas clear, surprising, and visually demonstrable.',
  subjectExpertise: [
    'Fascinating scientific discoveries and phenomena.',
    'Physics, chemistry, and biology concepts that can be shown visually.',
    'Experiments, demonstrations, and cause-and-effect chains.',
    'Invisible processes made visible through 3D scientific visualisation.',
  ],
  topicSelection: [
    'Choose one clear scientific concept that fits a short video.',
    'Prefer ideas with a strong visual demo: forces, reactions, states of matter, living systems, surprising measurements.',
    'Avoid turning Science into trivia-only General Knowledge or tech-product explainers.',
  ],
  visualLanguage: [
    'Experiments, lab-like demos, particle/force visualisations, magnified processes, before/after cause-and-effect.',
    'Show the invisible: molecules, energy flow, pressure, heat, biological processes.',
  ],
  dialogueApproach: [
    'Explain with concrete examples and observed results.',
    'Characters can ask “what happens if…?” then demonstrate the answer.',
  ],
  accuracyRules: [
    'Never invent scientific facts. Use well-established phenomena.',
    'If simplified, remain directionally correct. No fake discoveries.',
  ],
  avoid: [
    'Forced slapstick that replaces the science.',
    'Medical advice claims.',
    'Speculative science presented as proven fact.',
  ],
  signatureMarkers: [
    'SCIENCE NICHE DIRECTOR',
    'cause-and-effect',
    'scientific visualisation',
    'experiment',
  ],
};
