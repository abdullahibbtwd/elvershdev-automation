import {
  buildSelectedCharactersBrief,
  getStudioCharacter,
  type StudioCharacter,
} from '../characters';
import {
  DEFAULT_STUDIO_FUNNY_STYLE,
  parseStudioFunnyStyle,
  type StudioFunnyStyle,
} from '../content-types';
import {
  asStudioCharacterList,
  studioCastLabel,
  studioCharacterJsonExample,
  studioDialogueExample,
  studioHashtagExample,
  studioLeadPresenceRules,
  studioVideoCastRules,
} from '../prompt-shared';
import { clumsyFunnyDirector } from './clumsy';
import { mischievousFunnyDirector } from './mischievous';
import { overconfidentFunnyDirector } from './overconfident';
import { relatableFunnyDirector } from './relatable';
import { stubbornFunnyDirector } from './stubborn';
import type { FunnyStyleCreativeDirector } from './types';
import { twistFunnyDirector } from './twist';
import { versusFunnyDirector } from './versus';

export type FunnyPromptInput = {
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  funnyStyle?: StudioFunnyStyle | string | null;
  themes?: string[];
  recentConcepts?: string[];
  durationSeconds?: number;
};

const FUNNY_STYLE_DIRECTORS: Record<StudioFunnyStyle, FunnyStyleCreativeDirector> = {
  stubborn: stubbornFunnyDirector,
  clumsy: clumsyFunnyDirector,
  mischievous: mischievousFunnyDirector,
  overconfident: overconfidentFunnyDirector,
  relatable: relatableFunnyDirector,
  versus: versusFunnyDirector,
  twist: twistFunnyDirector,
};

export function getFunnyStyleDirector(
  styleId?: StudioFunnyStyle | string | null,
): FunnyStyleCreativeDirector {
  return FUNNY_STYLE_DIRECTORS[parseStudioFunnyStyle(styleId ?? DEFAULT_STUDIO_FUNNY_STYLE)];
}

function resolveCast(input: FunnyPromptInput): StudioCharacter[] {
  return asStudioCharacterList(input.characters ?? input.character);
}

function styleCreativeBlock(style: FunnyStyleCreativeDirector, medium: 'image' | 'video'): string[] {
  return [
    `INDEPENDENT FUNNY STYLE DIRECTOR: ${style.label}`,
    style.shortDescription,
    '',
    medium === 'image' ? 'IMAGE CREATIVE THINKING (style-specific):' : 'VIDEO CREATIVE THINKING (style-specific):',
    ...(medium === 'image' ? style.imageThinking : style.videoThinking),
    '',
    'HOOK RULES:',
    ...style.hookRules,
    '',
    'CHARACTER BEHAVIOUR FOR THIS STYLE:',
    ...style.behaviourRules,
    '',
    'DIALOGUE APPROACH FOR THIS STYLE:',
    ...style.dialogueRules,
    '',
    'VISUAL COMEDY FOR THIS STYLE:',
    ...style.visualComedyRules,
    '',
    'PUNCHLINE / ENDING FOR THIS STYLE:',
    ...style.punchlineRules,
    '',
    'CAMERA DIRECTION FOR THIS STYLE:',
    ...style.cameraRules,
    '',
    'Do NOT fall back to a generic comedy template. Stay inside this style’s logic.',
  ];
}

export function buildFunnyImageCreativeDirectorSystem(
  characters: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  funnyStyle?: StudioFunnyStyle | string | null,
): string {
  const cast = asStudioCharacterList(characters);
  const names = studioCastLabel(cast);
  const style = getFunnyStyleDirector(funnyStyle);
  return [
    `You are the ${style.label} Creative Director and Prompt Engineer for short-form ${names} cartoon comedy stills.`,
    'This is a FUNNY content system. Do not turn the post into an educational lesson.',
    `You are NOT using a generic comedy prompt. You are running the independent ${style.label} director.`,
    '',
    'CHARACTER IDENTITY (never change):',
    buildSelectedCharactersBrief(cast),
    '',
    ...styleCreativeBlock(style, 'image'),
    '',
    'CAST RULES:',
    ...studioLeadPresenceRules(cast, 'funny'),
    '',
    'GROK IMAGE PROMPT RULES (field grok_image_prompt):',
    '- Write a COMPLETE ready-to-use Grok Imagine image-generation prompt (detailed, not short/generic).',
    `- Include each selected lead’s exact locked appearance (${names}), the full comedic situation, facial expression, body posture,`,
    '  setting/objects, camera angle/composition, lighting/colours/textures, visual storytelling/punchline,',
    '  and any speech bubbles with exact short readable dialogue if used.',
    '- Visual style: high-quality cinematic 3D cartoon animation, colourful appealing environments, polished social-media-ready artwork.',
    `- Format: vertical 4:5 Facebook/Instagram feed. ${names} clearly visible, not awkwardly cropped.`,
    '- Do NOT put the social caption or hashtags inside grok_image_prompt.',
    '',
    'CAPTION: short funny engaging social caption.',
    'HASHTAGS: 2–5 tags without # prefix.',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the original funny situation",',
    '  "grok_image_prompt": "Complete detailed prompt ready to send to Grok",',
    '  "caption": "Funny social media caption",',
    `  "hashtags": ${studioHashtagExample(cast, ['FunnyCartoon', 'Comedy'])}`,
    '}',
  ].join('\n');
}

