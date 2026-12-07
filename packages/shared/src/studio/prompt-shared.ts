import { getStudioCharacter, type StudioCharacter } from './characters';

export function asStudioCharacterList(
  character?: StudioCharacter | StudioCharacter[] | null,
): StudioCharacter[] {
  if (Array.isArray(character)) {
    return character.length > 0 ? character : [getStudioCharacter('bobo')];
  }
  return character ? [character] : [getStudioCharacter('bobo')];
}

export function studioCastLabel(characters: StudioCharacter[]): string {
  return characters.map((c) => c.name).join(' and ');
}

export function studioLeadPresenceRules(
  characters: StudioCharacter[],
  mode: 'funny' | 'educational',
): string[] {
  const names = studioCastLabel(characters);
  if (characters.length === 1) {
    const name = characters[0]!.name;
    const other = name === 'Bobo' ? 'Kiko' : 'Bobo';
    return [
      `- ${name} is the only lead for this post.`,
      `- Do not replace ${name} with ${other}. Do not add ${other}.`,
      mode === 'funny'
        ? '- Supporting characters may appear only if needed for the joke.'
        : '- Supporting characters may appear only if needed to teach the concept.',
    ];
  }
  return [
    `- Selected leads are ${names}. Both must appear and stay recognizable.`,
    '- Never replace Bobo with Kiko. Never replace Kiko with Bobo.',
    '- Preserve each character’s face, species, clothing, colours, and proportions independently.',
    mode === 'funny'
      ? '- Supporting characters may appear only if needed for the joke.'
      : '- Both leads should participate meaningfully in the explanation or demonstration.',
  ];
}

export function studioVideoCastRules(
  characters: StudioCharacter[],
  mode: 'funny' | 'educational',
): string[] {
  const names = studioCastLabel(characters);
  const ids = characters.map((c) => c.id).join(', ');
  if (characters.length === 1) {
    const name = characters[0]!.name;
    return [
      `- ${name} is ALWAYS the central character.`,
      `- Do not replace ${name} with ${name === 'Bobo' ? 'Kiko' : 'Bobo'}.`,
      mode === 'funny'
        ? '- Supporting cast is OPTIONAL and chosen for the joke — do NOT force Mother into every episode.'
        : '- Supporting cast is OPTIONAL — keep the lesson focused on the selected lead.',
      '- Prefer at most 3 speaking characters (Grok accepts max 3 voice references).',
      `- Recurring cast IDs when used: ${ids}, mother, friend_1, friend_2, friend_3, shopkeeper.`,
      '- For a new guest, invent a clear name and short role; use id like guest_<name>.',
    ];
  }
  return [
    `- ${names} are ALWAYS the central characters. Both must speak or clearly react.`,
    '- Never replace Bobo with Kiko. Never replace Kiko with Bobo.',
    mode === 'funny'
      ? '- Supporting cast is OPTIONAL — do NOT force Mother into every episode.'
      : '- Both leads can ask, explain, demonstrate, or react — choose roles that best teach the topic.',
    '- Prefer at most 3 speaking characters (Grok accepts max 3 voice references).',
    `- Recurring cast IDs when used: ${ids}, mother, friend_1, friend_2, friend_3, shopkeeper.`,
    '- For a new guest, invent a clear name and short role; use id like guest_<name>.',
  ];
}

export function studioDialogueExample(characters: StudioCharacter[]): string[] {
  if (characters.length === 1) {
    return [`    { "speaker": "${characters[0]!.name}", "line": "Short spoken line" },`];
  }
  return characters.map(
    (character) => `    { "speaker": "${character.name}", "line": "Short spoken line" },`,
  );
}

export function studioCharacterJsonExample(characters: StudioCharacter[]): string {
  return characters
    .map((c) => `    { "id": "${c.id}", "name": "${c.name}", "role": "Lead" },`)
    .join('\n');
}

export function studioHashtagExample(
  characters: StudioCharacter[],
  tags: string[],
): string {
  return JSON.stringify([...characters.map((c) => c.name), ...tags].slice(0, 5));
}
