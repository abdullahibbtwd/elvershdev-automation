import {
  buildBoboCreativeDirectorSystem,
  buildBoboCreativeDirectorUser,
  formatCaptionWithHashtags,
  getStudioCharacter,
  parseBoboCreativePackage,
} from '@ai-video/shared';

describe('Bobo creative shared package', () => {
  const validPrompt = [
    'Cinematic 3D cartoon still, vertical 4:5. Bobo young cute brown monkey in yellow hoodie and blue trousers.',
    'He spills cereal everywhere with a cheeky grin. Warm kitchen lighting, polished rendering, no watermark.',
  ].join(' ');

  it('parses and validates OpenAI creative JSON', () => {
    const parsed = parseBoboCreativePackage({
      concept: 'Bobo spills cereal and blames gravity',
      grok_image_prompt: validPrompt,
      caption: 'Gravity did it. Not me.',
      hashtags: ['Bobo', '#MonkeyComedy'],
    });
    expect(parsed.grokImagePrompt.length).toBeGreaterThan(80);
    expect(parsed.hashtags).toEqual(['Bobo', 'MonkeyComedy']);
  });

  it('rejects incomplete or JSON-looking prompts', () => {
    expect(() =>
      parseBoboCreativePackage({
        concept: 'A short funny concept here',
        grok_image_prompt: 'too short',
        caption: 'hi',
        hashtags: ['Bobo'],
      }),
    ).toThrow(/too short/i);
    expect(() =>
      parseBoboCreativePackage({
        concept: 'A short funny concept here',
        grok_image_prompt: `{ "caption": "leak", "body": "${validPrompt}" }`,
        caption: 'all good',
        hashtags: ['Bobo'],
      }),
    ).toThrow(/JSON wrapper/i);
  });

  it('formats captions with hashtags', () => {
    expect(formatCaptionWithHashtags('Funny day', ['Bobo'])).toBe('Funny day\n\n#Bobo');
  });

  it('locks Bobo identity in creative-director system prompt', () => {
    const system = buildBoboCreativeDirectorSystem(getStudioCharacter('bobo'));
    expect(system).toMatch(/yellow hoodie/i);
    expect(system).toMatch(/grok_image_prompt/);
    expect(system).toMatch(/NEVER change/i);
  });

  it('passes recent concepts into the user prompt', () => {
    const user = buildBoboCreativeDirectorUser({
      recentConcepts: ['Bobo microwaves a banana'],
    });
    expect(user).toContain('Bobo microwaves a banana');
  });
});
