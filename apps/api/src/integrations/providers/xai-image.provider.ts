import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { createMockPngBuffer } from '@ai-video/shared';
import { BaseProvider } from './base.provider';

export type XaiImageGenerateInput = {
  prompt: string;
  aspectRatio?: string;
  n?: number;
  resolution?: '1k' | '2k';
  quality?: 'low' | 'medium' | 'auto';
};

export type XaiGeneratedImage = {
  url?: string;
  b64Json?: string;
  mimeType?: string;
  buffer?: Buffer;
};

export type XaiImageGenerateResult = {
  images: XaiGeneratedImage[];
  model: string;
  estimatedCostUsd: number;
  mocked: boolean;
  raw?: unknown;
};

@Injectable()
export class XaiImageProvider extends BaseProvider {
  private readonly logger = new Logger(XaiImageProvider.name);

  constructor(private readonly config: ConfigService) {
    super();
  }

  isConfigured(): boolean {
    return Boolean(this.config.get<string>('integrations.xaiApiKey'));
  }

  shouldUseMock(): boolean {
    return (
      this.config.get<string>('integrations.xaiImageUseMock') === 'true' ||
      process.env.XAI_IMAGE_USE_MOCK === 'true' ||
      process.env.NODE_ENV === 'test' ||
      !this.isConfigured()
    );
  }

  getModel(): string {
    return this.config.get<string>(
      'integrations.xaiImageModel',
      'grok-imagine-image-2.0',
    );
  }

  private apiBase(): string {
    return (
      this.config.get<string>('integrations.xaiImageApiBaseUrl') ||
      this.config.get<string>('integrations.xaiVideoApiBaseUrl') ||
      process.env.XAI_VIDEO_API_BASE_URL ||
      'https://api.x.ai/v1'
    ).replace(/\/$/, '');
  }

  /**
   * Grok Imagine accepts a fixed set of ratios (not Instagram's 4:5).
   * Map product/social ratios onto the closest supported variant.
   */
  mapAspectRatio(aspectRatio?: string): string {
    const raw = (aspectRatio ?? '4:5').trim();
    const supported = new Set([
      '1:1',
      '3:4',
      '4:3',
      '9:16',
      '16:9',
      '2:3',
      '3:2',
      '9:19.5',
      '19.5:9',
      '9:20',
      '20:9',
      '1:2',
      '2:1',
      '21:9',
      '5:2',
      'auto',
    ]);
    if (supported.has(raw)) return raw;
    // Feed portrait 4:5 → closest Grok portrait 3:4
    if (raw === '4:5' || raw === '5:4') return '3:4';
    return '3:4';
  }

  async generateImage(input: XaiImageGenerateInput): Promise<XaiImageGenerateResult> {
    const model = this.getModel();
    const n = Math.min(4, Math.max(1, input.n ?? 1));
    const price = Number.parseFloat(
      this.config.get<string>('integrations.xaiImagePricePerImageUsd', '0.04'),
    );
    const aspectRatio = this.mapAspectRatio(input.aspectRatio);

    if (this.shouldUseMock()) {
      const buffer = Buffer.from(createMockPngBuffer());
      return {
        images: Array.from({ length: n }, () => ({
          buffer,
          mimeType: 'image/png',
        })),
        model: 'mock-xai-image',
        estimatedCostUsd: 0,
        mocked: true,
      };
    }

    const apiKey = this.config.get<string>('integrations.xaiApiKey')!;
    let response;
    try {
      response = await axios.post(
        `${this.apiBase()}/images/generations`,
        {
          model,
          prompt: input.prompt,
          n,
          aspect_ratio: aspectRatio,
          resolution: input.resolution ?? '1k',
          quality: input.quality ?? 'medium',
          response_format: 'b64_json',
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: this.config.get<number>('integrations.xaiImageTimeoutMs', 180_000),
        },
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const detail =
          typeof error.response?.data === 'string'
            ? error.response.data
            : JSON.stringify(error.response?.data ?? {});
        throw new Error(
          `xAI image generation failed (${error.response?.status ?? 'network'}): ${detail.slice(0, 500)}`,
        );
      }
      throw error;
    }

    const data = response.data?.data;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('xAI image generation returned no images');
    }

    const images: XaiGeneratedImage[] = data.map(
      (row: { url?: string; b64_json?: string; mime_type?: string }) => {
        if (row.b64_json) {
          return {
            b64Json: row.b64_json,
            buffer: Buffer.from(row.b64_json, 'base64'),
            mimeType: row.mime_type ?? 'image/jpeg',
          };
        }
        return {
          url: row.url,
          mimeType: row.mime_type ?? 'image/jpeg',
        };
      },
    );

    this.logger.log(`xAI image generated model=${model} count=${images.length}`);
    return {
      images,
      model,
      estimatedCostUsd: Number.isFinite(price) ? price * images.length : 0.04 * images.length,
      mocked: false,
      raw: response.data,
    };
  }
}
