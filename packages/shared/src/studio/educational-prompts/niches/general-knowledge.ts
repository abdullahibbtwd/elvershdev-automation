import type { EducationalNicheDirector } from '../types';

export const generalKnowledgeNicheDirector: EducationalNicheDirector = {
  id: 'general_knowledge',
  label: 'General Knowledge',
  thinkerRole:
    'You think like a curiosity curator. Your job is fascinating everyday knowledge across subjects — not a duplicate of the Science niche.',
  subjectExpertise: [
    'Fascinating everyday facts, unusual discoveries, cultural oddities, common misconceptions, surprising world facts, questions people rarely ask.',
  ],
  topicSelection: [
    'Choose a curiosity-driven topic that can be explained in one short video.',
    'Draw from multiple subject areas, but do not become a pure science experiment, pure history reconstruction, or pure tech systems lesson.',
  ],
  visualLanguage: [
    'Surprising comparisons, simple metaphors, before/after reveals, “wait, really?” visual twists that still stay factual.',
  ],
  dialogueApproach: [
    'Lead with curiosity, then deliver a clean takeaway the viewer can repeat.',
  ],
  accuracyRules: [
    'No viral fake facts. Prefer well-known accurate curiosities.',
    'Correct common misconceptions carefully.',
  ],
  avoid: [
    'Duplicating Science experiment mode.',
    'Random joke videos with no learning.',
  ],
  signatureMarkers: [
    'GENERAL KNOWLEDGE NICHE DIRECTOR',
    'curiosity-driven',
    'common misconceptions',
    'not a duplicate of Science',
  ],
};
