/**
 * Studio cast registry — shared by Pictures (and later Short Videos).
 * Only Bobo is active today; structure supports adding more characters later.
 */

export type StudioCharacterId = 'bobo';

export type StudioCharacter = {
  id: StudioCharacterId;
  name: string;
  species: string;
  fur: string;
  clothing: string;
  personality: string[];
  appearance: string;
  visualLock: string;
  comedyStyle: string;
  brandNote: string;
};

export const STUDIO_CHARACTERS: Record<StudioCharacterId, StudioCharacter> = {
  bobo: {
    id: 'bobo',
    name: 'Bobo',
    species: 'Monkey',
    fur: 'Brown',
    clothing: 'Yellow hoodie and blue trousers',
    personality: ['playful', 'cheeky', 'stubborn', 'mischievous', 'funny'],
    appearance:
      'Young, cute, brown monkey with expressive eyes, highly expressive facial features, funny body language, exaggerated cartoon expressions, high-quality polished 3D animated character design',
    visualLock:
      'Bobo — young cute brown monkey, yellow hoodie, blue trousers, expressive eyes, exaggerated cartoon facial expressions, playful cheeky mischievous personality, polished cinematic 3D animated character. NEVER change fur colour, clothing, age appearance, or overall identity.',
    comedyStyle:
      'Relatable everyday comedy, funny misunderstandings, mischievous behaviour, ridiculous excuses, unexpected situations, strong visual punchlines',
    brandNote:
      'Consistent Bobo comedy brand. Bobo is always the main character. Supporting characters may appear only when needed for the joke.',
  },
};

export const DEFAULT_STUDIO_CHARACTER_ID: StudioCharacterId = 'bobo';

export function getStudioCharacter(id?: string | null): StudioCharacter {
  if (id && id in STUDIO_CHARACTERS) {
    return STUDIO_CHARACTERS[id as StudioCharacterId];
  }
  return STUDIO_CHARACTERS[DEFAULT_STUDIO_CHARACTER_ID];
}

export function listStudioCharacters(): StudioCharacter[] {
  return Object.values(STUDIO_CHARACTERS);
}

/** Locked visual brief for creative/system prompts (not sent alone to Grok). */
export function buildCharacterVisualBrief(character: StudioCharacter): string {
  return [
    `MAIN CHARACTER (mandatory): ${character.name}.`,
    `Species: ${character.species}. Fur: ${character.fur}. Clothing: ${character.clothing}.`,
    `Look: ${character.appearance}.`,
    `Identity lock: ${character.visualLock}`,
    `Personality: ${character.personality.join(', ')}.`,
    `Comedy niche: ${character.comedyStyle}.`,
    character.brandNote,
  ].join(' ');
}
