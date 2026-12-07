import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MediaType,
  PublishStatus,
  SocialConnectionStatus,
  SocialPlatform,
  Prisma,
} from '@prisma/client';
import {
  QUEUE_NAMES,
  bullMqJobId,
  computeNextPublishAt,
  formatCaptionWithHashtags,
  formatStudioCastLabel,
  getStudioCharacters,
  prependStudioIdentityLock,
  getZonedParts,
  studioCharacterFileSlug,
  parseStudioPictureSettings,
  parseTimeToMinutes,
  type StudioPictureSettings,
} from '@ai-video/shared';
import axios from 'axios';
import { Readable } from 'node:stream';
import { OpenAiProvider } from '../../integrations/providers/openai.provider';
import { XaiImageProvider } from '../../integrations/providers/xai-image.provider';
import { FacebookProvider } from '../../integrations/providers/facebook.provider';
import { InstagramProvider } from '../../integrations/providers/instagram.provider';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../queue/queue.service';
import { StorageService } from '../../storage/storage.service';
import { buildSignedMediaContentUrl } from '../../storage/signed-media-url';
import { ChannelsService } from '../channels/channels.service';

@Injectable()
export class StudioPicturePipelineService {
  private readonly logger = new Logger(StudioPicturePipelineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly openai: OpenAiProvider,
    private readonly xaiImage: XaiImageProvider,
    private readonly facebook: FacebookProvider,
    private readonly instagram: InstagramProvider,
    private readonly storage: StorageService,
    private readonly queues: QueueService,
    private readonly channels: ChannelsService,
  ) {}

  settingsKey(userId: string) {
    return `user:${userId}:studio:pictures`;
  }