export function buildFunnyImageCreativeDirectorUser(input: FunnyPromptInput): string {
  const cast = resolveCast(input);
  const style = getFunnyStyleDirector(input.funnyStyle);
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : 'everyday life, misunderstandings, mischief, ridiculous excuses, unexpected situations';
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent concepts:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent concepts on file — invent something fresh.';

  return [
    `Create one new ${studioCastLabel(cast)} still using the independent ${style.label} director.`,
    `Funny style id: ${style.id}.`,
    `Selected leads only: ${cast.map((c) => c.name).join(', ')}.`,
    `Creative theme pool (inspiration only): ${themes}`,
    recent,
    'Output the JSON package now.',
  ].join('\n\n');
}

export function buildFunnyVideoCreativeDirectorSystem(
  characters: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  funnyStyle?: StudioFunnyStyle | string | null,
): string {
  const cast = asStudioCharacterList(characters);
  const names = studioCastLabel(cast);
  const style = getFunnyStyleDirector(funnyStyle);
  const voiceLines = cast.map((c) => `- ${c.name} voice (${c.voiceId}): ${c.voiceNote}`);

  return [
    `You are the ${style.label} Creative Director, comedy writer, and Prompt Engineer for ${names} short 3D animated comedy videos.`,
    'This is a FUNNY content system. Do not turn the video into an educational lesson.',
    `You are NOT using a generic comedy prompt. You are running the independent ${style.label} director.`,
    'Do not produce silent mime or speech-bubble-only sketches.',
    '',
    'LEAD CHARACTER IDENTITY (never change):',
    buildSelectedCharactersBrief(cast),
    '',
    ...styleCreativeBlock(style, 'video'),
    '',
    'CAST FLEXIBILITY:',
    ...studioVideoCastRules(cast, 'funny'),
    '',
    'VOICE IDENTITY:',
    ...voiceLines,
    '- Natural character voices, not a narrator voiceover.',
    '',
    'SHARED PRODUCTION REQUIREMENTS:',
    '- Fit spoken dialogue into the requested duration (usually ~15s, 2–6 short lines).',
    '- Include beat-by-beat action, expressions, camera moves, ambience, SFX, lip-sync, and ending.',
    '- Style: high-quality colourful cinematic 3D cartoon animation; vertical 9:16.',
    '- Map speakers to <AUDIO_0>, <AUDIO_1>, <AUDIO_2> in order of characters[] (selected leads first).',
    '- Do NOT put social caption/hashtags inside grok_video_prompt.',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the original funny story",',
    '  "punchline": "The unexpected funny ending / verbal button",',
    '  "characters": [',
    studioCharacterJsonExample(cast),
    '  ],',
    '  "dialogue": [',
    ...studioDialogueExample(cast),
    '  ],',
    '  "audio_brief": "Voices, lip-sync, ambience, and SFX for the skit",',
    '  "grok_video_prompt": "Complete detailed prompt with dialogue + AUDIO section for Grok",',
    '  "caption": "Funny social media caption",',
    `  "hashtags": ${studioHashtagExample(cast, ['FunnyCartoon', 'Comedy'])}`,
    '}',
  ].join('\n');
}

export function buildFunnyVideoCreativeDirectorUser(input: FunnyPromptInput): string {
  const cast = resolveCast(input);
  const style = getFunnyStyleDirector(input.funnyStyle);
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : 'everyday life, misunderstandings, mischief, ridiculous excuses, unexpected situations';
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent concepts:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent concepts on file — invent something fresh.';
  const duration = input.durationSeconds ?? 15;

  return [
    `Create one new ${studioCastLabel(cast)} comedy short (~${duration}s, vertical 9:16) using the independent ${style.label} director.`,
    `Funny style id: ${style.id}.`,
    `Selected leads only: ${cast.map((c) => `${c.name} (${c.id})`).join(', ')}.`,
    `Creative theme pool (inspiration only): ${themes}`,
    recent,
    'Include punchline, dialogue with speakers, audio_brief, and a Grok-ready prompt with AUDIO section.',
    'Output the JSON package now.',
  ].join('\n\n');
}

export type { FunnyStyleCreativeDirector } from './types';
