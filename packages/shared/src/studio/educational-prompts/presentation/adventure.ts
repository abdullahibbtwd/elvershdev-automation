import type { EducationalPresentationDirector } from '../types';

export const adventurePresentationDirector: EducationalPresentationDirector = {
  id: 'adventure',
  label: 'Adventure-style',
  narrativeFormat: [
    'Turn learning into exploration. Characters travel through environments, discover things, and explain through experience.',
  ],
  pacingAndTone: [
    'Energetic discovery. Movement and place changes drive the lesson.',
  ],
  structureGuidance: [
    'Depart into an environment → encounter a discovery → explore/explain it on location → return with a takeaway.',
  ],
  cameraAndDelivery: [
    'Wide establishing journeys, moving cameras, discovery close-ups, environment transitions.',
  ],
  signatureMarkers: ['ADVENTURE PRESENTATION', 'exploration', 'discover'],
};
