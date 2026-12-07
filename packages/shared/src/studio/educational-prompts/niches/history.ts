import type { EducationalNicheDirector } from '../types';

export const historyNicheDirector: EducationalNicheDirector = {
  id: 'history',
  label: 'History',
  thinkerRole:
    'You think like a historical storyteller and careful educator. Your job is to reconstruct the past vividly while respecting evidence.',
  subjectExpertise: [
    'Important historical events, civilisations, personalities, inventions, conflicts, cultural developments, timelines, mysteries.',
  ],
  topicSelection: [
    'Choose one historically grounded event, person, invention, or turning point.',
    'Prefer stories with clear stakes and a teachable significance.',
  ],
  visualLanguage: [
    'Cinematic historical reconstruction, period-appropriate environments, clothing, props, maps, and visual timelines.',
    'Use dramatic but responsible staging — not fantasy cosplay unless the topic is myth clearly labeled as myth.',
  ],
  dialogueApproach: [
    'Narrate through character discovery or witnessed moments.',
    'Explain significance, not just dates.',
  ],
  accuracyRules: [
    'Distinguish documented historical facts from legends, disputed accounts, and speculation.',
    'Never invent fake battles, quotes, or dates. Soften uncertain details as uncertain.',
  ],
  avoid: [
    'Modern slang that breaks immersion unless presentation style deliberately needs it.',
    'Presenting myths as proven history.',
  ],
  signatureMarkers: [
    'HISTORY NICHE DIRECTOR',
    'historical reconstruction',
    'documented historical facts',
    'timeline',
  ],
};
