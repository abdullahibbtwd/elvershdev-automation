import type {
  StudioEducationalNiche,
  StudioEducationalPresentationStyle,
} from '../content-types';

/** Complete independent creative identity for one educational niche. */
export type EducationalNicheDirector = {
  id: StudioEducationalNiche;
  label: string;
  thinkerRole: string;
  subjectExpertise: string[];
  topicSelection: string[];
  visualLanguage: string[];
  dialogueApproach: string[];
  accuracyRules: string[];
  avoid: string[];
  /** Distinctive phrases that prove this niche prompt is active. */
  signatureMarkers: string[];
};

/** Complete narrative/delivery direction for one educational presentation style. */
export type EducationalPresentationDirector = {
  id: StudioEducationalPresentationStyle;
  label: string;
  narrativeFormat: string[];
  pacingAndTone: string[];
  structureGuidance: string[];
  cameraAndDelivery: string[];
  signatureMarkers: string[];
};
