import { Injectable } from '@nestjs/common';
import { MediaType, Prisma } from '@prisma/client';
import {
  DEFAULT_STUDIO_PICTURE_SETTINGS,
  DEFAULT_STUDIO_VIDEO_SETTINGS,
  parseStudioPictureSettings,
  parseStudioVideoSettings,
} from '@ai-video/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StudioService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return {
      categories: [
        {
          id: 'pictures',
          name: 'Pictures',
          character: 'Bobo, Kiko, or both',
          pipeline: 'OpenAI prompt → Grok image → Facebook/Instagram',
          paths: {
            overview: '/pictures',
            library: '/pictures/library',
            settings: '/pictures/settings',
          },
        },
        {
          id: 'short-videos',
          name: 'Short Videos',
          character: 'Bobo, Kiko, or both',
          pipeline: 'OpenAI prompt → Grok video → Facebook/Instagram Reels',
          paths: {
            overview: '/videos',
            library: '/videos/library',
            settings: '/videos/settings',
          },
        },
      ],
    };
  }

  async picturesOverview(userId: string) {
    const where = {
      userId,
      type: MediaType.IMAGE,
      OR: [
        { metadata: { path: ['source'], equals: 'studio.pictures' } },
        { storageKey: { startsWith: `studio/pictures/${userId}/` } },
      ],
    } satisfies Prisma.MediaAssetWhereInput;

    const [total, recent] = await Promise.all([
      this.prisma.mediaAsset.count({ where }),
      this.prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          createdAt: true,
          metadata: true,
        },
      }),
    ]);

    const setting = await this.prisma.setting.findUnique({
      where: { key: `user:${userId}:studio:pictures` },
    });
    const settings = parseStudioPictureSettings(setting?.value ?? DEFAULT_STUDIO_PICTURE_SETTINGS);

    return { total, recent, settings };
  }

  async picturesLibrary(userId: string, limit = 50) {
    return this.mediaLibrary(userId, {
      type: MediaType.IMAGE,
      source: 'studio.pictures',
      prefix: `studio/pictures/${userId}/`,
      publishKind: 'studio_picture',
      limit,
    });
  }

  async videosOverview(userId: string) {
    const where = {
      userId,
      type: MediaType.VIDEO,
      OR: [
        { metadata: { path: ['source'], equals: 'studio.videos' } },
        { storageKey: { startsWith: `studio/videos/${userId}/` } },
      ],
    } satisfies Prisma.MediaAssetWhereInput;

    const [total, recent] = await Promise.all([
      this.prisma.mediaAsset.count({ where }),
      this.prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          createdAt: true,
          metadata: true,
        },
      }),
    ]);

    const setting = await this.prisma.setting.findUnique({
      where: { key: `user:${userId}:studio:videos` },
    });
    const settings = parseStudioVideoSettings(setting?.value ?? DEFAULT_STUDIO_VIDEO_SETTINGS);

    return { total, recent, settings };
  }

  async videosLibrary(userId: string, limit = 50) {
    return this.mediaLibrary(userId, {
      type: MediaType.VIDEO,
      source: 'studio.videos',
      prefix: `studio/videos/${userId}/`,
      publishKind: 'studio_video',
      limit,
    });
  }

  private async mediaLibrary(
    userId: string,
    opts: {
      type: MediaType;
      source: string;
      prefix: string;
      publishKind: string;
      limit: number;
    },
  ) {
    const items = await this.prisma.mediaAsset.findMany({
      where: {
        userId,
        type: opts.type,
        OR: [
          { metadata: { path: ['source'], equals: opts.source } },
          { storageKey: { startsWith: opts.prefix } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(100, Math.max(1, opts.limit)),
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        fileSize: true,
        createdAt: true,
        metadata: true,
      },
    });

    const mediaIds = items.map((item) => item.id);
    const publishRows =
      mediaIds.length === 0
        ? []
        : await this.prisma.publishRecord.findMany({
            where: {
              userId,
              platformSettings: {
                path: ['kind'],
                equals: opts.publishKind,
              },
            },
            orderBy: { createdAt: 'desc' },
            take: 300,
            select: {
              id: true,
              platform: true,
              status: true,
              errorMessage: true,
              postUrl: true,
              publishedAt: true,
              createdAt: true,
              platformSettings: true,
            },
          });

    const latestByMedia = new Map<
      string,
      Array<{
        id: string;
        platform: string;
        status: string;
        errorMessage: string | null;
        postUrl: string | null;
        publishedAt: Date | null;
        createdAt: Date;
      }>
    >();

    for (const row of publishRows) {
      const settings = (row.platformSettings ?? {}) as Record<string, unknown>;
      const mediaId =
        typeof settings.mediaAssetId === 'string' ? settings.mediaAssetId : null;
      if (!mediaId || !mediaIds.includes(mediaId)) continue;
      const list = latestByMedia.get(mediaId) ?? [];
      if (list.some((p) => p.platform === row.platform)) continue;
      list.push({
        id: row.id,
        platform: row.platform,
        status: row.status,
        errorMessage: row.errorMessage,
        postUrl: row.postUrl,
        publishedAt: row.publishedAt,
        createdAt: row.createdAt,
      });
      latestByMedia.set(mediaId, list);
    }

    return {
      items: items.map((item) => {
        const meta = (item.metadata ?? {}) as Record<string, unknown>;
        const publishes = latestByMedia.get(item.id) ?? [];
        const anyFailed = publishes.some((p) => p.status === 'FAILED');
        const anyPublished = publishes.some((p) => p.status === 'PUBLISHED');
        return {
          ...item,
          fileSize: item.fileSize != null ? Number(item.fileSize) : null,
          concept: typeof meta.concept === 'string' ? meta.concept : null,
          caption: typeof meta.caption === 'string' ? meta.caption : null,
          publishes,
          publishSummary: {
            failed: anyFailed,
            published: anyPublished,
            needsRetry: anyFailed || publishes.length === 0,
          },
        };
      }),
    };
  }
}
