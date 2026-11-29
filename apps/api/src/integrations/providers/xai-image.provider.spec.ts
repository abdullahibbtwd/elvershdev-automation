import { ConfigService } from '@nestjs/config';
import { XaiImageProvider } from './xai-image.provider';

describe('XaiImageProvider.generateImage', () => {
  it('uses image generations endpoint path and returns mock bytes', async () => {
    const config = {
      get: (key: string, fallback?: string) => {
        if (key === 'integrations.xaiImageUseMock') return 'true';
        if (key === 'integrations.xaiImageModel') return 'grok-imagine-image-2.0';
        return fallback;
      },
    } as unknown as ConfigService;

    const provider = new XaiImageProvider(config);
    const result = await provider.generateImage({
      prompt: 'Detailed Bobo comedy scene prompt for Grok Imagine only',
      aspectRatio: '4:5',
      n: 1,
    });

    expect(result.mocked).toBe(true);
    expect(result.model).toBe('mock-xai-image');
    expect(result.images).toHaveLength(1);
    expect(result.images[0].buffer?.byteLength).toBeGreaterThan(32);
    expect(result.images[0].mimeType).toMatch(/^image\//);
  });

  it('maps Instagram 4:5 onto Grok-supported 3:4', () => {
    const config = { get: () => undefined } as unknown as ConfigService;
    const provider = new XaiImageProvider(config);
    expect(provider.mapAspectRatio('4:5')).toBe('3:4');
    expect(provider.mapAspectRatio('9:16')).toBe('9:16');
    expect(provider.mapAspectRatio('1:1')).toBe('1:1');
  });
});
