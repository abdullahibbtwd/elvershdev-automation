import { StudioPicturePipelineService } from './studio-picture-pipeline.service';

describe('StudioPicturePipelineService.run (mocked stages)', () => {
  it('sends only grok_image_prompt to Grok and publishes caption+hashtags', async () => {
    const creative = {
      concept: 'Bobo tries to iron a pizza',
      grokImagePrompt:
        'Cinematic 3D cartoon vertical 4:5. Young cute brown monkey Bobo in yellow hoodie and blue trousers irons a pizza with a cheeky grin. Kitchen setting, polished lighting, no watermark.',
      caption: 'Crispy… right?',
      hashtags: ['Bobo', 'MonkeyComedy'],
      imagePrompt: '',
      jokeSummary: '',
      model: 'mock-openai',
      mocked: true,
    };
    creative.imagePrompt = creative.grokImagePrompt;
    creative.jokeSummary = creative.concept;

    const openai = {
      writeStudioPicturePrompt: jest.fn().mockResolvedValue(creative),
      isConfigured: () => true,
      shouldUseMock: () => true,
    };
    const xaiImage = {
      generateImage: jest.fn().mockResolvedValue({
        images: [{ buffer: Buffer.alloc(6_000, 1), mimeType: 'image/jpeg' }],
        model: 'mock-xai-image',
        estimatedCostUsd: 0,
        mocked: true,
      }),
      isConfigured: () => true,
      shouldUseMock: () => true,
    };
    const storage = {
      uploadObject: jest.fn().mockResolvedValue(undefined),
    };
    const prisma = {
      setting: {
        findUnique: jest.fn().mockResolvedValue({
          value: {
            enabled: true,
            autoEnabled: true,
            characterId: 'bobo',
            aspectRatio: '4:5',
            comedyThemes: ['mischief'],
            publishFacebook: true,
            publishInstagram: false,
            scheduleTimes: ['09:00'],
            timezone: 'Africa/Lagos',
          },
        }),
        upsert: jest.fn().mockResolvedValue({}),
      },
      mediaAsset: {
        findMany: jest.fn().mockResolvedValue([
          { metadata: { concept: 'Old banana microwave joke' } },
        ]),
        create: jest.fn().mockImplementation(async ({ data }) => ({
          id: 'media-1',
          ...data,
        })),
      },
      socialChannel: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'ch-fb',
          platformAccountId: 'page-1',
        }),
      },
      publishRecord: {
        create: jest.fn().mockResolvedValue({ id: 'pub-1' }),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const facebook = {
      publishPhoto: jest.fn().mockResolvedValue({
        providerUploadId: 'u1',
        providerPublishId: 'p1',
        providerPostId: 'post-1',
        postUrl: 'https://facebook.com/post-1',
      }),
    };
    const instagram = { publishPhoto: jest.fn() };
    const channels = {
      getDecryptedTokens: jest.fn().mockResolvedValue({ accessToken: 'token' }),
    };
    const config = {
      get: (key: string, fallback?: string) => {
        if (key === 'app.publicApiUrl') return 'http://localhost:3001';
        return fallback;
      },
    };

    const service = new StudioPicturePipelineService(
      prisma as never,
      config as never,
      openai as never,
      xaiImage as never,
      facebook as never,
      instagram as never,
      storage as never,
      {} as never,
      channels as never,
    );

    // Avoid signed URL crypto dependency in unit test.
    (service as unknown as { buildPublicMediaUrl: (k: string) => string }).buildPublicMediaUrl = (
      key: string,
    ) => `https://cdn.test/${key}`;

    const result = await service.run('user-1', { trigger: 'test' });

    expect(openai.writeStudioPicturePrompt).toHaveBeenCalledWith(
      expect.objectContaining({
        recentConcepts: ['Old banana microwave joke'],
        characterId: 'bobo',
        contentType: 'funny',
      }),
    );
    expect(xaiImage.generateImage).toHaveBeenCalledWith(
      expect.objectContaining({
        aspectRatio: '4:5',
        n: 1,
      }),
    );
    const sentPrompt = xaiImage.generateImage.mock.calls[0][0].prompt as string;
    expect(sentPrompt).toContain(creative.grokImagePrompt);
    expect(sentPrompt).toMatch(/IDENTITY LOCK/i);
    expect(sentPrompt).toMatch(/yellow hoodie/i);
    expect(sentPrompt).not.toContain('Crispy');
    expect(xaiImage.generateImage.mock.calls[0][0].prompt).not.toContain('hashtags');

    expect(facebook.publishPhoto).toHaveBeenCalledWith(
      expect.objectContaining({
        caption: expect.stringContaining('Crispy'),
        imageBuffer: expect.any(Buffer),
      }),
    );
    const fbCaption = facebook.publishPhoto.mock.calls[0][0].caption as string;
    expect(fbCaption).toContain('#Bobo');
    expect(instagram.publishPhoto).not.toHaveBeenCalled();

    expect(prisma.mediaAsset.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: expect.objectContaining({
            concept: creative.concept,
            grokImagePrompt: expect.stringContaining(creative.grokImagePrompt),
            caption: creative.caption,
            hashtags: creative.hashtags,
          }),
        }),
      }),
    );
    expect(result.mediaId).toBe('media-1');
    expect(result.concept).toBe(creative.concept);
  });

  it('republishes existing media without calling OpenAI or Grok', async () => {
    const openai = {
      writeStudioPicturePrompt: jest.fn(),
      isConfigured: () => true,
      shouldUseMock: () => true,
    };
    const xaiImage = {
      generateImage: jest.fn(),
      isConfigured: () => true,
      shouldUseMock: () => true,
    };
    const storage = {
      getObjectStream: jest.fn().mockResolvedValue({
        body: (async function* () {
          yield Buffer.alloc(6_000, 2);
        })(),
        contentType: 'image/jpeg',
      }),
    };
    const prisma = {
      mediaAsset: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'media-1',
          userId: 'user-1',
          type: 'IMAGE',
          storageKey: 'studio/pictures/user-1/bobo.jpg',
          mimeType: 'image/jpeg',
          metadata: {
            source: 'studio.pictures',
            concept: 'Bobo irons pizza',
            caption: 'Crispy?',
            hashtags: ['Bobo'],
            publishCaption: 'Crispy?\n\n#Bobo',
          },
        }),
      },
      setting: {
        findUnique: jest.fn().mockResolvedValue({
          value: {
            enabled: true,
            publishFacebook: true,
            publishInstagram: false,
          },
        }),
      },
      socialChannel: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'ch-fb',
          platformAccountId: 'page-1',
        }),
      },
      publishRecord: {
        create: jest.fn().mockResolvedValue({ id: 'pub-retry' }),
        update: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const facebook = {
      publishPhoto: jest.fn().mockResolvedValue({
        providerUploadId: 'u1',
        providerPublishId: 'p1',
        providerPostId: 'post-1',
        postUrl: 'https://facebook.com/post-1',
      }),
    };

    const service = new StudioPicturePipelineService(
      prisma as never,
      { get: () => 'http://localhost:3000' } as never,
      openai as never,
      xaiImage as never,
      facebook as never,
      { publishPhoto: jest.fn() } as never,
      storage as never,
      {} as never,
      { getDecryptedTokens: jest.fn().mockResolvedValue({ accessToken: 't' }) } as never,
    );
    (service as unknown as { buildPublicMediaUrl: (k: string) => string }).buildPublicMediaUrl = (
      key: string,
    ) => `https://cdn.test/${key}`;

    const result = await service.republish('user-1', 'media-1');

    expect(openai.writeStudioPicturePrompt).not.toHaveBeenCalled();
    expect(xaiImage.generateImage).not.toHaveBeenCalled();
    expect(facebook.publishPhoto).toHaveBeenCalledWith(
      expect.objectContaining({
        caption: 'Crispy?\n\n#Bobo',
        imageBuffer: expect.any(Buffer),
      }),
    );
    expect(prisma.publishRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          idempotencyKey: expect.stringMatching(/^studio-pic:media-1:FACEBOOK:retry-/),
        }),
      }),
    );
    expect(result.mediaId).toBe('media-1');
  });

  it('refuses to publish when Grok returns empty image', async () => {
    const openai = {
      writeStudioPicturePrompt: jest.fn().mockResolvedValue({
        concept: 'Bobo trips',
        grokImagePrompt: 'A'.repeat(100),
        caption: 'oops',
        hashtags: ['Bobo'],
        imagePrompt: 'A'.repeat(100),
        jokeSummary: 'Bobo trips',
        model: 'mock',
        mocked: true,
        contentType: 'funny',
      }),
      isConfigured: () => true,
      shouldUseMock: () => true,
    };
    const xaiImage = {
      generateImage: jest.fn().mockResolvedValue({
        images: [],
        model: 'mock',
        estimatedCostUsd: 0,
        mocked: false,
      }),
      isConfigured: () => true,
      shouldUseMock: () => false,
    };
    const prisma = {
      setting: {
        findUnique: jest.fn().mockResolvedValue({
          value: { enabled: true, characterId: 'bobo', publishFacebook: false },
        }),
      },
      mediaAsset: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const service = new StudioPicturePipelineService(
      prisma as never,
      { get: () => undefined } as never,
      openai as never,
      xaiImage as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(service.run('user-1')).rejects.toThrow(/no image/i);
  });
});
