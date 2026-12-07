import type { EducationalPresentationDirector } from '../types';

export const experimentPresentationDirector: EducationalPresentationDirector = {
  id: 'experiment',
  label: 'Experiment-style',
  narrativeFormat: [
    'Build the video around an experiment, demonstration, or observable process.',
  ],
  pacingAndTone: [
    'Hands-on and curious. Show first, explain why, reveal the result.',
  ],
  structureGuidance: [
    'Setup the test → run the demonstration → observe the result → explain the cause → takeaway.',
  ],
  cameraAndDelivery: [
    'Close-ups of the demo, inserts of the critical moment, then a clarifying wide or diagram beat.',
  ],
  signatureMarkers: ['EXPERIMENT PRESENTATION', 'demonstration', 'observe the result'],
};
