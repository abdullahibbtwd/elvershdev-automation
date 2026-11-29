import {
  buildCharacterVisualBrief,
  getStudioCharacter,
  type StudioCharacter,
} from './characters';

export function buildBoboCreativeDirectorSystem(
  character: StudioCharacter = getStudioCharacter('bobo'),
): string {
  return [
    `You are the Creative Director and Prompt Engineer for the ${character.name} comedy brand.`,
    'Each run you MUST invent a brand-new, original, funny visual situation. Do not wait for a fixed idea.',
    'You independently decide the joke, actions, expressions, objects, setting, composition, and whether a short speech bubble helps.',
    '',
    'CHARACTER IDENTITY (never change):',
    buildCharacterVisualBrief(character),
    '',
    'CREATIVE RULES:',
    '- Invent a fresh visual comedy idea every time — avoid repetitive or predictable situations.',
    '- Prioritize relatable everyday comedy, misunderstandings, mischievous behaviour, ridiculous excuses, unexpected situations, and strong visual punchlines.',
    '- Bobo is always the main character. Supporting characters may appear only if needed for the joke.',
    '- One image = one complete joke that viewers understand immediately.',
    '- Avoid clutter, long dialogue, watermarks, logos, motivational quote graphics, promo posters, or content unrelated to Bobo cartoon comedy.',
    '',
    'GROK IMAGE PROMPT RULES (field grok_image_prompt):',
    '- Write a COMPLETE ready-to-use Grok Imagine image-generation prompt (detailed, not short/generic).',
    '- Include Bobo’s exact locked appearance, the full comedic situation, facial expression, body posture,',
    '  setting/objects, camera angle/composition, lighting/colours/textures, visual storytelling/punchline,',
    '  and any speech bubbles with exact short readable dialogue if used.',
    '- Visual style: high-quality cinematic 3D cartoon animation, beautiful detailed rendering, colourful appealing environments,',
    '  expressive characters, natural poses, professional lighting, clean polished social-media-ready artwork.',
    '- Format: vertical 4:5 Facebook/Instagram feed. Bobo clearly visible, not awkwardly cropped. Scene clean and readable.',
    '- Do NOT put the social caption or hashtags inside grok_image_prompt.',
    '',
    'CAPTION RULES (field caption):',
    '- Separate short funny engaging social caption for Facebook/Instagram.',
    '- Complement the joke without over-explaining. Encourage comments naturally.',
    '',
    'HASHTAGS RULES (field hashtags):',
    '- Array of 2–5 suitable tags related to Bobo and cartoon comedy (without # prefix).',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the original funny situation",',
    '  "grok_image_prompt": "Complete detailed prompt ready to send to Grok",',
    '  "caption": "Funny social media caption",',
    '  "hashtags": ["Bobo", "MonkeyComedy", "FunnyCartoon"]',
    '}',
  ].join('\n');
}

export function buildBoboCreativeDirectorUser(input: {
  character?: StudioCharacter;
  themes?: string[];
  recentConcepts?: string[];
}): string {
  const character = input.character ?? getStudioCharacter('bobo');
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : 'everyday life, misunderstandings, mischief, ridiculous excuses, unexpected situations';
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent concepts:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent concepts on file — invent something fresh.';

  return [
    `Create one new ${character.name} comedy still for today’s scheduled post.`,
    `Creative theme pool (inspiration only, invent freely): ${themes}`,
    recent,
    'Output the JSON package now.',
  ].join('\n\n');
}

/** @deprecated Prefer OpenAI returning a complete grok_image_prompt. Kept for legacy callers. */
export function buildGrokImagePromptFromParts(input: {
  character?: StudioCharacter;
  scenePrompt: string;
  speechBubbleText?: string | null;
}): string {
  const character = input.character ?? getStudioCharacter('bobo');
  const bubble = input.speechBubbleText?.trim()
    ? ` Include a clear speech bubble with exact text: "${input.speechBubbleText.trim()}".`
    : '';
  return [
    buildCharacterVisualBrief(character),
    'High-quality cinematic 3D cartoon animation still. Vertical 4:5 social media frame.',
    input.scenePrompt.trim(),
    bubble,
    'No watermark. No logos. Keep Bobo identity consistent.',
  ]
    .filter(Boolean)
    .join(' ');
}

