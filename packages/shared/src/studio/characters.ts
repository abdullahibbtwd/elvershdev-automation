/**
 * Studio lead registry — identity only.
 * Characters decide WHO appears. Content types decide WHAT is created.
 * Bobo stays the default. Kiko is a second locked lead.
 * Users may select Bobo, Kiko, or both — never an automatic swap.
 */

export const STUDIO_CHARACTER_IDS = ['bobo', 'kiko'] as const;

export type StudioCharacterId = (typeof STUDIO_CHARACTER_IDS)[number];

export type StudioCharacter = {
  id: StudioCharacterId;
  name: string;
  species: string;
  fur: string;
  clothing: string;
  personality: string[];
  appearance: string;
  visualLock: string;
  /** Identity / brand note — never a content-type directive. */
  identityNote: string;
  /** Creative voice name written into prompts and shown in settings. */
  voiceId: string;
  voiceNote: string;
  /**
   * grok-imagine-video reference_audios preset.
   * Unknown ids are rejected by xAI. "nova" is the creative name for Kiko;
   * the preset actually sent on the full-model path is stored here.
   */
  xaiVoiceId: string;
  portraitUrl: string;
};

export const STUDIO_CHARACTERS: Record<StudioCharacterId, StudioCharacter> = {
  bobo: {
    id: 'bobo',
    name: 'Bobo',
    species: 'Monkey',
    fur: 'Brown',
    clothing: 'Yellow hoodie and blue trousers',
    personality: ['playful', 'cheeky', 'stubborn', 'mischievous', 'expressive'],
    appearance:
      'Young, cute, brown monkey with expressive eyes, highly expressive facial features, energetic body language, exaggerated cartoon expressions, high-quality polished 3D animated character design',
    visualLock:
      'Bobo — young cute brown monkey, yellow hoodie, blue trousers, expressive eyes, exaggerated cartoon facial expressions, playful cheeky mischievous personality, polished cinematic 3D animated character. NEVER change fur colour, clothing, age appearance, or overall identity.',
    identityNote:
      'Bobo is a locked lead. Do not replace Bobo with another character unless that character was also selected. Personality may influence performance, but never override the selected content type.',
    voiceId: 'sirius',
    voiceNote: 'Quick-witted, clever, playful young delivery.',
    xaiVoiceId: 'sirius',
    portraitUrl: '/characters/bobo.jpg',
  },
  kiko: {
    id: 'kiko',
    name: 'Kiko',
    species: 'Young orange fox',
    fur: 'Orange',
    clothing: 'Teal-blue hoodie and cream-coloured sneakers',
    personality: [
      'clever',
      'curious',
      'confident',
      'witty',
      'slightly sarcastic but friendly',
    ],
    appearance:
      'Small cute orange fox with large expressive amber eyes, a small fox nose, distinctive fox ears, teal-blue hoodie, cream-coloured sneakers, cute polished high-quality 3D animated appearance, consistent body proportions and facial features',
    visualLock:
      'Kiko — small cute orange fox, teal-blue hoodie, cream-coloured sneakers, large expressive amber eyes, small fox nose, distinctive fox ears, consistent body proportions and facial features, polished cinematic 3D animated character. NEVER change face, species, clothing, colours, or proportions.',
    identityNote:
      'Kiko is an independent locked lead who can appear alone or alongside Bobo. Never automatically replace Bobo with Kiko. Personality may influence performance, but never override the selected content type.',
    voiceId: 'nova',
    voiceNote: 'Clear, youthful, energetic delivery. Friendly and intelligent tone.',
    xaiVoiceId: 'eve',
    portraitUrl: '/characters/kiko.jpg',
  },
};

export const DEFAULT_STUDIO_CHARACTER_ID: StudioCharacterId = 'bobo';

const LEAD_ORDER: StudioCharacterId[] = ['bobo', 'kiko'];

export function isStudioCharacterId(id: string): id is StudioCharacterId {
  return (STUDIO_CHARACTER_IDS as readonly string[]).includes(id);
}

export function getStudioCharacter(id?: string | null): StudioCharacter {
  if (id && isStudioCharacterId(id)) {
    return STUDIO_CHARACTERS[id];
  }
  return STUDIO_CHARACTERS[DEFAULT_STUDIO_CHARACTER_ID];
}

export function listStudioCharacters(): StudioCharacter[] {
  return LEAD_ORDER.map((id) => STUDIO_CHARACTERS[id]);
}

/**
 * Resolve a user selection. Empty or unknown input stays on Bobo.
 * Bobo is never swapped for Kiko unless Kiko was explicitly selected.
 * Both may be selected. Order is stable: Bobo then Kiko.
 */
export function parseStudioCharacterIds(
  raw: unknown,
  legacyId?: unknown,
): StudioCharacterId[] {
  const fromList = Array.isArray(raw)
    ? raw.filter((id): id is StudioCharacterId => typeof id === 'string' && isStudioCharacterId(id))
    : [];
  const unique = [...new Set(fromList)];
  if (unique.length > 0) {
    return sortStudioCharacterIds(unique).slice(0, 2);
  }
  if (typeof legacyId === 'string' && isStudioCharacterId(legacyId)) {
    return [legacyId];
  }
  return [DEFAULT_STUDIO_CHARACTER_ID];
}

export function sortStudioCharacterIds(ids: StudioCharacterId[]): StudioCharacterId[] {
  return [...ids].sort((a, b) => LEAD_ORDER.indexOf(a) - LEAD_ORDER.indexOf(b));
}

export function getStudioCharacters(ids?: readonly string[] | null): StudioCharacter[] {
  return parseStudioCharacterIds(ids).map((id) => STUDIO_CHARACTERS[id]);
}

export function formatStudioCastLabel(characters: Array<{ name: string }>): string {
  return characters.map((c) => c.name).join(' + ') || 'Bobo';
}

export function studioCharacterFileSlug(ids: readonly string[]): string {
  return parseStudioCharacterIds(ids).join('-');
}

/** Locked visual brief for creative/system prompts (not sent alone to Grok). */
export function buildCharacterVisualBrief(character: StudioCharacter): string {
  return [
    `${character.name} (id: ${character.id}).`,
    `Species: ${character.species}. Fur: ${character.fur}. Clothing: ${character.clothing}.`,
    `Look: ${character.appearance}.`,
    `Identity lock: ${character.visualLock}`,
    `Personality (performance only): ${character.personality.join(', ')}.`,
    `Voice ${character.voiceId}: ${character.voiceNote}`,
    character.identityNote,
  ].join(' ');
}

export function buildSelectedCharactersBrief(characters: StudioCharacter[]): string {
  const cast = characters.length > 0 ? characters : [getStudioCharacter('bobo')];
  if (cast.length === 1) {
    return [
      `MAIN CHARACTER (mandatory): ${cast[0]!.name}.`,
      buildCharacterVisualBrief(cast[0]!),
    ].join(' ');
  }
  return [
    'SELECTED LEADS (both mandatory — never replace one with the other):',
    ...cast.map((character, index) => `LEAD ${index + 1}: ${buildCharacterVisualBrief(character)}`),
    'When both appear, preserve each face, species, clothing, colours, and proportions independently.',
  ].join('\n');
}

/** Keep the identity lock at the start of the Grok prompt so trimming cannot drop it. */
export function prependStudioIdentityLock(prompt: string, characters: StudioCharacter[]): string {
  const cast = characters.length > 0 ? characters : [getStudioCharacter('bobo')];
  const lock = cast.map((character) => character.visualLock).join(' | ');
  return `IDENTITY LOCK (never change): ${lock}\n\n${prompt.trim()}`;
}
