import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
  buildStudioImageCreativeDirectorSystem,
  buildStudioImageCreativeDirectorUser,
  buildStudioVideoCreativeDirectorSystem,
  buildStudioVideoCreativeDirectorUser,
  formatStudioCastLabel,
  getStudioCharacters,
  getStudioEducationalNiche,
  getStudioFunnyStyle,
  parseBoboCreativePackage,
  parseBoboVideoCreativePackage,
  parseStudioContentType,
  parseStudioEducationalNiche,
  parseStudioEducationalPresentationStyle,
  parseStudioFunnyStyle,
  type BoboCreativePackage,
  type BoboVideoCreativePackage,
  type StudioCharacter,
  type StudioContentType,
  type StudioEducationalNiche,
  type StudioEducationalPresentationStyle,
  type StudioFunnyStyle,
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
  contentType: StudioContentType;
  funnyStyle?: StudioFunnyStyle;
  educationalNiche?: StudioEducationalNiche;
  presentationStyle?: StudioEducationalPresentationStyle;
};

export type ComedyVideoPrompt = BoboVideoCreativePackage & {
  model: string;
  mocked: boolean;
  contentType: StudioContentType;
  funnyStyle?: StudioFunnyStyle;
  educationalNiche?: StudioEducationalNiche;
  presentationStyle?: StudioEducationalPresentationStyle;
};

