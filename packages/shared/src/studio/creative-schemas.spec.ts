import {
  formatCaptionWithHashtags,
  parseBoboCreativePackage,
  parseBoboVideoCreativePackage,
} from './creative-schemas';

describe('parseBoboCreativePackage', () => {
  const validPrompt = [
    'Cinematic 3D cartoon still, vertical 4:5. Bobo young cute brown monkey in yellow hoodie and blue trousers.',
    'He spills cereal everywhere with a cheeky grin. Warm kitchen lighting, polished rendering, no watermark.',
  ].join(' ');

  it('parses snake_case OpenAI JSON', () => {
    const parsed = parseBoboCreativePackage({
      concept: 'Bobo spills cereal and blames gravity',
      grok_image_prompt: validPrompt,
      caption: 'Gravity did it. Not me. 🐒',
      hashtags: ['Bobo', '#MonkeyComedy', 'FunnyCartoon'],
    });
    expect(parsed.concept).toContain('cereal');
    expect(parsed.grokImagePrompt.length).toBeGreaterThan(80);
    expect(parsed.hashtags).toEqual(['Bobo', 'MonkeyComedy', 'FunnyCartoon']);
  });

  it('accepts camelCase grokImagePrompt', () => {
    const parsed = parseBoboCreativePackage({
      concept: 'Bobo hides cookies behind the couch',
      grokImagePrompt: validPrompt,
      caption: 'Totally innocent.',
      hashtags: ['Bobo'],
    });
    expect(parsed.grokImagePrompt).toBe(validPrompt);
  });

  it('rejects incomplete packages', () => {
    expect(() => parseBoboCreativePackage({ concept: 'x' })).toThrow(/concept/i);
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
        grok_image_prompt: validPrompt,
        caption: 'okay now',
        hashtags: [],
      }),
    ).toThrow(/hashtags/i);
  });

  it('rejects JSON-looking image prompts', () => {
    expect(() =>
      parseBoboCreativePackage({
        concept: 'A short funny concept here',
        grok_image_prompt: `{ "caption": "leak", "body": "${validPrompt}" }`,
        caption: 'all good',
        hashtags: ['Bobo'],
      }),
    ).toThrow(/JSON wrapper/i);
  });
});

describe('parseBoboVideoCreativePackage', () => {
  const validVideoPrompt = [
    'Vertical 9:16 cinematic 3D cartoon. Bobo in yellow hoodie argues with Mother in a kitchen.',
    'Bobo <AUDIO_0>: "I was taste-testing!" Mother <AUDIO_1>: "Taste-testing the whole jar?"',
    'AUDIO: lip-sync dialogue, kitchen ambience, jar clatter SFX.',
  ].join(' ');

  it('requires dialogue speakers, punchline, and audio_brief', () => {
    const parsed = parseBoboVideoCreativePackage({
      concept: 'Bobo empties the cookie jar and invents taste-testing',
      punchline: 'Mother asks if the jar needed a medical exam',
      characters: [
        { id: 'bobo', name: 'Bobo' },
        { id: 'mother', name: 'Mother' },
      ],
      dialogue: [
        { speaker: 'Bobo', line: 'I was taste-testing!' },
        { speaker: 'Mother', line: 'Taste-testing the whole jar?' },
      ],
      audio_brief: 'Cheeky Bobo voice, firm Mother voice, kitchen ambience, jar SFX, lip-sync.',
      grok_video_prompt: validVideoPrompt,
      caption: 'Science requires snacks',
      hashtags: ['Bobo', 'MonkeyComedy'],
    });
    expect(parsed.dialogue).toHaveLength(2);
    expect(parsed.punchline).toMatch(/Mother/i);
    expect(parsed.audioBrief.length).toBeGreaterThan(20);
  });

  it('rejects missing dialogue', () => {
    expect(() =>
      parseBoboVideoCreativePackage({
        concept: 'A funny Bobo concept here',
        punchline: 'Surprise ending',
        characters: [{ id: 'bobo', name: 'Bobo' }],
        dialogue: [],
        audio_brief: 'Ambience and voices for the comedy beat.',
        grok_video_prompt: validVideoPrompt,
        caption: 'hi',
        hashtags: ['Bobo'],
      }),
    ).toThrow(/dialogue/i);
  });
});

describe('formatCaptionWithHashtags', () => {
  it('appends missing tags', () => {
    expect(formatCaptionWithHashtags('Funny day', ['Bobo', 'MonkeyComedy'])).toBe(
      'Funny day\n\n#Bobo #MonkeyComedy',
    );
  });

  it('skips tags already present', () => {
    expect(formatCaptionWithHashtags('Hello #Bobo world', ['Bobo'])).toBe('Hello #Bobo world');
  });
});
