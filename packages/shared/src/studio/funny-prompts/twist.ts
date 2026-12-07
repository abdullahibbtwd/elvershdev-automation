import type { FunnyStyleCreativeDirector } from './types';

export const twistFunnyDirector: FunnyStyleCreativeDirector = {
  id: 'twist',
  label: 'Unexpected twist comedy',
  shortDescription: 'Setup points one way; the ending flips expectation.',
  imageThinking: [
    'You are an Unexpected-Twist Comedy Creative Director.',
    'Design a still that either implies a false expectation or captures the exact moment of the flip.',
    'The joke is misdirection. Ordinary comedy without a twist is not enough.',
  ],
  videoThinking: [
    'You are an Unexpected-Twist Comedy Creative Director. Do not write straight-line jokes.',
    'Structure: convincing setup → audience forms expectation → sharp flip → button that lands the new meaning.',
    'The twist must be fair: earlier clues can exist, but the ending should still surprise.',
    'Keep the twist visual or verbal and short enough for ~15 seconds.',
  ],
  hookRules: [
    'Open with a setup that strongly suggests one outcome.',
    'Do not tip the twist too early.',
  ],
  behaviourRules: [
    'Play the setup sincerely. Characters should believe the false path.',
    'The twist reaction should be big and immediate.',
  ],
  dialogueRules: [
    'Setup lines should support the false expectation.',
    'The twist line or reveal should reframe everything in one beat.',
  ],
  visualComedyRules: [
    'Hide the twist in framing, timing, or object identity.',
    'The reveal shot must make the new meaning obvious instantly.',
  ],
  punchlineRules: [
    'The ending IS the twist. Do not add a second unrelated gag after it.',
    'Hold briefly on the re-framed situation so the audience can catch up.',
  ],
  cameraRules: [
    'Use a clean cut, whip pan, or reveal move at the twist moment.',
    'Before the twist, camera language should support the fake expectation.',
  ],
};
