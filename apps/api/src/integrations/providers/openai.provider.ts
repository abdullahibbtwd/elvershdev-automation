import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  buildBoboCreativeDirectorSystem,
  buildBoboCreativeDirectorUser,
  buildBoboVideoCreativeDirectorSystem,
  buildBoboVideoCreativeDirectorUser,
  getStudioCharacter,
  parseBoboCreativePackage,
  parseBoboVideoCreativePackage,
  type BoboCreativePackage,
  type BoboVideoCreativePackage,
} from '@ai-video/shared';
import { BaseProvider } from './base.provider';

export type ComedyPicturePrompt = BoboCreativePackage & {
  /** @deprecated use grokImagePrompt */
  imagePrompt: string;
  /** @deprecated use concept */
  jokeSummary: string;
  speechBubbleText?: string | null;
  model: string;
  mocked: boolean;
};

export type ComedyVideoPrompt = BoboVideoCreativePackage & {
  model: string;
  mocked: boolean;
};

@Injectable()
export class OpenAiProvider extends BaseProvider {
  private readonly logger = new Logger(OpenAiProvider.name);

  constructor(private readonly config: ConfigService) {
    super();
  }

  isConfigured(): boolean {
    return Boolean(this.config.get<string>('integrations.openaiApiKey'));
  }

  shouldUseMock(): boolean {
    return (
      this.config.get<string>('integrations.openaiUseMock') === 'true' ||
      process.env.OPENAI_USE_MOCK === 'true' ||
      process.env.NODE_ENV === 'test' ||
      !this.isConfigured()
    );
  }

  getModel(): string {
    return this.config.get<string>('integrations.openaiModel', 'gpt-4.1-mini');
  }

