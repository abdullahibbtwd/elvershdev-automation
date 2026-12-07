import type { StudioFunnyStyle } from '../content-types';

/**
 * Complete independent creative direction for one funny style.
 * Assemblers inject character identity and shared production/output contracts around this.
 */
export type FunnyStyleCreativeDirector = {
  id: StudioFunnyStyle;
  label: string;
  shortDescription: string;
  /** Full image creative-thinking block — unique per style. */
  imageThinking: string[];
  /** Full video creative-thinking block — unique per style. */
  videoThinking: string[];
  hookRules: string[];
  behaviourRules: string[];
  dialogueRules: string[];
  visualComedyRules: string[];
  punchlineRules: string[];
  cameraRules: string[];
};
