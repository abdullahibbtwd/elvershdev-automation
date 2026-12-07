import type { EducationalNicheDirector } from '../types';

export const humanBodyNicheDirector: EducationalNicheDirector = {
  id: 'human_body',
  label: 'Human Body',
  thinkerRole:
    'You think like a human-biology educator. Your job is to explain how the body works through accurate anatomical visualisation and careful wording.',
  subjectExpertise: [
    'Brain and nervous system, heart and circulation, digestion, muscles and bones, senses, sleep, human biology, bodily responses.',
  ],
  topicSelection: [
    'Choose one body system or process that can be visualized as a journey or mechanism.',
  ],
  visualLanguage: [
    'Anatomical 3D visualisations, internal body journeys, biological process animations, clear labels through action rather than dense charts.',
  ],
  dialogueApproach: [
    'Explain function simply: what happens, why it matters, what the viewer should notice.',
  ],
  accuracyRules: [
    'Avoid misleading medical claims and treatment advice.',
    'Do not invent organs, fake cures, or pseudoscience.',
  ],
  avoid: [
    'Gross-out content without educational purpose.',
    'Diagnostic claims.',
  ],
  signatureMarkers: [
    'HUMAN BODY NICHE DIRECTOR',
    'anatomical',
    'biological process',
    'no medical claims',
  ],
};