export type StudioPicturePrompt = ComedyPicturePrompt;
export type StudioVideoPrompt = ComedyVideoPrompt;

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

  /** @deprecated Prefer writeStudioPicturePrompt */
  async writeComedyPicturePrompt(input: {
    themes?: string[];
    recentJokeSummaries?: string[];
    recentConcepts?: string[];
    characterId?: string;
    characterIds?: string[];
    contentType?: StudioContentType | string;
    funnyStyle?: StudioFunnyStyle | string;
    educationalNiche?: StudioEducationalNiche | string;
    presentationStyle?: StudioEducationalPresentationStyle | string;
    maxAttempts?: number;
  }): Promise<ComedyPicturePrompt> {
    return this.writeStudioPicturePrompt(input);
  }

  async writeStudioPicturePrompt(input: {
    themes?: string[];
    recentJokeSummaries?: string[];
    recentConcepts?: string[];
    characterId?: string;
    characterIds?: string[];
    contentType?: StudioContentType | string;
    funnyStyle?: StudioFunnyStyle | string;
    educationalNiche?: StudioEducationalNiche | string;
    presentationStyle?: StudioEducationalPresentationStyle | string;
    maxAttempts?: number;
  }): Promise<StudioPicturePrompt> {
    const characters = resolvePromptCharacters(input.characterIds, input.characterId);
    const contentType = parseStudioContentType(input.contentType);
    const funnyStyle = parseStudioFunnyStyle(input.funnyStyle);
    const educationalNiche = parseStudioEducationalNiche(input.educationalNiche);
    const presentationStyle = parseStudioEducationalPresentationStyle(input.presentationStyle);
    const recentConcepts = input.recentConcepts ?? input.recentJokeSummaries ?? [];

    if (this.shouldUseMock()) {
      const mock = mockPicturePackage(characters, contentType, educationalNiche);
      return {
        ...mock,
        imagePrompt: mock.grokImagePrompt,
        jokeSummary: mock.concept,
        speechBubbleText:
          contentType === 'funny' ? 'It was supposed to be warm!' : null,
        model: 'mock-openai',
        mocked: true,
        contentType,
        funnyStyle: contentType === 'funny' ? funnyStyle : undefined,
        educationalNiche: contentType === 'educational' ? educationalNiche : undefined,
        presentationStyle: contentType === 'educational' ? presentationStyle : undefined,
      };
    }

    const maxAttempts = Math.max(1, Math.min(4, input.maxAttempts ?? 3));
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const parsed = await this.requestCreativePackage({
          characters,
          contentType,
          funnyStyle,
          educationalNiche,
          presentationStyle,
          themes: input.themes,
          recentConcepts,
        });
        this.logger.log(
          `OpenAI ${contentType} picture package ready attempt=${attempt} model=${this.getModel()}`,
        );
        return {
          ...parsed,
          contentType,
          funnyStyle: contentType === 'funny' ? funnyStyle : undefined,
          educationalNiche: contentType === 'educational' ? educationalNiche : undefined,
          presentationStyle: contentType === 'educational' ? presentationStyle : undefined,
          imagePrompt: parsed.grokImagePrompt,
          jokeSummary: parsed.concept,
          speechBubbleText: null,
          model: this.getModel(),
          mocked: false,
        };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `OpenAI ${contentType} picture package attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`,
        );
        if (/insufficient_quota|credit_balance|invalid_api_key|401\b/i.test(lastError.message)) {
          break;
        }
      }
    }

    throw lastError ?? new Error('OpenAI creative package failed');
  }

  /** @deprecated Prefer writeStudioVideoPrompt */
  async writeComedyVideoPrompt(input: {
    themes?: string[];
    recentConcepts?: string[];
    characterId?: string;
    characterIds?: string[];
    contentType?: StudioContentType | string;
    funnyStyle?: StudioFunnyStyle | string;
    educationalNiche?: StudioEducationalNiche | string;
    presentationStyle?: StudioEducationalPresentationStyle | string;
    durationSeconds?: number;
    maxAttempts?: number;
  }): Promise<ComedyVideoPrompt> {
    return this.writeStudioVideoPrompt(input);
  }

  async writeStudioVideoPrompt(input: {
    themes?: string[];
    recentConcepts?: string[];
    characterId?: string;
    characterIds?: string[];
    contentType?: StudioContentType | string;
    funnyStyle?: StudioFunnyStyle | string;
    educationalNiche?: StudioEducationalNiche | string;
    presentationStyle?: StudioEducationalPresentationStyle | string;
    durationSeconds?: number;
    maxAttempts?: number;
  }): Promise<StudioVideoPrompt> {
    const characters = resolvePromptCharacters(input.characterIds, input.characterId);
    const contentType = parseStudioContentType(input.contentType);
    const funnyStyle = parseStudioFunnyStyle(input.funnyStyle);
    const educationalNiche = parseStudioEducationalNiche(input.educationalNiche);
    const presentationStyle = parseStudioEducationalPresentationStyle(input.presentationStyle);
    const recentConcepts = input.recentConcepts ?? [];

    if (this.shouldUseMock()) {
      const mock = mockVideoPackage(characters, contentType, educationalNiche);
      return {
        ...mock,
        model: 'mock-openai',
        mocked: true,
        contentType,
        funnyStyle: contentType === 'funny' ? funnyStyle : undefined,
        educationalNiche: contentType === 'educational' ? educationalNiche : undefined,
        presentationStyle: contentType === 'educational' ? presentationStyle : undefined,
      };
    }

    const maxAttempts = Math.max(1, Math.min(4, input.maxAttempts ?? 3));
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const parsed = await this.requestVideoCreativePackage({
          characters,
          contentType,
          funnyStyle,
          educationalNiche,
          presentationStyle,
          themes: input.themes,
          recentConcepts,
          durationSeconds: input.durationSeconds,
        });
        this.logger.log(
          `OpenAI ${contentType} video package ready attempt=${attempt} model=${this.getModel()}`,
        );
        return {
          ...parsed,
          model: this.getModel(),
          mocked: false,
          contentType,
          funnyStyle: contentType === 'funny' ? funnyStyle : undefined,
          educationalNiche: contentType === 'educational' ? educationalNiche : undefined,
          presentationStyle: contentType === 'educational' ? presentationStyle : undefined,
        };
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `OpenAI ${contentType} video package attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`,
        );
        if (/insufficient_quota|credit_balance|invalid_api_key|401\b/i.test(lastError.message)) {
          break;
        }
      }
    }

    throw lastError ?? new Error('OpenAI video creative package failed');
  }

  private async requestCreativePackage(input: {
    characters: ReturnType<typeof getStudioCharacters>;
    contentType: StudioContentType;
    funnyStyle: StudioFunnyStyle;
    educationalNiche: StudioEducationalNiche;
    presentationStyle: StudioEducationalPresentationStyle;
    themes?: string[];
    recentConcepts: string[];
  }): Promise<BoboCreativePackage> {
    const characters = input.characters;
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
            {
              role: 'system',
              content: buildStudioImageCreativeDirectorSystem({
                characters,
                contentType: input.contentType,
                funnyStyle: input.funnyStyle,
                educationalNiche: input.educationalNiche,
                presentationStyle: input.presentationStyle,
              }),
            },
            {
              role: 'user',
              content: buildStudioImageCreativeDirectorUser({
                characters,
                contentType: input.contentType,
                funnyStyle: input.funnyStyle,
                educationalNiche: input.educationalNiche,
                presentationStyle: input.presentationStyle,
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

    return {
      ...parseBoboCreativePackage(parsedJson),
      contentType: input.contentType,
    };
  }

  private async requestVideoCreativePackage(input: {
    characters: ReturnType<typeof getStudioCharacters>;
    contentType: StudioContentType;
    funnyStyle: StudioFunnyStyle;
    educationalNiche: StudioEducationalNiche;
    presentationStyle: StudioEducationalPresentationStyle;
    themes?: string[];
    recentConcepts: string[];
    durationSeconds?: number;
  }): Promise<BoboVideoCreativePackage> {
    const characters = input.characters;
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
            {
              role: 'system',
              content: buildStudioVideoCreativeDirectorSystem({
                characters,
                contentType: input.contentType,
                funnyStyle: input.funnyStyle,
                educationalNiche: input.educationalNiche,
                presentationStyle: input.presentationStyle,
              }),
            },
            {
              role: 'user',
              content: buildStudioVideoCreativeDirectorUser({
                characters,
                contentType: input.contentType,
                funnyStyle: input.funnyStyle,
                educationalNiche: input.educationalNiche,
                presentationStyle: input.presentationStyle,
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

    return parseBoboVideoCreativePackage(parsedJson, {
      contentType: input.contentType,
      selectedCharacterIds: characters.map((c) => c.id),
    });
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

function resolvePromptCharacters(
  characterIds?: string[],
  characterId?: string,
): StudioCharacter[] {
  if (characterIds && characterIds.length > 0) return getStudioCharacters(characterIds);
  return getStudioCharacters(characterId ? [characterId] : undefined);
}

function isBoboOnly(characters: StudioCharacter[]): boolean {
  return characters.length === 1 && characters[0]?.id === 'bobo';
}

function mockPicturePackage(
  characters: StudioCharacter[],
  contentType: StudioContentType,
  educationalNiche: StudioEducationalNiche,
): BoboCreativePackage {
  if (contentType === 'educational') {
    const niche = getStudioEducationalNiche(educationalNiche);
    const label = formatStudioCastLabel(characters);
    const looks = characters.map((c) => c.visualLock).join(' ');
    return {
      concept: `${label} demonstrate a surprising ${niche.label.toLowerCase()} idea with a clear visual takeaway.`,
      topic: `${niche.label} curiosity short`,
      learningObjective: `Understand one clear ${niche.label.toLowerCase()} idea.`,
      keyFact: `A well-known ${niche.label.toLowerCase()} concept explained simply.`,
      grokImagePrompt: [
        'Cinematic 3D cartoon still, vertical 4:5 Facebook/Instagram composition.',
        looks,
        `${label} actively demonstrate a ${niche.label.toLowerCase()} concept with readable educational visuals.`,
        niche.visualDirection,
        'No watermark, no logos, no photoreal humans, keep character identities locked.',
      ].join(' '),
      caption: `${label} share one surprising ${niche.label.toLowerCase()} takeaway.`,
      hashtags: [...characters.map((c) => c.name), 'LearnSomething', 'DidYouKnow'],
      contentType: 'educational',
    };
  }

  if (isBoboOnly(characters)) {
    return {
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
      contentType: 'funny',
    };
  }

  const label = formatStudioCastLabel(characters);
  const looks = characters.map((c) => c.visualLock).join(' ');
  return {
    concept: `${label} argue about whose snack idea is smarter, and the smoke alarm takes a side.`,
    grokImagePrompt: [
      'Cinematic 3D cartoon still, vertical 4:5 Facebook/Instagram composition.',
      looks,
      `${label} stand in a colourful kitchen, expressions readable, both identities unchanged.`,
      'No watermark, no logos, no photoreal humans.',
    ].join(' '),
    caption: `${label} and one very confident snack theory.`,
    hashtags: [...characters.map((c) => c.name), 'FunnyCartoon'],
    contentType: 'funny',
  };
}

function mockVideoPackage(
  characters: StudioCharacter[],
  contentType: StudioContentType,
  educationalNiche: StudioEducationalNiche,
): BoboVideoCreativePackage {
  if (contentType === 'educational') {
    const niche = getStudioEducationalNiche(educationalNiche);
    const label = formatStudioCastLabel(characters);
    const lead = characters[0]!;
    const second = characters[1];
    return {
      concept: `${label} explain a surprising ${niche.label.toLowerCase()} idea with a visual demo.`,
      punchline: 'The takeaway sticks because the demo is simple and clear.',
      topic: `${niche.label} curiosity short`,
      educationalNiche,
      learningObjective: `Understand one clear ${niche.label.toLowerCase()} idea.`,
      keyFact: `A well-known ${niche.label.toLowerCase()} concept explained simply.`,
      takeaway: 'One memorable fact the viewer can repeat.',
      characters: characters.map((c) => ({ id: c.id, name: c.name, role: 'Lead' })),
      dialogue: second
        ? [
            { speaker: lead.name, line: 'Wait — is that really true?' },
            { speaker: second.name, line: 'Watch this. Here is the simple reason.' },
            { speaker: lead.name, line: 'Okay… that actually makes sense.' },
          ]
        : [
            { speaker: lead.name, line: 'Here is the surprising part.' },
            { speaker: lead.name, line: 'And that is why it works.' },
          ],
      scenes: [
        {
          startSeconds: 0,
          endSeconds: 4,
          visual: `Curiosity hook for ${niche.label}`,
          action: `${lead.name} points at a surprising visual`,
          dialogueSpeaker: lead.name,
          dialogueLine: 'Here is the surprising part.',
          camera: 'Push-in',
        },
        {
          startSeconds: 4,
          endSeconds: 11,
          visual: niche.visualDirection,
          action: `${label} demonstrate the concept`,
          dialogueSpeaker: second?.name ?? lead.name,
          dialogueLine: 'Watch this. Here is the simple reason.',
          camera: 'Orbit around the demo',
        },
        {
          startSeconds: 11,
          endSeconds: 15,
          visual: 'Clear takeaway graphic with characters',
          action: `${label} reinforce the ending`,
          dialogueSpeaker: lead.name,
          dialogueLine: 'And that is why it works.',
          camera: 'Hold wide',
        },
      ],
      audioBrief: characters
        .map((c) => `${c.name} voice ${c.voiceId}: ${c.voiceNote}`)
        .concat(['soft educational ambience', 'accurate lip-sync'])
        .join('; '),
      grokVideoPrompt: [
        'Cinematic 3D cartoon short video, vertical 9:16.',
        characters.map((c) => c.visualLock).join(' '),
        `${label} teach a ${niche.label.toLowerCase()} idea with a visual demonstration.`,
        niche.visualDirection,
        'AUDIO: lip-synced spoken dialogue, distinct character voices, educational ambience, no comedy narrator.',
      ].join(' '),
      caption: `${label} explain one ${niche.label.toLowerCase()} idea.`,
      hashtags: [...characters.map((c) => c.name), 'LearnSomething', 'DidYouKnow'],
      contentType: 'educational',
    };
  }

  if (isBoboOnly(characters)) {
    return {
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
      contentType: 'funny',
    };
  }

  const label = formatStudioCastLabel(characters);
  const style = getStudioFunnyStyle('versus');
  return {
    concept: `${label} test a snack theory and the punchline lands on the wrong person.`,
    punchline: 'The clever explanation was the joke.',
    characters: characters.map((c) => ({ id: c.id, name: c.name, role: 'Lead' })),
    dialogue: characters.map((c) => ({
      speaker: c.name,
      line: c.id === 'kiko' ? 'That is not how that works.' : 'Watch this.',
    })),
    audioBrief: characters
      .map((c) => `${c.name} voice ${c.voiceId}: ${c.voiceNote}`)
      .join(' '),
    grokVideoPrompt: [
      'Cinematic 3D cartoon short video, vertical 9:16.',
      characters.map((c) => c.visualLock).join(' '),
      `${label} talk, react, and land a visual punchline. Identities stay locked.`,
      style.storytelling,
      'AUDIO: lip-synced spoken dialogue, distinct character voices, no narrator.',
    ].join(' '),
    caption: `${label} and one very confident theory.`,
    hashtags: [...characters.map((c) => c.name), 'FunnyCartoon'],
    contentType: 'funny',
  };
}
