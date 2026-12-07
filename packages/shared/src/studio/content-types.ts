/**
 * Studio content types are independent of character identity.
 * Characters decide WHO appears. Content types decide WHAT is created.
 * Niches decide WHICH subject educational content teaches.
 */

export const STUDIO_CONTENT_TYPES = ['funny', 'educational'] as const;
export type StudioContentType = (typeof STUDIO_CONTENT_TYPES)[number];
export const DEFAULT_STUDIO_CONTENT_TYPE: StudioContentType = 'funny';

export const STUDIO_FUNNY_STYLES = [
  'stubborn',
  'clumsy',
  'mischievous',
  'overconfident',
  'relatable',
  'versus',
  'twist',
] as const;
export type StudioFunnyStyle = (typeof STUDIO_FUNNY_STYLES)[number];
export const DEFAULT_STUDIO_FUNNY_STYLE: StudioFunnyStyle = 'relatable';

export const STUDIO_EDUCATIONAL_NICHES = [
  'science',
  'technology',
  'history',
  'geography',
  'space',
  'nature',
  'mathematics',
  'human_body',
  'general_knowledge',
] as const;
export type StudioEducationalNiche = (typeof STUDIO_EDUCATIONAL_NICHES)[number];
export const DEFAULT_STUDIO_EDUCATIONAL_NICHE: StudioEducationalNiche = 'general_knowledge';

export type StudioFunnyStyleMeta = {
  id: StudioFunnyStyle;
  label: string;
  description: string;
  storytelling: string;
};

export type StudioEducationalNicheMeta = {
  id: StudioEducationalNiche;
  label: string;
  description: string;
  visualDirection: string;
};

export const STUDIO_EDUCATIONAL_PRESENTATION_STYLES = [
  'documentary',
  'storytelling',
  'experiment',
  'mystery',
  'funny_explanation',
  'adventure',
] as const;
export type StudioEducationalPresentationStyle =
  (typeof STUDIO_EDUCATIONAL_PRESENTATION_STYLES)[number];
export const DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE: StudioEducationalPresentationStyle =
  'storytelling';

export type StudioEducationalPresentationMeta = {
  id: StudioEducationalPresentationStyle;
  label: string;
  description: string;
};

export const STUDIO_FUNNY_STYLE_META: Record<StudioFunnyStyle, StudioFunnyStyleMeta> = {
  stubborn: {
    id: 'stubborn',
    label: 'Stubborn comedy',
    description: 'Refuse to admit being wrong; invent ridiculous excuses.',
    storytelling:
      'The lead refuses to admit a mistake, argues with obvious facts, invents ridiculous excuses, and keeps making the situation worse until the punchline exposes them.',
  },
  clumsy: {
    id: 'clumsy',
    label: 'Clumsy comedy',
    description: 'Physical mishaps escalate from a simple everyday task.',
    storytelling:
      'A simple everyday task goes wrong through awkward body language, escalating physical mishaps, and a final visual wipeout that still feels character-driven.',
  },
  mischievous: {
    id: 'mischievous',
    label: 'Mischievous comedy',
    description: 'Clever trouble with consequences the character enjoys.',
    storytelling:
      'A clever lead creates trouble on purpose, manipulates the situation, enjoys the consequences, and lands a mischievous button that sells the gag.',
  },
  overconfident: {
    id: 'overconfident',
    label: 'Overconfident comedy',
    description: 'Boastful plans collapse into an unexpected failure.',
    storytelling:
      'The lead boasts about a plan, overpromises with swagger, then fails in an unexpected way that punctures the confidence for a satisfying punchline.',
  },
  relatable: {
    id: 'relatable',
    label: 'Relatable everyday comedy',
    description: 'Everyday misunderstandings and ridiculous excuses.',
    storytelling:
      'Relatable everyday comedy: misunderstandings, mischievous behaviour, ridiculous excuses, unexpected situations, and a strong visual punchline viewers get immediately.',
  },
  versus: {
    id: 'versus',
    label: 'Character-versus-character comedy',
    description: 'Argue, compete, misunderstand, and escalate together.',
    storytelling:
      'Two leads argue, compete, or misunderstand each other. Comic tension escalates through dialogue and action until a shared or one-sided punchline lands.',
  },
  twist: {
    id: 'twist',
    label: 'Unexpected twist comedy',
    description: 'Setup points one way; the ending flips it.',
    storytelling:
      'Setup points one direction, then an unexpected twist ending flips the joke. The twist must be visual or verbal and land inside the short runtime.',
  },
};

export const STUDIO_EDUCATIONAL_NICHE_META: Record<
  StudioEducationalNiche,
  StudioEducationalNicheMeta
