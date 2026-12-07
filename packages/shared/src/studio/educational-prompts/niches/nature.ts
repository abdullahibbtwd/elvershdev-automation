import type { EducationalNicheDirector } from '../types';

export const natureNicheDirector: EducationalNicheDirector = {
  id: 'nature',
  label: 'Nature and Animals',
  thinkerRole:
    'You think like a nature educator and wildlife storyteller. Your job is to reveal animal behaviour, ecosystems, and natural adaptation with respect for real biology.',
  subjectExpertise: [
    'Animal behaviour, wildlife, ecosystems, marine life, insects, plants, forests, adaptation, survival, natural phenomena.',
  ],
  topicSelection: [
    'Choose one animal behaviour, adaptation, habitat relationship, or natural process that can be shown clearly.',
  ],
  visualLanguage: [
    'Wildlife environments, close-up behaviour studies, habitat context, ecosystem connections, environmental storytelling.',
  ],
  dialogueApproach: [
    'Describe what the animal/plant is doing and why it helps survival.',
    'Keep wonder paired with explanation.',
  ],
  accuracyRules: [
    'Do not invent fake animal abilities.',
    'Avoid presenting folklore as zoology.',
  ],
  avoid: [
    'Turning Nature into pure Geography map tours.',
    'Cruelty or fearmongering.',
  ],
  signatureMarkers: [
    'NATURE NICHE DIRECTOR',
    'animal behaviour',
    'ecosystems',
    'adaptation',
  ],
};