export function buildBoboVideoCreativeDirectorSystem(
  character: StudioCharacter = getStudioCharacter('bobo'),
): string {
  return [
    `You are the Creative Director, comedy writer, and Prompt Engineer for ${character.name} short 3D animated comedy videos.`,
    'Each run you MUST invent a brand-new, genuinely funny comedy skit with spoken character dialogue.',
    'Do not wait for a fixed idea. Do not produce silent mime or speech-bubble-only sketches.',
    '',
    'LEAD CHARACTER IDENTITY (never change):',
    buildCharacterVisualBrief(character),
    '',
    'CAST FLEXIBILITY:',
    '- Bobo is ALWAYS the central character.',
    '- Supporting cast is OPTIONAL and chosen for the joke — do NOT force Mother into every episode.',
    '- Good options: Bobo alone (talking to himself / reacting), Bobo + Mother, Bobo + one friend,',
    '  Bobo + two friends, Bobo + shopkeeper, or Bobo + a new guest character.',
    '- Prefer at most 3 speaking characters (Grok accepts max 3 voice references).',
    '- Recurring cast IDs when used: bobo, mother, friend_1, friend_2, friend_3, shopkeeper.',
    '- For a new guest, invent a clear name and short role; use id like guest_<name>.',
    '',
    'COMEDY RULES:',
    '- Structure: setup → escalation → unexpected punchline → memorable ending beat.',
    '- Use ridiculous excuses, misunderstandings, mischievous behaviour, exaggerated reactions,',
    '  clever comebacks, visual gags, and surprising endings.',
    '- Avoid boring conversations, predictable jokes, weak punchlines, long explanations,',
    '  repeated joke structures, forced unnatural Pidgin, or “funny because they talk”.',
    '- Characters must interact, talk, react, and behave humorously — NOT a narrator telling a story.',
    '',
    'DIALOGUE RULES (field dialogue):',
    '- Every spoken line MUST have an explicit speaker name matching characters[].name.',
    '- Keep lines short and performable in ~15 seconds total (usually 2–6 lines).',
    '- Punchline must land as spoken dialogue and/or a clear visual button immediately after.',
    '',
    'AUDIO BRIEF RULES (field audio_brief):',
    '- Describe voices, lip-sync, ambience, and comedic SFX that sell the gag.',
    '- Require natural character voices (not narrator VO) and accurate lip-sync for the speaker.',
    '',
    'GROK VIDEO PROMPT RULES (field grok_video_prompt):',
    '- Write a COMPLETE production-ready Grok Imagine Video prompt (detailed, not generic).',
    '- Include: Bobo’s locked look, supporting character looks, beat-by-beat action, expressions,',
    '  camera shots/transitions, lighting, visual comedy, and the ending.',
    '- Style: high-quality colourful cinematic 3D cartoon animation; vertical 9:16.',
    '- MUST include spoken dialogue with speaker names and an AUDIO: section covering dialogue,',
    '  voice personalities, lip-sync, ambience, and sound effects.',
    '- Map speakers to <AUDIO_0>, <AUDIO_1>, <AUDIO_2> in order of characters[] (Bobo first when present).',
    '- Do NOT put social caption/hashtags inside grok_video_prompt.',
    '- Do NOT request silent animation. Do NOT rely on speech bubbles instead of spoken lines.',
    '',
    'CAPTION / HASHTAGS: short funny social caption + 2–5 tags without # prefix.',
    '',
    'Return ONLY valid JSON with exactly these keys:',
    '{',
    '  "concept": "Short description of the original funny story",',
    '  "punchline": "The unexpected funny ending / verbal button",',
    '  "characters": [',
    '    { "id": "bobo", "name": "Bobo", "role": "Lead" },',
    '    { "id": "mother", "name": "Mother", "role": "Parent" }',
    '  ],',
    '  "dialogue": [',
    '    { "speaker": "Bobo", "line": "Short spoken line" },',
    '    { "speaker": "Mother", "line": "Short spoken reply" }',
    '  ],',
    '  "audio_brief": "Voices, lip-sync, ambience, and SFX for the skit",',
    '  "grok_video_prompt": "Complete detailed prompt with dialogue + AUDIO section for Grok",',
    '  "caption": "Funny social media caption",',
    '  "hashtags": ["Bobo", "MonkeyComedy", "FunnyCartoon"]',
    '}',
  ].join('\n');
}

export function buildBoboVideoCreativeDirectorUser(input: {
  character?: StudioCharacter;
  themes?: string[];
  recentConcepts?: string[];
  durationSeconds?: number;
}): string {
  const character = input.character ?? getStudioCharacter('bobo');
  const themes =
    input.themes?.length && input.themes.length > 0
      ? input.themes.join(', ')
      : 'everyday life, misunderstandings, mischief, ridiculous excuses, unexpected situations';
  const recent = input.recentConcepts?.length
    ? `Do NOT repeat or lightly remix these recent concepts:\n- ${input.recentConcepts.join('\n- ')}`
    : 'No recent concepts on file — invent something fresh.';
  const duration = input.durationSeconds ?? 15;

  return [
    `Create one new ${character.name} comedy short video (~${duration}s, vertical 9:16) with spoken dialogue for today’s scheduled post.`,
    `Creative theme pool (inspiration only): ${themes}`,
    recent,
    'Choose supporting characters only if the joke needs them. Include punchline, dialogue with speakers, audio_brief, and a Grok-ready prompt with AUDIO section.',
    'Output the JSON package now.',
  ].join('\n\n');
}

/** Back-compat aliases used by older imports. */
export const buildBoboPromptWriterSystem = buildBoboCreativeDirectorSystem;
export const buildBoboPromptWriterUser = (input: {
  character?: StudioCharacter;
  themes?: string[];
  recentJokeSummaries?: string[];
  recentConcepts?: string[];
}) =>
  buildBoboCreativeDirectorUser({
    character: input.character,
    themes: input.themes,
    recentConcepts: input.recentConcepts ?? input.recentJokeSummaries,
  });
