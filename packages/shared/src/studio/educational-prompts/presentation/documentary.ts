import type { EducationalPresentationDirector } from '../types';

export const documentaryPresentationDirector: EducationalPresentationDirector = {
  id: 'documentary',
  label: 'Documentary-style',
  narrativeFormat: [
    'Professional educational presentation with clear character-hosted explanations.',
    'Structured information, authoritative tone, cinematic supporting visuals.',
  ],
  pacingAndTone: [
    'Calm, confident, precise. No gag-first energy unless a tiny human moment supports clarity.',
  ],
  structureGuidance: [
    'Introduce the subject → show evidence/visuals → explain mechanism or significance → close with a crisp takeaway.',
  ],
  cameraAndDelivery: [
    'Cinematic establishing shots, clean inserts, controlled moves, readable demonstration framing.',
  ],
  signatureMarkers: ['DOCUMENTARY PRESENTATION', 'authoritative', 'structured information'],
};
