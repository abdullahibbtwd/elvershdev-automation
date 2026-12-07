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
  buildStudioEpisodeVoicePlan,
  enrichGrokVideoPromptWithVoicePlan,
  formatCaptionWithHashtags,
  formatStudioCastLabel,
  getStudioCharacters,
  prependStudioIdentityLock,
  getZonedParts,
  studioCharacterFileSlug,
  DEFAULT_STUDIO_VIDEO_SETTINGS,
  parseStudioVideoSettings,
  parseTimeToMinutes,
  type StudioVideoSettings,
} from '@ai-video/shared';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { OpenAiProvider } from '../../integrations/providers/openai.provider';
import { XaiVideoProvider } from '../../integrations/providers/xai-video.provider';
import { FacebookProvider } from '../../integrations/providers/facebook.provider';
import { InstagramProvider } from '../../integrations/providers/instagram.provider';
import { YouTubeProvider } from '../../integrations/providers/youtube.provider';
import { TikTokProvider } from '../../integrations/providers/tiktok.provider';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../queue/queue.service';
import { StorageService } from '../../storage/storage.service';
import { buildSignedMediaContentUrl } from '../../storage/signed-media-url';
import { ChannelsService } from '../channels/channels.service';
import type { StudioVideoPublishPlatform } from './dto/republish-video.dto';

@Injectable()
export class StudioVideoPipelineService {
  private readonly logger = new Logger(StudioVideoPipelineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly openai: OpenAiProvider,
    private readonly xaiVideo: XaiVideoProvider,
    private readonly facebook: FacebookProvider,
    private readonly instagram: InstagramProvider,
    private readonly youtube: YouTubeProvider,
    private readonly tiktok: TikTokProvider,
    private readonly storage: StorageService,
    private readonly queues: QueueService,
    private readonly channels: ChannelsService,
  ) {}

  settingsKey(userId: string) {
    return `user:${userId}:studio:videos`;
  }

  async getSettings(userId: string): Promise<StudioVideoSettings> {
    const setting = await this.prisma.setting.findUnique({
      where: { key: this.settingsKey(userId) },
    });
    return parseStudioVideoSettings(setting?.value);
  }

