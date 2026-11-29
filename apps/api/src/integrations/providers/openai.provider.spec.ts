import { ConfigService } from '@nestjs/config';
import { OpenAiProvider } from './openai.provider';

describe('OpenAiProvider.writeComedyPicturePrompt', () => {
  it('returns a validated mock creative package when mock mode is on', async () => {
    const config = {
      get: (key: string, fallback?: string) => {
        if (key === 'integrations.openaiUseMock') return 'true';
        if (key === 'integrations.openaiModel') return 'gpt-4.1-mini';
        return fallback;
      },
    } as unknown as ConfigService;

    const provider = new OpenAiProvider(config);
    const result = await provider.writeComedyPicturePrompt({
      characterId: 'bobo',
      recentConcepts: ['old joke'],
    });

    expect(result.mocked).toBe(true);
    expect(result.concept.length).toBeGreaterThan(8);
    expect(result.grokImagePrompt.length).toBeGreaterThan(80);
    expect(result.caption.length).toBeGreaterThan(3);
    expect(result.hashtags.length).toBeGreaterThan(0);
    expect(result.imagePrompt).toBe(result.grokImagePrompt);
    expect(result.jokeSummary).toBe(result.concept);
    expect(result.grokImagePrompt.toLowerCase()).not.toContain('"caption"');
  });
});
