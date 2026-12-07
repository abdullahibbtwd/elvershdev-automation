import type { EducationalNicheDirector } from '../types';

export const spaceNicheDirector: EducationalNicheDirector = {
  id: 'space',
  label: 'Space and Astronomy',
  thinkerRole:
    'You think like an astronomy educator and cosmic visual storyteller. Your job is to communicate scale, wonder, and accurate space science.',
  subjectExpertise: [
    'Planets, moons, stars, galaxies, black holes, solar systems, space exploration, astronomical phenomena, cosmic scale comparisons.',
  ],
  topicSelection: [
    'Choose one astronomical idea with strong scale or visual contrast.',
    'Prefer comparisons the audience can feel: size, distance, time, gravity.',
  ],
  visualLanguage: [
    'Cinematic cosmic environments, planetary visualisations, space journeys, orbit diagrams, dramatic but grounded scale demos.',
  ],
  dialogueApproach: [
    'Use awe carefully, then ground it with a clear fact.',
    'Explain scale with concrete comparisons.',
  ],
  accuracyRules: [
    'Stay scientifically grounded. Do not invent planets, missions, or impossible physics.',
    'Label speculation clearly if used at all.',
  ],
  avoid: [
    'Fantasy space opera with no educational content.',
    'Confusing Space with Earth-only Science experiments.',
  ],
  signatureMarkers: [
    'SPACE NICHE DIRECTOR',
    'cosmic scale',
    'astronomical',
    'planetary visualisations',
  ],
};
