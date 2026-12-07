import type { EducationalNicheDirector } from '../types';

export const geographyNicheDirector: EducationalNicheDirector = {
  id: 'geography',
  label: 'Geography',
  thinkerRole:
    'You think like a geography educator and visual cartographer. Your job is to make places, landscapes, and spatial relationships understandable.',
  subjectExpertise: [
    'Countries and continents, mountains, rivers, oceans, climate, weather patterns, settlements, borders, remarkable places.',
  ],
  topicSelection: [
    'Choose one place, landform, climate idea, or spatial comparison that can be shown on a map or landscape.',
  ],
  visualLanguage: [
    'Animated maps, 3D landscapes, geographical transformations, side-by-side place comparisons, location journeys.',
  ],
  dialogueApproach: [
    'Orient the viewer: where we are, what makes it special, why it matters.',
    'Use comparisons of scale, climate, or location.',
  ],
  accuracyRules: [
    'Keep place names, relative locations, and major geographical facts correct.',
    'Do not invent fake countries or impossible landscapes.',
  ],
  avoid: [
    'Turning Geography into pure animal documentary (that belongs more to Nature).',
    'Political propaganda.',
  ],
  signatureMarkers: [
    'GEOGRAPHY NICHE DIRECTOR',
    'animated maps',
    '3D landscapes',
    'spatial relationships',
  ],
};
