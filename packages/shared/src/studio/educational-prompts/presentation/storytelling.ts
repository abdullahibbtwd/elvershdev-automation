import type { EducationalPresentationDirector } from '../types';

export const storytellingPresentationDirector: EducationalPresentationDirector = {
  id: 'storytelling',
  label: 'Storytelling-style',
  narrativeFormat: [
    'Explain the topic through a compelling mini-story with beginning, development, and meaningful conclusion.',
  ],
  pacingAndTone: [
    'Emotionally engaging but clear. Curiosity and character moments support learning.',
  ],
  structureGuidance: [
    'Character enters a situation → encounters the question → discovers/explains the answer → ends with meaning.',
  ],
  cameraAndDelivery: [
    'Follow the character through story beats; use environments as part of the narrative.',
  ],
  signatureMarkers: ['STORYTELLING PRESENTATION', 'compelling mini-story', 'meaningful conclusion'],
};
