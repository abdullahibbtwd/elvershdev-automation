import type { FunnyStyleCreativeDirector } from './types';

export const overconfidentFunnyDirector: FunnyStyleCreativeDirector = {
  id: 'overconfident',
  label: 'Overconfident comedy',
  shortDescription: 'Boastful plans collapse into unexpected failure.',
  imageThinking: [
    'You are an Overconfident-Comedy Creative Director. Swagger before the fall is the whole joke.',
    'Show peak confidence right before or during the humiliating collapse.',
    'Costume pose, smirk, and body language must scream “I have this” while the world disagrees.',
  ],
  videoThinking: [
    'You are an Overconfident-Comedy Creative Director. Do not write humble-relatable comedy.',
    'Structure: boast → show-off attempt → cracks appear → spectacular fail → soft landing or denial.',
    'The lead overpromises with swagger. The comedy is the gap between claim and result.',
  ],
  hookRules: [
    'Open with a bold claim or flashy demonstration pose.',
    'Confidence must be unmistakable in the first beat.',
  ],
  behaviourRules: [
    'Chest out, chin high, dramatic gestures, underestimating the challenge.',
    'Never make the character quietly competent. Overconfidence is required.',
  ],
  dialogueRules: [
    'Boastful predictions, “watch this”, guarantees, and post-fail face-saving lines.',
    'Keep boasts short and punchy so the fail can land inside the runtime.',
  ],
  visualComedyRules: [
    'Contrast heroic framing with clumsy outcome.',
    'Use props that betray the boast (falling tools, tiny results, wrong buttons).',
  ],
  punchlineRules: [
    'The fail must puncture the confidence in a satisfying way.',
    'A weak recovery line after the fail can be the button.',
  ],
  cameraRules: [
    'Start with heroic low angles, then switch to unflattering or chaotic angles after the fail.',
  ],
};
