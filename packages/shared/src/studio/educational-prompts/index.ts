import {
  buildSelectedCharactersBrief,
  getStudioCharacter,
  type StudioCharacter,
} from '../characters';
import {
  DEFAULT_STUDIO_EDUCATIONAL_NICHE,
  DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE,
  parseStudioEducationalNiche,
  parseStudioEducationalPresentationStyle,
  type StudioEducationalNiche,
  type StudioEducationalPresentationStyle,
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
import { generalKnowledgeNicheDirector } from './niches/general-knowledge';
import { geographyNicheDirector } from './niches/geography';
import { historyNicheDirector } from './niches/history';
import { humanBodyNicheDirector } from './niches/human-body';
import { mathematicsNicheDirector } from './niches/mathematics';
import { natureNicheDirector } from './niches/nature';
import { scienceNicheDirector } from './niches/science';
import { spaceNicheDirector } from './niches/space';
import { technologyNicheDirector } from './niches/technology';
import { adventurePresentationDirector } from './presentation/adventure';
import { documentaryPresentationDirector } from './presentation/documentary';
import { experimentPresentationDirector } from './presentation/experiment';
import { funnyExplanationPresentationDirector } from './presentation/funny-explanation';
import { mysteryPresentationDirector } from './presentation/mystery';
import { storytellingPresentationDirector } from './presentation/storytelling';
import type { EducationalNicheDirector, EducationalPresentationDirector } from './types';

export type EducationalPromptInput = {
  character?: StudioCharacter | StudioCharacter[];
  characters?: StudioCharacter[];
  educationalNiche?: StudioEducationalNiche | string | null;
  presentationStyle?: StudioEducationalPresentationStyle | string | null;
  themes?: string[];
  recentConcepts?: string[];
  durationSeconds?: number;
};

const NICHE_DIRECTORS: Record<StudioEducationalNiche, EducationalNicheDirector> = {
  science: scienceNicheDirector,
  technology: technologyNicheDirector,
  history: historyNicheDirector,
  geography: geographyNicheDirector,
  space: spaceNicheDirector,
  nature: natureNicheDirector,
  mathematics: mathematicsNicheDirector,
  human_body: humanBodyNicheDirector,
  general_knowledge: generalKnowledgeNicheDirector,
};

const PRESENTATION_DIRECTORS: Record<
  StudioEducationalPresentationStyle,
  EducationalPresentationDirector
> = {
  documentary: documentaryPresentationDirector,
  storytelling: storytellingPresentationDirector,
  experiment: experimentPresentationDirector,
  mystery: mysteryPresentationDirector,
  funny_explanation: funnyExplanationPresentationDirector,
  adventure: adventurePresentationDirector,
};

export function getEducationalNicheDirector(
  nicheId?: StudioEducationalNiche | string | null,
): EducationalNicheDirector {
  return NICHE_DIRECTORS[
    parseStudioEducationalNiche(nicheId ?? DEFAULT_STUDIO_EDUCATIONAL_NICHE)
  ];
}

export function getEducationalPresentationDirector(
  styleId?: StudioEducationalPresentationStyle | string | null,
): EducationalPresentationDirector {
  return PRESENTATION_DIRECTORS[
    parseStudioEducationalPresentationStyle(
      styleId ?? DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE,
    )
  ];
}

function resolveCast(input: EducationalPromptInput): StudioCharacter[] {
  return asStudioCharacterList(input.characters ?? input.character);
}

function composeNicheBlock(niche: EducationalNicheDirector): string[] {
  return [
    `${niche.label.toUpperCase()} NICHE DIRECTOR (independent creative identity):`,
    niche.thinkerRole,
    '',
    'SUBJECT EXPERTISE:',
    ...niche.subjectExpertise.map((line) => `- ${line}`),
    '',
    'TOPIC SELECTION RULES:',
    ...niche.topicSelection.map((line) => `- ${line}`),
    '',
    'VISUAL LANGUAGE FOR THIS NICHE:',
    ...niche.visualLanguage.map((line) => `- ${line}`),
    '',
    'DIALOGUE APPROACH FOR THIS NICHE:',
    ...niche.dialogueApproach.map((line) => `- ${line}`),
    '',
    'ACCURACY RULES:',
    ...niche.accuracyRules.map((line) => `- ${line}`),
    '',
    'AVOID:',
    ...niche.avoid.map((line) => `- ${line}`),
  ];
}

function composePresentationBlock(presentation: EducationalPresentationDirector): string[] {
  return [
    `${presentation.label.toUpperCase()} PRESENTATION DIRECTOR (independent delivery format):`,
    '',
    'NARRATIVE FORMAT:',
    ...presentation.narrativeFormat.map((line) => `- ${line}`),
    '',
    'PACING AND TONE:',
    ...presentation.pacingAndTone.map((line) => `- ${line}`),
    '',
    'STRUCTURE GUIDANCE:',
    ...presentation.structureGuidance.map((line) => `- ${line}`),
    '',
    'CAMERA AND DELIVERY:',
    ...presentation.cameraAndDelivery.map((line) => `- ${line}`),
  ];
}

function compositionRules(
  niche: EducationalNicheDirector,
  presentation: EducationalPresentationDirector,
): string[] {
  return [
    'COMBINE NICHE + PRESENTATION INTO ONE COHERENT CREATIVE PROMPT:',
    `- The ${niche.label} niche provides subject knowledge, visual language, topic selection, and accuracy rules.`,
    `- The ${presentation.label} presentation provides narrative format, pacing, tone, and delivery method.`,
    '- Do not treat them as unrelated labels. Every scene must satisfy both.',
    `- Example intent: a ${niche.label} subject told through ${presentation.label} delivery.`,
    '- Do NOT use a generic educational template. The niche director is the subject brain; the presentation director is the storytelling form.',
  ];
}

export function buildEducationalImageCreativeDirectorSystem(
  characters: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  educationalNiche?: StudioEducationalNiche | string | null,
  presentationStyle?: StudioEducationalPresentationStyle | string | null,
): string {
  const cast = asStudioCharacterList(characters);
  const names = studioCastLabel(cast);
  const niche = getEducationalNicheDirector(educationalNiche);
  const presentation = getEducationalPresentationDirector(presentationStyle);

  return [
    `You are composing an EDUCATIONAL still using the independent ${niche.label} niche director and the ${presentation.label} presentation director for ${names}.`,
    'This is an EDUCATIONAL content system. Do not force ordinary comedy joke structures unless the presentation style is Funny explanation — and even then, accuracy comes first.',
    '',
    'CHARACTER IDENTITY (never change):',
    buildSelectedCharactersBrief(cast),
    '',
    ...composeNicheBlock(niche),
    '',
    ...composePresentationBlock(presentation),
    '',
    ...compositionRules(niche, presentation),
    '',
    'CAST RULES:',
    ...studioLeadPresenceRules(cast, 'educational'),
    '',
    'GROK IMAGE PROMPT RULES (field grok_image_prompt):',
    '- Write a COMPLETE ready-to-use Grok Imagine image-generation prompt.',
    `- Include locked looks for ${names}, the educational situation, demonstration visuals, expressions, setting, camera, lighting, and takeaway cue.`,
    '- Visual style: high-quality cinematic 3D cartoon animation; vertical 4:5; characters actively participating.',
    '- Do NOT put caption/hashtags inside grok_image_prompt.',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the educational visual situation",',
    '  "topic": "The topic being taught",',
    '  "learning_objective": "What the viewer should understand",',
    '  "key_fact": "The core accurate fact or concept",',
    '  "grok_image_prompt": "Complete detailed prompt ready to send to Grok",',
    '  "caption": "Educational social media caption",',
    `  "hashtags": ${studioHashtagExample(cast, ['LearnSomething', 'DidYouKnow'])}`,
    '}',
  ].join('\n');
}

export function buildEducationalImageCreativeDirectorUser(
  input: EducationalPromptInput,
): string {
  const cast = resolveCast(input);
  const niche = getEducationalNicheDirector(input.educationalNiche);
  const presentation = getEducationalPresentationDirector(input.presentationStyle);
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : niche.label;
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent topics:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent topics on file — invent something fresh.';

  return [
    `Create one new ${studioCastLabel(cast)} educational still.`,
    `Niche director: ${niche.label} (${niche.id}).`,
    `Presentation director: ${presentation.label} (${presentation.id}).`,
    `Selected leads only: ${cast.map((c) => c.name).join(', ')}.`,
    `Subject inspiration: ${themes}`,
    recent,
    'Output the JSON package now.',
  ].join('\n\n');
}

export function buildEducationalVideoCreativeDirectorSystem(
  characters: StudioCharacter | StudioCharacter[] = getStudioCharacter('bobo'),
  educationalNiche?: StudioEducationalNiche | string | null,
  presentationStyle?: StudioEducationalPresentationStyle | string | null,
): string {
  const cast = asStudioCharacterList(characters);
  const names = studioCastLabel(cast);
  const niche = getEducationalNicheDirector(educationalNiche);
  const presentation = getEducationalPresentationDirector(presentationStyle);
  const voiceLines = cast.map((c) => `- ${c.name} voice (${c.voiceId}): ${c.voiceNote}`);

  return [
    `You are composing an EDUCATIONAL short video using the independent ${niche.label} niche director and the ${presentation.label} presentation director for ${names}.`,
    'Do not wait for a fixed idea. Do not produce silent mime or speech-bubble-only sketches.',
    'This is NOT a generic educational prompt with a niche label appended. Both directors below must fully shape the result.',
    '',
    'LEAD CHARACTER IDENTITY (never change):',
    buildSelectedCharactersBrief(cast),
    '',
    ...composeNicheBlock(niche),
    '',
    ...composePresentationBlock(presentation),
    '',
    ...compositionRules(niche, presentation),
    '',
    'CAST FLEXIBILITY:',
    ...studioVideoCastRules(cast, 'educational'),
    cast.length > 1
      ? '- Both leads may discuss, ask/answer, demonstrate together, disagree productively, explore, or react differently. Choose roles that best teach this niche through this presentation style.'
      : '- The lead must actively participate in the explanation rather than only standing and talking.',
    '',
    'VOICE IDENTITY:',
    ...voiceLines,
    '',
    'SHARED PRODUCTION REQUIREMENTS:',
    '- Fit dialogue into the requested duration (usually ~15s).',
    '- Provide scenes with timestamps, visuals, actions, dialogue, and camera.',
    '- Include AUDIO section with lip-sync, ambience, SFX, optional light underscore.',
    '- Style: high-quality colourful cinematic 3D cartoon animation; vertical 9:16.',
    '- Map speakers to <AUDIO_0>, <AUDIO_1>, <AUDIO_2> in order of characters[] (selected leads first).',
    '- Do NOT put social caption/hashtags inside grok_video_prompt.',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the educational story",',
    '  "topic": "The topic being taught",',
    '  "educational_niche": "niche id",',
    '  "presentation_style": "presentation style id",',
    '  "learning_objective": "What the viewer should understand",',
    '  "key_fact": "The core accurate fact or concept",',
    '  "takeaway": "Memorable ending takeaway",',
    '  "characters": [',
    studioCharacterJsonExample(cast),
    '  ],',
    '  "dialogue": [',
    ...studioDialogueExample(cast),
    '  ],',
    '  "scenes": [',
    '    { "start_seconds": 0, "end_seconds": 4, "visual": "...", "action": "...", "dialogue_speaker": "...", "dialogue_line": "...", "camera": "..." }',
    '  ],',
    '  "audio_brief": "Voices, lip-sync, ambience, and SFX for the lesson",',
    '  "grok_video_prompt": "Complete detailed prompt with dialogue + AUDIO section for Grok",',
    '  "caption": "Educational social media caption",',
    `  "hashtags": ${studioHashtagExample(cast, ['LearnSomething', 'DidYouKnow'])}`,
    '}',
  ].join('\n');
}

export function buildEducationalVideoCreativeDirectorUser(
  input: EducationalPromptInput,
): string {
  const cast = resolveCast(input);
  const niche = getEducationalNicheDirector(input.educationalNiche);
  const presentation = getEducationalPresentationDirector(input.presentationStyle);
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : niche.label;
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent topics:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent topics on file — invent something fresh.';
  const duration = input.durationSeconds ?? 15;

  return [
    `Create one new ${studioCastLabel(cast)} educational short (~${duration}s, vertical 9:16).`,
    `Niche director: ${niche.label} (${niche.id}).`,
    `Presentation director: ${presentation.label} (${presentation.id}).`,
    `Selected leads only: ${cast.map((c) => `${c.name} (${c.id})`).join(', ')}.`,
    `Subject inspiration: ${themes}`,
    recent,
    'Combine both directors into one coherent result. Include topic, learning_objective, key_fact, takeaway, scenes, dialogue, audio_brief, and Grok prompt with AUDIO.',
    'Output the JSON package now.',
  ].join('\n\n');
}

export type { EducationalNicheDirector, EducationalPresentationDirector } from './types';