  async getSettings(userId: string): Promise<StudioPictureSettings> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: this.settingsKey(userId) },
    });
    return parseStudioPictureSettings(setting?.value);
  }

  async saveSettings(
    userId: string,
    patch: Partial<StudioPictureSettings>,
  ): Promise<StudioPictureSettings> {
    const current = await this.getSettings(userId);
    const next = parseStudioPictureSettings({ ...current, ...patch });
    await this.prisma.setting.upsert({
      where: { key: this.settingsKey(userId) },
      create: {
        key: this.settingsKey(userId),
        value: next as unknown as Prisma.InputJsonValue,
      },
      update: { value: next as unknown as Prisma.InputJsonValue },
    });
    return next;
  }

  readiness(_userId: string, settings: StudioPictureSettings) {
    return {
      openaiReady: this.openai.isConfigured() || this.openai.shouldUseMock(),
      grokImageReady: this.xaiImage.isConfigured() || this.xaiImage.shouldUseMock(),
      openaiMock: this.openai.shouldUseMock(),
      grokImageMock: this.xaiImage.shouldUseMock(),
      autoEnabled: settings.autoEnabled,
      character: formatStudioCastLabel(getStudioCharacters(settings.characterIds)),
      contentType: settings.contentType,
      funnyStyle: settings.funnyStyle,
      educationalNiche: settings.educationalNiche,
      presentationStyle: settings.presentationStyle,
      scheduleTimes: settings.scheduleTimes,
      timezone: settings.timezone,
      publishFacebook: settings.publishFacebook,
      publishInstagram: settings.publishInstagram,
    };
  }

  /** Cron tick: enqueue due auto runs for every user with pictures auto on. */
  async enqueueDueRuns(now = new Date()) {
    const rows = await this.prisma.setting.findMany({
      where: { key: { startsWith: 'user:', endsWith: ':studio:pictures' } },
      take: 200,
    });

    let enqueued = 0;
    for (const row of rows) {
      const userId = row.key.slice('user:'.length, -':studio:pictures'.length);
      if (!userId) continue;
      const settings = parseStudioPictureSettings(row.value);
      if (!settings.enabled || !settings.autoEnabled) continue;

      const slotKey = this.findDueScheduleSlot(now, settings);
      if (!slotKey) continue;
      if (settings.lastRunMinuteKey === slotKey) continue;

      await this.queues.getQueue(QUEUE_NAMES.STUDIO_PICTURE_PIPELINE).add(
        'run',
        { userId, trigger: 'scheduled', minuteKey: slotKey },
        { jobId: bullMqJobId('studio-pic', userId, slotKey) },
      );
      await this.saveSettings(userId, {
        lastRunMinuteKey: slotKey,
        lastRunAt: now.toISOString(),
        nextRunAt: this.computeNextRunAt(now, settings)?.toISOString() ?? null,
      });
      enqueued += 1;
    }
    return { enqueued };
  }

  async enqueueManualRun(userId: string) {
    const settings = await this.getSettings(userId);
    if (!settings.enabled) {
      throw new BadRequestException('Pictures lane is disabled');
    }
    const jobId = bullMqJobId('studio-pic-manual', userId, Date.now());
    await this.queues.getQueue(QUEUE_NAMES.STUDIO_PICTURE_PIPELINE).add(
      'run',
      { userId, trigger: 'manual' },
      { jobId },
    );
    return { queued: true, jobId };
  }

  /**
   * Full automatic path (does not alter schedule config):
   * OpenAI creative director JSON → Grok Imagine image → validate → FB/IG publish.
   */
  async run(userId: string, opts?: { trigger?: string }) {
    const settings = await this.getSettings(userId);
    if (!settings.enabled) {
      throw new BadRequestException('Pictures lane is disabled');
    }

    const characters = getStudioCharacters(settings.characterIds);
    const castLabel = formatStudioCastLabel(characters);
    const recentConcepts = await this.recentConcepts(userId);

    const creative = await this.openai.writeStudioPicturePrompt({
      characterId: characters[0]!.id,
      characterIds: characters.map((character) => character.id),
      contentType: settings.contentType,
      funnyStyle: settings.funnyStyle,
      educationalNiche: settings.educationalNiche,
      presentationStyle: settings.presentationStyle,
      themes: settings.comedyThemes,
      recentConcepts,
    });

    // Send the Grok image prompt plus the identity lock — never caption/hashtags/JSON wrapper.
    const grokPrompt = prependStudioIdentityLock(creative.grokImagePrompt, characters);
    const imageResult = await this.xaiImage.generateImage({
      prompt: grokPrompt,
      aspectRatio: settings.aspectRatio || '4:5',
      n: 1,
      quality: 'medium',
      resolution: '1k',
    });

    const primary = imageResult.images[0];
    if (!primary) throw new BadRequestException('Grok returned no image');

    const buffer =
      primary.buffer ??
      (primary.b64Json
        ? Buffer.from(primary.b64Json, 'base64')
        : primary.url
          ? await this.download(primary.url)
          : null);
    if (!buffer || buffer.byteLength < 32) {
      throw new BadRequestException(
        `Invalid Grok image payload (${buffer?.byteLength ?? 0} bytes) — refusing to publish`,
      );
    }

    const mimeType = primary.mimeType ?? 'image/jpeg';
    if (!mimeType.startsWith('image/')) {
      throw new BadRequestException(`Unexpected Grok media type: ${mimeType}`);
    }

    // Real Grok images are typically tens of KB+; reject empty/corrupt non-mock payloads.
    if (!imageResult.mocked && buffer.byteLength < 5_000) {
      throw new BadRequestException(
        `Grok image too small to publish (${buffer.byteLength} bytes)`,
      );
    }

    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const slug = studioCharacterFileSlug(characters.map((character) => character.id));
    const storageKey = `studio/pictures/${userId}/${Date.now()}-${slug}.${ext}`;
    await this.storage.uploadObject(storageKey, buffer, mimeType);

    const publishCaption = formatCaptionWithHashtags(creative.caption, creative.hashtags);
    const media = await this.prisma.mediaAsset.create({
      data: {
        userId,
        type: MediaType.IMAGE,
        storageKey,
        originalName: `${slug}-${Date.now()}.${ext}`,
        mimeType,
        fileSize: BigInt(buffer.byteLength),
        metadata: {
          source: 'studio.pictures',
          characterId: characters[0]!.id,
          characterIds: characters.map((character) => character.id),
          characterName: castLabel,
          contentType: settings.contentType,
          funnyStyle: settings.contentType === 'funny' ? settings.funnyStyle : undefined,
          educationalNiche:
            settings.contentType === 'educational' ? settings.educationalNiche : undefined,
          presentationStyle:
            settings.contentType === 'educational' ? settings.presentationStyle : undefined,
          promptProvider: creative.model,
          imageProvider: imageResult.model,
          concept: creative.concept,
          topic: creative.topic,
          learningObjective: creative.learningObjective,
          keyFact: creative.keyFact,
          grokImagePrompt: grokPrompt,
          caption: creative.caption,
          hashtags: creative.hashtags,
          publishCaption,
          aspectRatio: settings.aspectRatio || '4:5',
          trigger: opts?.trigger ?? 'manual',
          estimatedCostUsd: imageResult.estimatedCostUsd,
          mocked: {
            openai: creative.mocked,
            grok: imageResult.mocked,
          },
          createdAtIso: new Date().toISOString(),
        },
      },
    });

    const publicUrl = this.buildPublicMediaUrl(storageKey);
    const publishes: Array<Record<string, unknown>> = [];

    if (settings.publishFacebook) {
      publishes.push(
        await this.publishToPlatform(userId, SocialPlatform.FACEBOOK, {
          mediaId: media.id,
          imageUrl: publicUrl,
          imageBuffer: buffer,
          mimeType,
          caption: publishCaption,
          hashtags: creative.hashtags,
          concept: creative.concept,
        }),
      );
    }
    if (settings.publishInstagram) {
      publishes.push(
        await this.publishToPlatform(userId, SocialPlatform.INSTAGRAM, {
          mediaId: media.id,
          imageUrl: publicUrl,
          imageBuffer: buffer,
          mimeType,
          caption: publishCaption,
          hashtags: creative.hashtags,
          concept: creative.concept,
        }),
      );
    }

    // Preserve existing schedule times; only refresh run markers / next-run preview.
    const nextRunAt = this.computeNextRunAt(new Date(), settings);
    await this.saveSettings(userId, {
      lastRunAt: new Date().toISOString(),
      nextRunAt: nextRunAt?.toISOString() ?? null,
    });

    this.logger.log(
      `Studio picture done user=${userId} media=${media.id} concept="${creative.concept.slice(0, 80)}" publishes=${publishes.length}`,
    );

    return {
      mediaId: media.id,
      concept: creative.concept,
      caption: creative.caption,
      hashtags: creative.hashtags,
      publishCaption,
      jokeSummary: creative.concept,
      character: castLabel,
      publishes,
      nextRunAt,
      readiness: this.readiness(userId, settings),
    };
  }

  /**
   * Re-publish an already generated picture without calling OpenAI/Grok again.
   */
  async republish(
    userId: string,
    mediaId: string,
    opts?: { platforms?: Array<'FACEBOOK' | 'INSTAGRAM'> },
  ) {
    const media = await this.prisma.mediaAsset.findFirst({
      where: {
        id: mediaId,
        userId,
        type: MediaType.IMAGE,
      },
    });
    if (!media) throw new NotFoundException('Picture not found');

    const meta = (media.metadata ?? {}) as Record<string, unknown>;
    const isStudioPicture =
      meta.source === 'studio.pictures' ||
      media.storageKey.startsWith(`studio/pictures/${userId}/`);
    if (!isStudioPicture) {
      throw new BadRequestException('Media is not a Studio Pictures asset');
    }

    const settings = await this.getSettings(userId);
    const { buffer, mimeType } = await this.readStorageBuffer(
      media.storageKey,
      media.mimeType ?? undefined,
    );
    if (buffer.byteLength < 32) {
      throw new BadRequestException('Stored image is empty — cannot publish');
    }

    const caption =
      (typeof meta.publishCaption === 'string' && meta.publishCaption.trim()) ||
      formatCaptionWithHashtags(
        typeof meta.caption === 'string' ? meta.caption : '',
        Array.isArray(meta.hashtags)
          ? meta.hashtags.filter((t): t is string => typeof t === 'string')
          : [],
      );
    if (!caption.trim()) {
      throw new BadRequestException('Picture has no saved caption to publish');
    }

    const hashtags = Array.isArray(meta.hashtags)
      ? meta.hashtags.filter((t): t is string => typeof t === 'string')
      : [];
    const concept = typeof meta.concept === 'string' ? meta.concept : undefined;
    const publicUrl = this.buildPublicMediaUrl(media.storageKey);
    const attempt = Date.now();

    const wantFb =
      opts?.platforms?.includes('FACEBOOK') ?? settings.publishFacebook;
    const wantIg =
      opts?.platforms?.includes('INSTAGRAM') ?? settings.publishInstagram;

    const publishes: Array<Record<string, unknown>> = [];
    if (wantFb) {
      publishes.push(
        await this.publishToPlatform(userId, SocialPlatform.FACEBOOK, {
          mediaId: media.id,
          imageUrl: publicUrl,
          imageBuffer: buffer,
          mimeType: mimeType ?? media.mimeType ?? 'image/jpeg',
          caption,
          hashtags,
          concept,
          attemptKey: `retry-${attempt}`,
        }),
      );
    }
    if (wantIg) {
      publishes.push(
        await this.publishToPlatform(userId, SocialPlatform.INSTAGRAM, {
          mediaId: media.id,
          imageUrl: publicUrl,
          imageBuffer: buffer,
          mimeType: mimeType ?? media.mimeType ?? 'image/jpeg',
          caption,
          hashtags,
          concept,
          attemptKey: `retry-${attempt}`,
        }),
      );
    }

    if (!publishes.length) {
      throw new BadRequestException(
        'No platforms selected. Enable Facebook/Instagram in Pictures settings or pass platforms.',
      );
    }

    this.logger.log(
      `Studio picture republish user=${userId} media=${media.id} publishes=${publishes.length}`,
    );

    return {
      mediaId: media.id,
      caption,
      concept,
      publishes,
      history: await this.publishHistoryForMedia(userId, media.id),
    };
  }

  async publishHistory(userId: string, limit = 40) {
    const rows = await this.prisma.publishRecord.findMany({
      where: {
        userId,
        platformSettings: {
          path: ['kind'],
          equals: 'studio_picture',
        },
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(100, Math.max(1, limit)),
      select: {
        id: true,
        platform: true,
        status: true,
        caption: true,
        errorMessage: true,
        postUrl: true,
        publishedAt: true,
        createdAt: true,
        platformSettings: true,
      },
    });

    return {
      items: rows.map((row) => {
        const settings = (row.platformSettings ?? {}) as Record<string, unknown>;
        return {
          id: row.id,
          platform: row.platform,
          status: row.status,
          caption: row.caption,
          errorMessage: row.errorMessage,
          postUrl: row.postUrl,
          publishedAt: row.publishedAt,
          createdAt: row.createdAt,
          mediaId:
            typeof settings.mediaAssetId === 'string' ? settings.mediaAssetId : null,
          concept: typeof settings.concept === 'string' ? settings.concept : null,
        };
      }),
    };
  }

  async publishHistoryForMedia(userId: string, mediaId: string) {
    const rows = await this.prisma.publishRecord.findMany({
      where: {
        userId,
        platformSettings: {
          path: ['mediaAssetId'],
          equals: mediaId,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        platform: true,
        status: true,
        errorMessage: true,
        postUrl: true,
        publishedAt: true,
        createdAt: true,
      },
    });
    return rows;
  }

  private async readStorageBuffer(
    storageKey: string,
    fallbackMime?: string,
  ): Promise<{ buffer: Buffer; mimeType?: string }> {
    const object = await this.storage.getObjectStream(storageKey);
    const buffer = await this.streamToBuffer(object.body);
    return {
      buffer,
      mimeType: object.contentType ?? fallbackMime,
    };
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  /**
   * Match a schedule slot with a 2-minute grace window so a missed cron tick
   * (e.g. Redis lock race) still fires. Deduped by slot key, not wall-clock minute.
   */
  private findDueScheduleSlot(
    now: Date,
    settings: StudioPictureSettings,
  ): string | null {
    const parts = getZonedParts(now, settings.timezone);
    const nowMinutes = parts.hour * 60 + parts.minute;
    const graceMinutes = 2;
    let matched: number | null = null;
    for (const t of settings.scheduleTimes) {
      const slot = parseTimeToMinutes(t);
      if (nowMinutes >= slot && nowMinutes <= slot + graceMinutes) {
        matched = slot;
        break;
      }
    }
    if (matched == null) return null;
    const hh = String(Math.floor(matched / 60)).padStart(2, '0');
    const mm = String(matched % 60).padStart(2, '0');
    const y = String(parts.year);
    const mo = String(parts.month).padStart(2, '0');
    const d = String(parts.day).padStart(2, '0');
    return `${y}-${mo}-${d}T${hh}:${mm}:${settings.timezone}`;
  }

  private computeNextRunAt(now: Date, settings: StudioPictureSettings): Date | null {
    if (!settings.scheduleTimes.length) return null;
    const candidates = settings.scheduleTimes.map((time) =>
      computeNextPublishAt(now, settings.timezone, time),
    );
    candidates.sort((a: Date, b: Date) => a.getTime() - b.getTime());
    return candidates[0] ?? null;
  }

  /** History of concepts used to keep OpenAI from repeating jokes. */
  private async recentConcepts(userId: string): Promise<string[]> {
    const recent = await this.prisma.mediaAsset.findMany({
      where: {
        userId,
        type: MediaType.IMAGE,
        storageKey: { startsWith: `studio/pictures/${userId}/` },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { metadata: true },
    });
    return recent
      .map((row) => {
        const meta = row.metadata as Record<string, unknown> | null;
        if (typeof meta?.concept === 'string' && meta.concept.trim()) return meta.concept.trim();
        if (typeof meta?.jokeSummary === 'string' && meta.jokeSummary.trim()) {
          return meta.jokeSummary.trim();
        }
        return null;
      })
      .filter((v): v is string => Boolean(v));
  }

  private buildPublicMediaUrl(storageKey: string): string {
    const publicApiUrl = this.config.get<string>('app.publicApiUrl', 'http://localhost:3000');
    const secret =
      this.config.get<string>('security.credentialsEncryptionKey')?.trim() ||
      this.config.get<string>('jwt.accessSecret')?.trim() ||
      'dev-secret';
    return buildSignedMediaContentUrl({
      publicApiUrl,
      storageKey,
      secret,
      expiresInSeconds: 60 * 60 * 6,
    });
  }

  private async publishToPlatform(
    userId: string,
    platform: SocialPlatform,
    input: {
      mediaId: string;
      imageUrl: string;
      imageBuffer?: Buffer;
      mimeType?: string;
      caption: string;
      hashtags?: string[];
      concept?: string;
      /** Unique suffix so retries create a new history row (idempotency key is unique). */
      attemptKey?: string;
    },
  ) {
    const channel = await this.prisma.socialChannel.findFirst({
      where: {
        userId,
        platform,
        isActive: true,
        connectionStatus: {
          in: [
            SocialConnectionStatus.CONNECTED,
            SocialConnectionStatus.PUBLIC_READY,
            SocialConnectionStatus.TEST_ONLY,
          ],
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!channel) {
      return {
        platform,
        status: 'skipped',
        reason: `No connected ${platform} channel`,
      };
    }

    const tokens = await this.channels.getDecryptedTokens(channel.id, userId);
    const attempt = input.attemptKey ?? 'initial';
    const record = await this.prisma.publishRecord.create({
      data: {
        userId,
        channelId: channel.id,
        platform,
        status: PublishStatus.PUBLISHING,
        caption: input.caption,
        hashtags: input.hashtags ?? [],
        platformSettings: {
          kind: 'studio_picture',
          mediaAssetId: input.mediaId,
          imageUrl: input.imageUrl,
          concept: input.concept ?? null,
          attempt,
        } as Prisma.InputJsonValue,
        submittedAt: new Date(),
        idempotencyKey: `studio-pic:${input.mediaId}:${platform}:${attempt}`,
      },
    });

    try {
      const result =
        platform === SocialPlatform.FACEBOOK
          ? await this.facebook.publishPhoto({
              accessToken: tokens.accessToken,
              platformAccountId: channel.platformAccountId,
              imageUrl: input.imageUrl,
              imageBuffer: input.imageBuffer,
              mimeType: input.mimeType,
              caption: input.caption,
            })
          : await this.instagram.publishPhoto({
              accessToken: tokens.accessToken,
              platformAccountId: channel.platformAccountId,
              imageUrl: input.imageUrl,
              imageBuffer: input.imageBuffer,
              mimeType: input.mimeType,
              facebookPageId: this.resolveFacebookPageId(channel.metadata),
              caption: input.caption,
            });

      await this.prisma.publishRecord.update({
        where: { id: record.id },
        data: {
          status: PublishStatus.PUBLISHED,
          providerUploadId: result.providerUploadId,
          providerPublishId: result.providerPublishId,
          providerPostId: result.providerPostId,
          externalPostId: result.providerPostId,
          postUrl: result.postUrl,
          publishedAt: new Date(),
          uploadProgress: 100,
        },
      });

      return {
        platform,
        status: 'published',
        postUrl: result.postUrl,
        publishRecordId: record.id,
      };
    } catch (error) {
      const message = (error as Error).message;
      await this.prisma.publishRecord.update({
        where: { id: record.id },
        data: {
          status: PublishStatus.FAILED,
          errorMessage: message.slice(0, 2000),
        },
      });
      return {
        platform,
        status: 'failed',
        reason: message,
        publishRecordId: record.id,
      };
    }
  }

  private resolveFacebookPageId(metadata: unknown): string | undefined {
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return this.config.get<string>('integrations.facebookPageId') || undefined;
    }
    const meta = metadata as Record<string, unknown>;
    if (typeof meta.facebookPageId === 'string' && meta.facebookPageId.trim()) {
      return meta.facebookPageId.trim();
    }
    return this.config.get<string>('integrations.facebookPageId') || undefined;
  }

  private async download(url: string): Promise<Buffer> {
    const response = await axios.get<ArrayBuffer>(url, {
      responseType: 'arraybuffer',
      timeout: 120_000,
    });
    return Buffer.from(response.data);
  }
}