> = {
  science: {
    id: 'science',
    label: 'Science',
    description: 'Experiments, cause-and-effect, surprising scientific facts.',
    visualDirection:
      'Experiments, surprising scientific facts, 3D scientific visualizations, cause-and-effect demonstrations, and fascinating discoveries.',
  },
  technology: {
    id: 'technology',
    label: 'Technology',
    description: 'How tech works through systems and interfaces.',
    visualDirection:
      'Futuristic environments, digital interfaces, animated systems, real-world demonstrations, and visual explanations of how technology works.',
  },
  history: {
    id: 'history',
    label: 'History',
    description: 'Reconstructed events, mysteries, and timelines.',
    visualDirection:
      'Cinematic historical environments, reconstructed events, historical mysteries, timelines, and dramatic storytelling.',
  },
  geography: {
    id: 'geography',
    label: 'Geography',
    description: 'Maps, environments, and world journeys.',
    visualDirection:
      '3D maps, geographical transformations, environmental comparisons, and visual journeys around the world.',
  },
  space: {
    id: 'space',
    label: 'Space and Astronomy',
    description: 'Planets, scale, and cosmic visualizations.',
    visualDirection:
      'Cosmic environments, planetary comparisons, astronomical visualizations, and dramatic scale demonstrations.',
  },
  nature: {
    id: 'nature',
    label: 'Nature and Animals',
    description: 'Animal behaviour and natural wonders.',
    visualDirection:
      'Natural habitats, animal behaviour close-ups, ecosystem connections, and wonder-driven nature storytelling.',
  },
  mathematics: {
    id: 'mathematics',
    label: 'Mathematics',
    description: 'Simple visual math ideas and patterns.',
    visualDirection:
      'Clear visual patterns, number transformations, geometric demos, and everyday math made concrete on screen.',
  },
  human_body: {
    id: 'human_body',
    label: 'Human Body',
    description: 'Anatomy and biological processes.',
    visualDirection:
      'Internal body visualizations, anatomical animations, biological processes, and journeys through the human body.',
  },
  general_knowledge: {
    id: 'general_knowledge',
    label: 'General Knowledge',
    description: 'Curious facts across everyday subjects.',
    visualDirection:
      'Curious facts, surprising comparisons, simple visual metaphors, and memorable takeaways that stick.',
  },
};

export function isStudioContentType(value: unknown): value is StudioContentType {
  return typeof value === 'string' && (STUDIO_CONTENT_TYPES as readonly string[]).includes(value);
}

export function parseStudioContentType(raw: unknown): StudioContentType {
  return isStudioContentType(raw) ? raw : DEFAULT_STUDIO_CONTENT_TYPE;
}

export function isStudioFunnyStyle(value: unknown): value is StudioFunnyStyle {
  return typeof value === 'string' && (STUDIO_FUNNY_STYLES as readonly string[]).includes(value);
}

export function parseStudioFunnyStyle(raw: unknown): StudioFunnyStyle {
  return isStudioFunnyStyle(raw) ? raw : DEFAULT_STUDIO_FUNNY_STYLE;
}

export function isStudioEducationalNiche(value: unknown): value is StudioEducationalNiche {
  return (
    typeof value === 'string' &&
    (STUDIO_EDUCATIONAL_NICHES as readonly string[]).includes(value)
  );
}

export function parseStudioEducationalNiche(raw: unknown): StudioEducationalNiche {
  return isStudioEducationalNiche(raw) ? raw : DEFAULT_STUDIO_EDUCATIONAL_NICHE;
}

export function listStudioFunnyStyles(): StudioFunnyStyleMeta[] {
  return STUDIO_FUNNY_STYLES.map((id) => STUDIO_FUNNY_STYLE_META[id]);
}

export const STUDIO_EDUCATIONAL_PRESENTATION_META: Record<
  StudioEducationalPresentationStyle,
  StudioEducationalPresentationMeta
> = {
  documentary: {
    id: 'documentary',
    label: 'Documentary-style',
    description: 'Clear, cinematic, authoritative educational presentation.',
  },
  storytelling: {
    id: 'storytelling',
    label: 'Storytelling-style',
    description: 'Explain through a compelling story with a meaningful ending.',
  },
  experiment: {
    id: 'experiment',
    label: 'Experiment-style',
    description: 'Show a demonstration, explain why it happens, reveal the result.',
  },
  mystery: {
    id: 'mystery',
    label: 'Mystery-style',
    description: 'Open with a question and reveal the explanation gradually.',
  },
  funny_explanation: {
    id: 'funny_explanation',
    label: 'Funny explanation',
    description: 'Use humour to teach without sacrificing factual accuracy.',
  },
  adventure: {
    id: 'adventure',
    label: 'Adventure-style',
    description: 'Learn through exploration, discovery, and travel through environments.',
  },
};

export function listStudioEducationalNiches(): StudioEducationalNicheMeta[] {
  return STUDIO_EDUCATIONAL_NICHES.map((id) => STUDIO_EDUCATIONAL_NICHE_META[id]);
}

export function listStudioEducationalPresentationStyles(): StudioEducationalPresentationMeta[] {
  return STUDIO_EDUCATIONAL_PRESENTATION_STYLES.map(
    (id) => STUDIO_EDUCATIONAL_PRESENTATION_META[id],
  );
}

export function getStudioFunnyStyle(id?: string | null): StudioFunnyStyleMeta {
  return STUDIO_FUNNY_STYLE_META[parseStudioFunnyStyle(id)];
}

export function getStudioEducationalNiche(id?: string | null): StudioEducationalNicheMeta {
  return STUDIO_EDUCATIONAL_NICHE_META[parseStudioEducationalNiche(id)];
}

export function isStudioEducationalPresentationStyle(
  value: unknown,
): value is StudioEducationalPresentationStyle {
  return (
    typeof value === 'string' &&
    (STUDIO_EDUCATIONAL_PRESENTATION_STYLES as readonly string[]).includes(value)
  );
}

export function parseStudioEducationalPresentationStyle(
  raw: unknown,
): StudioEducationalPresentationStyle {
  return isStudioEducationalPresentationStyle(raw)
    ? raw
    : DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE;
}

export function getStudioEducationalPresentationStyle(
  id?: string | null,
): StudioEducationalPresentationMeta {
  return STUDIO_EDUCATIONAL_PRESENTATION_META[parseStudioEducationalPresentationStyle(id)];
}
