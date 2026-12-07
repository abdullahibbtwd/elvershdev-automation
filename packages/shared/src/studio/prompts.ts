import {
  buildSelectedCharactersBrief,
  getStudioCharacter,
  getStudioCharacters,
  type StudioCharacter,
} from './characters';
import {
  parseStudioContentType,
  type StudioContentType,
  type StudioEducationalNiche,
  type StudioEducationalPresentationStyle,
  type StudioFunnyStyle,
} from './content-types';
import {
  buildEducationalImageCreativeDirectorSystem,
  buildEducationalImageCreativeDirectorUser,
  buildEducationalVideoCreativeDirectorSystem,
  buildEducationalVideoCreativeDirectorUser,
} from './educational-prompts';
import {
  buildFunnyImageCreativeDirectorSystem,
  buildFunnyImageCreativeDirectorUser,
  buildFunnyVideoCreativeDirectorSystem,
  buildFunnyVideoCreativeDirectorUser,
} from './funny-prompts';
import { asStudioCharacterList, studioCastLabel } from './prompt-shared';

export type StudioCreativePromptRequest = {
  contentType?: StudioContentType | string | null;
  funnyStyle?: StudioFunnyStyle | string | null;
  educationalNiche?: StudioEducationalNiche | string | null;
  presentationStyle?: StudioEducationalPresentationStyle | string | null;
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  themes?: string[];
  recentConcepts?: string[];
  durationSeconds?: number;
};

function resolveCast(input: StudioCreativePromptRequest): StudioCharacter[] {
  return asStudioCharacterList(input.characters ?? input.character);
}

/** Dispatch image creative-director system prompt by content type. */
export function buildStudioImageCreativeDirectorSystem(
  input: StudioCreativePromptRequest = {},
): string {
  const cast = resolveCast(input);
  const contentType = parseStudioContentType(input.contentType);
  if (contentType === 'educational') {
    return buildEducationalImageCreativeDirectorSystem(
      cast,
      input.educationalNiche,
      input.presentationStyle,
    );
  }
  return buildFunnyImageCreativeDirectorSystem(cast, input.funnyStyle);
}

export function buildStudioImageCreativeDirectorUser(
  input: StudioCreativePromptRequest = {},
): string {
  const cast = resolveCast(input);
  const contentType = parseStudioContentType(input.contentType);
  if (contentType === 'educational') {
    return buildEducationalImageCreativeDirectorUser({
      characters: cast,
      educationalNiche: input.educationalNiche,
      presentationStyle: input.presentationStyle,
      themes: input.themes,
      recentConcepts: input.recentConcepts,
    });
  }
  return buildFunnyImageCreativeDirectorUser({
    characters: cast,
    funnyStyle: input.funnyStyle,
    themes: input.themes,
    recentConcepts: input.recentConcepts,
  });
}

/** Dispatch video creative-director system prompt by content type. */
export function buildStudioVideoCreativeDirectorSystem(
  input: StudioCreativePromptRequest = {},
): string {
  const cast = resolveCast(input);
  const contentType = parseStudioContentType(input.contentType);
  if (contentType === 'educational') {
    return buildEducationalVideoCreativeDirectorSystem(
      cast,
      input.educationalNiche,
      input.presentationStyle,
    );
  }
  return buildFunnyVideoCreativeDirectorSystem(cast, input.funnyStyle);
}

export function buildStudioVideoCreativeDirectorUser(
  input: StudioCreativePromptRequest = {},
): string {
  const cast = resolveCast(input);
  const contentType = parseStudioContentType(input.contentType);
  if (contentType === 'educational') {
    return buildEducationalVideoCreativeDirectorUser({
      characters: cast,
      educationalNiche: input.educationalNiche,
      presentationStyle: input.presentationStyle,
      themes: input.themes,
      recentConcepts: input.recentConcepts,
      durationSeconds: input.durationSeconds,
    });
  }
  return buildFunnyVideoCreativeDirectorUser({
    characters: cast,
    funnyStyle: input.funnyStyle,
    themes: input.themes,
    recentConcepts: input.recentConcepts,
    durationSeconds: input.durationSeconds,
  });
}

/**
 * Legacy funny image system builder.
 * Defaults to funny/relatable to preserve existing callers.
 */
export function buildBoboCreativeDirectorSystem(
  character: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  funnyStyle?: StudioFunnyStyle | string | null,
): string {
  return buildFunnyImageCreativeDirectorSystem(character, funnyStyle);
}

export function buildBoboCreativeDirectorUser(input: {
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  themes?: string[];
  recentConcepts?: string[];
  funnyStyle?: StudioFunnyStyle | string | null;
}): string {
  return buildFunnyImageCreativeDirectorUser(input);
}

export function buildBoboVideoCreativeDirectorSystem(
  character: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  funnyStyle?: StudioFunnyStyle | string | null,
): string {
  return buildFunnyVideoCreativeDirectorSystem(character, funnyStyle);
}

export function buildBoboVideoCreativeDirectorUser(input: {
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  themes?: string[];
  recentConcepts?: string[];
  durationSeconds?: number;
  funnyStyle?: StudioFunnyStyle | string | null;
}): string {
  return buildFunnyVideoCreativeDirectorUser(input);
}

/** @deprecated Prefer OpenAI returning a complete grok_image_prompt. Kept for legacy callers. */
export function buildGrokImagePromptFromParts(input: {
  character?: StudioCharacter;
  characters?: StudioCharacter[];
  scenePrompt: string;
  speechBubbleText?: string | null;
}): string {
  const characters = asStudioCharacterList(input.characters ?? input.character);
  const bubble = input.speechBubbleText?.trim()
    ? ` Include a clear speech bubble with exact text: "${input.speechBubbleText.trim()}".`
    : '';
  return [
    buildSelectedCharactersBrief(characters),
    'High-quality cinematic 3D cartoon animation still. Vertical 4:5 social media frame.',
    input.scenePrompt.trim(),
    bubble,
    `No watermark. No logos. Keep ${studioCastLabel(characters)} identity consistent.`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function studioCharactersFromIds(ids?: readonly string[] | null): StudioCharacter[] {
  return getStudioCharacters(ids);
}

export {
  buildFunnyImageCreativeDirectorSystem,
  buildFunnyImageCreativeDirectorUser,
  buildFunnyVideoCreativeDirectorSystem,
  buildFunnyVideoCreativeDirectorUser,
  getFunnyStyleDirector,
} from './funny-prompts';
export {
  buildEducationalImageCreativeDirectorSystem,
  buildEducationalImageCreativeDirectorUser,
  buildEducationalVideoCreativeDirectorSystem,
  buildEducationalVideoCreativeDirectorUser,
  getEducationalNicheDirector,
  getEducationalPresentationDirector,
} from './educational-prompts';

/** Back-compat aliases used by older imports. */
export const buildBoboPromptWriterSystem = buildBoboCreativeDirectorSystem;
export const buildBoboPromptWriterUser = (input: {
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  themes?: string[];
  recentJokeSummaries?: string[];
  recentConcepts?: string[];
  funnyStyle?: StudioFunnyStyle | string | null;
}) =>
  buildBoboCreativeDirectorUser({
    character: input.character,
    characters: input.characters,
    themes: input.themes,
    recentConcepts: input.recentConcepts ?? input.recentJokeSummaries,
    funnyStyle: input.funnyStyle,
  });