  async saveSettings(
    userId: string,
    patch: Partial<StudioVideoSettings>,
  ): Promise<StudioVideoSettings> {
    const current = await this.getSettings(userId);
    const next = parseStudioVideoSettings({ ...current, ...patch });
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

  readiness(_userId: string, settings: StudioVideoSettings) {
    return {
      openaiReady: this.openai.isConfigured() || this.openai.shouldUseMock(),
      grokVideoReady: this.xaiVideo.isConfigured() || this.xaiVideo.shouldUseMock(),
      openaiMock: this.openai.shouldUseMock(),
      grokVideoMock: this.xaiVideo.shouldUseMock(),
      autoEnabled: settings.autoEnabled,
      character: formatStudioCastLabel(getStudioCharacters(settings.characterIds)),
      contentType: settings.contentType,
      funnyStyle: settings.funnyStyle,
      educationalNiche: settings.educationalNiche,
      presentationStyle: settings.presentationStyle,
      scheduleTimes: settings.scheduleTimes,
      timezone: settings.timezone,
      durationSeconds: settings.durationSeconds,
      aspectRatio: settings.aspectRatio,
      resolution: settings.resolution,
      publishFacebook: settings.publishFacebook,
      publishInstagram: settings.publishInstagram,
      publishYouTube: settings.publishYouTube,
      publishTikTok: settings.publishTikTok,
    };
  }

  async enqueueDueRuns(now = new Date()) {
    const rows = await this.prisma.setting.findMany({
      where: { key: { startsWith: 'user:', endsWith: ':studio:videos' } },
      take: 200,
    });

    let enqueued = 0;
    for (const row of rows) {
      const userId = row.key.slice('user:'.length, -':studio:videos'.length);
      if (!userId) continue;
      const settings = parseStudioVideoSettings(row.value);
      if (!settings.enabled || !settings.autoEnabled) continue;
      const slotKey = this.findDueScheduleSlot(now, settings);
      if (!slotKey) continue;
      if (settings.lastRunMinuteKey === slotKey) continue;

      await this.queues.getQueue(QUEUE_NAMES.STUDIO_VIDEO_PIPELINE).add(
        'run',
        { userId, trigger: 'scheduled', minuteKey: slotKey },
        { jobId: bullMqJobId('studio-vid', userId, slotKey) },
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
      throw new BadRequestException('Short Videos lane is disabled');
    }
    const jobId = bullMqJobId('studio-vid-manual', userId, Date.now());
    await this.queues.getQueue(QUEUE_NAMES.STUDIO_VIDEO_PIPELINE).add(
      'run',
      { userId, trigger: 'manual' },
      { jobId },
    );
    return { queued: true, jobId };
  }

  /**
   * OpenAI creative director → Grok Lite T2V (native audio via prompt) → publish.
   */
  async run(userId: string, opts?: { trigger?: string }) {
    const settings = await this.getSettings(userId);
    if (!settings.enabled) {
      throw new BadRequestException('Short Videos lane is disabled');
    }

    const characters = getStudioCharacters(settings.characterIds);
    const castLabel = formatStudioCastLabel(characters);
    const recentConcepts = await this.recentConcepts(userId);
    const durationSeconds = settings.durationSeconds || 15;

    const creative = await this.openai.writeStudioVideoPrompt({
      characterId: characters[0]!.id,
      characterIds: characters.map((character) => character.id),
      contentType: settings.contentType,
      funnyStyle: settings.funnyStyle,
      educationalNiche: settings.educationalNiche,
      presentationStyle: settings.presentationStyle,
      themes: settings.comedyThemes,
      recentConcepts,
      durationSeconds,
    });

    const voicePlan = buildStudioEpisodeVoicePlan({
      characters: creative.characters,
      dialogue: creative.dialogue,
    });

    // Lite (Studio default): named speakers in prompt, no reference_audios / preset voices.
    const grokVideoPrompt = enrichGrokVideoPromptWithVoicePlan({
      grokVideoPrompt: prependStudioIdentityLock(creative.grokVideoPrompt, characters),
      voicePlan,
      dialogue: creative.dialogue,
      audioBrief: creative.audioBrief,
      punchline: creative.punchline,
      usePresetVoiceRefs: false,
    });

    const videoResult = await this.xaiVideo.generateStudioTextVideoAndWait({
      prompt: grokVideoPrompt,
      durationSeconds,
      aspectRatio: settings.aspectRatio || DEFAULT_STUDIO_VIDEO_SETTINGS.aspectRatio,
      resolution: settings.resolution || DEFAULT_STUDIO_VIDEO_SETTINGS.resolution,
    });

    if (!videoResult.buffer || videoResult.buffer.byteLength < 32) {
      throw new BadRequestException('Invalid Grok video payload — refusing to publish');
    }
    if (!videoResult.mocked && videoResult.buffer.byteLength < 20_000) {
      throw new BadRequestException(
        `Grok video too small to publish (${videoResult.buffer.byteLength} bytes)`,
      );
    }
    if (!videoResult.mimeType.startsWith('video/')) {
      throw new BadRequestException(`Unexpected Grok media type: ${videoResult.mimeType}`);
    }

    const slug = studioCharacterFileSlug(characters.map((character) => character.id));
    const storageKey = `studio/videos/${userId}/${Date.now()}-${slug}.mp4`;
    await this.storage.uploadObject(storageKey, videoResult.buffer, videoResult.mimeType);

    const publishCaption = formatCaptionWithHashtags(creative.caption, creative.hashtags);
    const media = await this.prisma.mediaAsset.create({
      data: {
        userId,
        type: MediaType.VIDEO,
        storageKey,
        originalName: `${slug}-${Date.now()}.mp4`,
        mimeType: videoResult.mimeType,
        fileSize: BigInt(videoResult.buffer.byteLength),
        metadata: {
          source: 'studio.videos',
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
          videoProvider: videoResult.model,
          concept: creative.concept,
          punchline: creative.punchline,
          topic: creative.topic,
          learningObjective: creative.learningObjective,
          keyFact: creative.keyFact,
          takeaway: creative.takeaway,
          scenes: creative.scenes,
          characters: creative.characters,
          dialogue: creative.dialogue,
          audioBrief: creative.audioBrief,
          voicePlan: {
            slots: voicePlan.slots,
            // Lite path: preset voice refs are not sent to xAI.
            referenceAudios: [],
            usePresetVoiceRefs: false,
          },
          grokVideoPrompt,
          caption: creative.caption,
          hashtags: creative.hashtags,
          publishCaption,
          aspectRatio: settings.aspectRatio || '9:16',
          durationSeconds,
          trigger: opts?.trigger ?? 'manual',
          estimatedCostUsd: videoResult.estimatedCostUsd,
          providerTaskId: videoResult.providerTaskId,
          mocked: {
            openai: creative.mocked,
            grok: videoResult.mocked,
          },
          createdAtIso: new Date().toISOString(),
        },
      },
    });

    const publicUrl = this.buildPublicMediaUrl(storageKey);
    const publishes = await this.publishEnabledPlatforms(userId, settings, {
      mediaId: media.id,
      videoUrl: publicUrl,
      videoBuffer: videoResult.buffer,
      caption: publishCaption,
      hashtags: creative.hashtags,
      concept: creative.concept,
      title: creative.concept.slice(0, 100),
    });

    const nextRunAt = this.computeNextRunAt(new Date(), settings);
    await this.saveSettings(userId, {
      lastRunAt: new Date().toISOString(),
      nextRunAt: nextRunAt?.toISOString() ?? null,
    });

    this.logger.log(
      `Studio video done user=${userId} media=${media.id} concept="${creative.concept.slice(0, 80)}" publishes=${publishes.length}`,
    );

    return {
      mediaId: media.id,
      concept: creative.concept,
      caption: creative.caption,
      hashtags: creative.hashtags,
      publishCaption,
      character: castLabel,
      publishes,
      nextRunAt,
      readiness: this.readiness(userId, settings),
    };
  }

  async republish(
    userId: string,
    mediaId: string,
    opts?: { platforms?: StudioVideoPublishPlatform[] },
  ) {
    const media = await this.prisma.mediaAsset.findFirst({
      where: { id: mediaId, userId, type: MediaType.VIDEO },
    });
    if (!media) throw new NotFoundException('Video not found');

    const meta = (media.metadata ?? {}) as Record<string, unknown>;
    const isStudioVideo =
      meta.source === 'studio.videos' ||
      media.storageKey.startsWith(`studio/videos/${userId}/`);
    if (!isStudioVideo) {
      throw new BadRequestException('Media is not a Studio Short Videos asset');
    }

    const settings = await this.getSettings(userId);
    const { buffer } = await this.readStorageBuffer(media.storageKey);
    if (buffer.byteLength < 32) {
      throw new BadRequestException('Stored video is empty — cannot publish');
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
      throw new BadRequestException('Video has no saved caption to publish');
    }

    const hashtags = Array.isArray(meta.hashtags)
      ? meta.hashtags.filter((t): t is string => typeof t === 'string')
      : [];
    const concept = typeof meta.concept === 'string' ? meta.concept : undefined;
    const publicUrl = this.buildPublicMediaUrl(media.storageKey);
    const attempt = Date.now();

    const publishes = await this.publishEnabledPlatforms(
      userId,
      settings,
      {
        mediaId: media.id,
        videoUrl: publicUrl,
        videoBuffer: buffer,
        caption,
        hashtags,
        concept,
        title: (concept ?? caption).slice(0, 100),
        attemptKey: `retry-${attempt}`,
      },
      opts?.platforms,
    );

    if (!publishes.length) {
      throw new BadRequestException(
        'No platforms selected. Enable Facebook/Instagram/YouTube/TikTok in Short Videos settings or pass platforms.',
      );
    }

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
        platformSettings: { path: ['kind'], equals: 'studio_video' },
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
    return this.prisma.publishRecord.findMany({
      where: {
        userId,
        platformSettings: { path: ['mediaAssetId'], equals: mediaId },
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
  }

  private findDueScheduleSlot(
    now: Date,
    settings: StudioVideoSettings,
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

  private computeNextRunAt(now: Date, settings: StudioVideoSettings): Date | null {
    if (!settings.scheduleTimes.length) return null;
    const candidates = settings.scheduleTimes.map((time) =>
      computeNextPublishAt(now, settings.timezone, time),
    );
    candidates.sort((a: Date, b: Date) => a.getTime() - b.getTime());
    return candidates[0] ?? null;
  }

  private async recentConcepts(userId: string): Promise<string[]> {
    const recent = await this.prisma.mediaAsset.findMany({
      where: {
        userId,
        type: MediaType.VIDEO,
        storageKey: { startsWith: `studio/videos/${userId}/` },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { metadata: true },
    });
    return recent
      .map((row) => {
        const meta = row.metadata as Record<string, unknown> | null;
        return typeof meta?.concept === 'string' && meta.concept.trim()
          ? meta.concept.trim()
          : null;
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

  private async publishEnabledPlatforms(
    userId: string,
    settings: StudioVideoSettings,
    input: {
      mediaId: string;
      videoUrl: string;
      videoBuffer: Buffer;
      caption: string;
      hashtags?: string[];
      concept?: string;
      title?: string;
      attemptKey?: string;
    },
    only?: StudioVideoPublishPlatform[],
  ) {
    const want = (platform: StudioVideoPublishPlatform, enabled: boolean) =>
      only ? only.includes(platform) : enabled;

    const targets: SocialPlatform[] = [];
    if (want('FACEBOOK', settings.publishFacebook)) targets.push(SocialPlatform.FACEBOOK);
    if (want('INSTAGRAM', settings.publishInstagram)) targets.push(SocialPlatform.INSTAGRAM);
    if (want('YOUTUBE', settings.publishYouTube)) targets.push(SocialPlatform.YOUTUBE);
    if (want('TIKTOK', settings.publishTikTok)) targets.push(SocialPlatform.TIKTOK);

    const publishes: Array<Record<string, unknown>> = [];
    for (const platform of targets) {
      publishes.push(await this.publishToPlatform(userId, platform, input));
    }
    return publishes;
  }

  private async publishToPlatform(
    userId: string,
    platform: SocialPlatform,
    input: {
      mediaId: string;
      videoUrl: string;
      videoBuffer: Buffer;
      caption: string;
      hashtags?: string[];
      concept?: string;
      title?: string;
      attemptKey?: string;
    },
  ) {
    let channel = await this.prisma.socialChannel.findFirst({
      where: {
        userId,
        platform,
        isActive: true,
        connectionStatus: {
          in: [SocialConnectionStatus.CONNECTED, SocialConnectionStatus.PUBLIC_READY],
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (!channel) {
      const expired = await this.prisma.socialChannel.findFirst({
        where: {
          userId,
          platform,
          isActive: true,
          connectionStatus: SocialConnectionStatus.EXPIRED,
        },
        orderBy: { updatedAt: 'desc' },
      });
      if (expired) {
        return {
          platform,
          status: 'skipped',
          reason: `${platform} channel expired — reconnect under Channels`,
        };
      }
      channel = await this.prisma.socialChannel.findFirst({
        where: {
          userId,
          platform,
          isActive: true,
          connectionStatus: SocialConnectionStatus.TEST_ONLY,
        },
        orderBy: { updatedAt: 'desc' },
      });
    }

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
        title: input.title ?? input.concept?.slice(0, 100) ?? null,
        hashtags: input.hashtags ?? [],
        platformSettings: {
          kind: 'studio_video',
          mediaAssetId: input.mediaId,
          videoUrl: input.videoUrl,
          concept: input.concept ?? null,
          attempt,
        } as Prisma.InputJsonValue,
        submittedAt: new Date(),
        idempotencyKey: `studio-vid:${input.mediaId}:${platform}:${attempt}`,
      },
    });

    const tmpPath = join(tmpdir(), `studio-vid-${input.mediaId}-${platform}-${attempt}.mp4`);
    try {
      await fs.writeFile(tmpPath, input.videoBuffer);
      const publishInput = {
        accessToken: tokens.accessToken,
        platformAccountId: channel.platformAccountId,
        localFilePath: tmpPath,
        mediaUrl: input.videoUrl,
        mimeType: 'video/mp4',
        title: input.title ?? input.concept?.slice(0, 100) ?? 'Bobo comedy short',
        caption: input.caption,
        description: input.caption,
        hashtags: input.hashtags,
        fileSizeBytes: input.videoBuffer.byteLength,
        platformSettings:
          platform === SocialPlatform.YOUTUBE
            ? { privacyStatus: 'public', categoryId: '23' } // 23 = Comedy
            : undefined,
      };

      const result =
        platform === SocialPlatform.FACEBOOK
          ? await this.facebook.publishVideo(publishInput)
          : platform === SocialPlatform.INSTAGRAM
            ? await this.instagram.publishVideo(publishInput)
            : platform === SocialPlatform.YOUTUBE
              ? await this.youtube.publishVideo(publishInput)
              : await this.tiktok.publishVideo(publishInput);

      // Providers often return { phase: 'failed' } instead of throwing.
      if (result.phase === 'failed') {
        const message = result.errorMessage || `${platform} publish failed`;
        await this.prisma.publishRecord.update({
          where: { id: record.id },
          data: {
            status: PublishStatus.FAILED,
            providerUploadId: result.providerUploadId,
            providerPublishId: result.providerPublishId,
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

      // Instagram must finish media_publish (phase published). FB/YT/TikTok may
      // still be encoding (phase processing) but the post is already submitted.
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
          uploadProgress: result.uploadProgress ?? 100,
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
    } finally {
      await fs.unlink(tmpPath).catch(() => undefined);
    }
  }

  private async readStorageBuffer(
    storageKey: string,
  ): Promise<{ buffer: Buffer; mimeType?: string }> {
    const object = await this.storage.getObjectStream(storageKey);
    const buffer = await this.streamToBuffer(object.body);
    return { buffer, mimeType: object.contentType };
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
}