  /**
   * Creative Director: invents a new Bobo joke and returns structured package.
   * Retries on invalid JSON / incomplete fields.
   */
  async writeComedyPicturePrompt(input: {
    themes?: string[];
    recentJokeSummaries?: string[];
    recentConcepts?: string[];
    characterId?: string;
    maxAttempts?: number;
  }): Promise<ComedyPicturePrompt> {
    const character = getStudioCharacter(input.characterId ?? 'bobo');
    const recentConcepts = input.recentConcepts ?? input.recentJokeSummaries ?? [];

    if (this.shouldUseMock()) {
      const mock: BoboCreativePackage = {
        concept:
          'Bobo tries to microwave a banana “for science” and pretends the smoke alarm is applause.',
        grokImagePrompt: [
          'Cinematic 3D cartoon still, vertical 4:5 Facebook/Instagram composition.',
          'Main character Bobo: young cute brown monkey, yellow hoodie, blue trousers, expressive eyes, exaggerated funny face.',
          'Kitchen scene: Bobo stands proudly in front of a smoking microwave holding a blackened banana on a fork, cheeky grin, mischievous posture.',
          'Smoke alarm blinking red above him; warm kitchen lighting, colourful detailed environment, polished rendering.',
          'Camera at slight low angle so Bobo is clearly visible and not cropped.',
          'Optional short speech bubble near Bobo with exact text: "It was supposed to be warm!"',
          'No watermark, no logos, no photoreal humans, keep Bobo identity locked.',
        ].join(' '),
        caption: 'When the experiment goes exactly as planned 👀🍌',
        hashtags: ['Bobo', 'MonkeyComedy', 'FunnyCartoon'],
      };
      return {
        ...mock,
        imagePrompt: mock.grokImagePrompt,
        jokeSummary: mock.concept,
        speechBubbleText: 'It was supposed to be warm!',
        model: 'mock-openai',
        mocked: true,
      };
    }

    const maxAttempts = Math.max(1, Math.min(4, input.maxAttempts ?? 3));
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const parsed = await this.requestCreativePackage({
          characterId: character.id,
          themes: input.themes,
          recentConcepts,
        });
        this.logger.log(
          `OpenAI Bobo creative package ready attempt=${attempt} model=${this.getModel()}`,
        );
        return {
          ...parsed,
          imagePrompt: parsed.grokImagePrompt,
          jokeSummary: parsed.concept,
          speechBubbleText: null,
          model: this.getModel(),
          mocked: false,
        };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `OpenAI Bobo creative package attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`,
        );
        // Quota / hard auth failures will not succeed on immediate retry.
        if (/insufficient_quota|credit_balance|invalid_api_key|401\b/i.test(lastError.message)) {
          break;
        }
      }
    }

    throw lastError ?? new Error('OpenAI creative package failed');
  }

  /**
   * Creative Director for short videos: invents a Bobo motion joke + Grok video prompt.
   */
  async writeComedyVideoPrompt(input: {
    themes?: string[];
    recentConcepts?: string[];
    characterId?: string;
    durationSeconds?: number;
    maxAttempts?: number;
  }): Promise<ComedyVideoPrompt> {
    const character = getStudioCharacter(input.characterId ?? 'bobo');
    const recentConcepts = input.recentConcepts ?? [];

    if (this.shouldUseMock()) {
      const mock: BoboVideoCreativePackage = {
        concept:
          'Bobo tries to skateboard with a banana peel “for speed” and argues with Friend 1 after the wipeout.',
        punchline: 'Bobo claims the crash was a “professional landing fee.”',
        characters: [
          { id: 'bobo', name: 'Bobo', role: 'Lead' },
          { id: 'friend_1', name: 'Friend 1', role: 'Calm sarcastic friend' },
        ],
        dialogue: [
          { speaker: 'Bobo', line: 'Watch this — banana peel turbo!' },
          { speaker: 'Friend 1', line: 'That is not how physics works.' },
          { speaker: 'Bobo', line: 'Relax. That was a professional landing fee.' },
        ],
        audioBrief:
          'Bobo playful cheeky young male voice; Friend 1 calm sarcastic reply; skateboard rattle, comic wipeout thud, park ambience; accurate lip-sync per speaker.',
        grokVideoPrompt: [
          'Cinematic 3D cartoon short video, vertical 9:16.',
          'Bobo: young cute brown monkey, yellow hoodie, blue trousers. Friend 1: young monkey friend.',
          'Bobo rides a skateboard, slips on a banana peel, crashes, then stands proudly.',
          'Bobo (<AUDIO_0>): "Watch this — banana peel turbo!"',
          'Friend 1 (<AUDIO_1>): "That is not how physics works."',
          'Bobo (<AUDIO_0>): "Relax. That was a professional landing fee."',
          'AUDIO: lip-synced spoken dialogue, playful + sarcastic voices, park ambience, wipeout SFX. No narrator.',
        ].join(' '),
        caption: 'Professional athlete energy 🍌🛹',
        hashtags: ['Bobo', 'MonkeyComedy', 'FunnyCartoon'],
      };
      return { ...mock, model: 'mock-openai', mocked: true };
    }

    const maxAttempts = Math.max(1, Math.min(4, input.maxAttempts ?? 3));
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const parsed = await this.requestVideoCreativePackage({
          characterId: character.id,
          themes: input.themes,
          recentConcepts,
          durationSeconds: input.durationSeconds,
        });
        this.logger.log(
          `OpenAI Bobo video creative package ready attempt=${attempt} model=${this.getModel()}`,
        );
        return { ...parsed, model: this.getModel(), mocked: false };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `OpenAI Bobo video creative package attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`,
        );
        if (/insufficient_quota|credit_balance|invalid_api_key|401\b/i.test(lastError.message)) {
          break;
        }
      }
    }

    throw lastError ?? new Error('OpenAI video creative package failed');
  }

  private async requestCreativePackage(input: {
    characterId: string;
    themes?: string[];
    recentConcepts: string[];
  }): Promise<BoboCreativePackage> {
    const character = getStudioCharacter(input.characterId);
    const apiKey = this.config.get<string>('integrations.openaiApiKey')!;
    const baseUrl =
      this.config.get<string>('integrations.openaiApiBaseUrl') ?? 'https://api.openai.com/v1';
    const model = this.getModel();

    let response;
    try {
      response = await axios.post(
        `${baseUrl.replace(/\/$/, '')}/chat/completions`,
        {
          model,
          temperature: 0.95,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: buildBoboCreativeDirectorSystem(character) },
            {
              role: 'user',
              content: buildBoboCreativeDirectorUser({
                character,
                themes: input.themes,
                recentConcepts: input.recentConcepts,
              }),
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: this.config.get<number>('integrations.openaiTimeoutMs', 60_000),
        },
      );
    } catch (error) {
      throw this.toOpenAiError(error);
    }

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('OpenAI returned empty creative package');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      throw new Error('OpenAI creative package was not valid JSON');
    }

    return parseBoboCreativePackage(parsedJson);
  }

  private async requestVideoCreativePackage(input: {
    characterId: string;
    themes?: string[];
    recentConcepts: string[];
    durationSeconds?: number;
  }): Promise<BoboVideoCreativePackage> {
    const character = getStudioCharacter(input.characterId);
    const apiKey = this.config.get<string>('integrations.openaiApiKey')!;
    const baseUrl =
      this.config.get<string>('integrations.openaiApiBaseUrl') ?? 'https://api.openai.com/v1';
    const model = this.getModel();

    let response;
    try {
      response = await axios.post(
        `${baseUrl.replace(/\/$/, '')}/chat/completions`,
        {
          model,
          temperature: 0.95,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: buildBoboVideoCreativeDirectorSystem(character) },
            {
              role: 'user',
              content: buildBoboVideoCreativeDirectorUser({
                character,
                themes: input.themes,
                recentConcepts: input.recentConcepts,
                durationSeconds: input.durationSeconds,
              }),
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: this.config.get<number>('integrations.openaiTimeoutMs', 60_000),
        },
      );
    } catch (error) {
      throw this.toOpenAiError(error);
    }

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error('OpenAI returned empty video creative package');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      throw new Error('OpenAI video creative package was not valid JSON');
    }

    return parseBoboVideoCreativePackage(parsedJson);
  }

  private toOpenAiError(error: unknown): Error {
    if (!axios.isAxiosError(error)) {
      return error instanceof Error ? error : new Error(String(error));
    }
    const status = error.response?.status;
    const data = error.response?.data as
      | { error?: { message?: string; code?: string; type?: string } }
      | string
      | undefined;
    const apiError = typeof data === 'object' && data ? data.error : undefined;
    const detail =
      apiError?.message ||
      (typeof data === 'string' ? data : undefined) ||
      error.message;
    const code = apiError?.code || apiError?.type;
    if (status === 429 || code === 'insufficient_quota' || code === 'credit_balance_exhausted') {
      return new Error(
        `OpenAI quota/rate limit (${code ?? status}): ${detail}. Add credits at https://platform.openai.com/settings/organization/billing`,
      );
    }
    return new Error(`OpenAI request failed (${status ?? 'network'}): ${detail}`);
  }
}
