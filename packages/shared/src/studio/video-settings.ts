import { z } from 'zod';
import {
  DEFAULT_STUDIO_CHARACTER_ID,
  parseStudioCharacterIds,
  STUDIO_CHARACTER_IDS,
} from './characters';
import {
  DEFAULT_STUDIO_CONTENT_TYPE,
  DEFAULT_STUDIO_EDUCATIONAL_NICHE,
  DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE,
  DEFAULT_STUDIO_FUNNY_STYLE,
  parseStudioContentType,
  parseStudioEducationalNiche,
  parseStudioEducationalPresentationStyle,
  parseStudioFunnyStyle,
  STUDIO_CONTENT_TYPES,
  STUDIO_EDUCATIONAL_NICHES,
  STUDIO_EDUCATIONAL_PRESENTATION_STYLES,
  STUDIO_FUNNY_STYLES,
} from './content-types';

export const STUDIO_VIDEO_ASPECT_RATIOS = ['9:16', '1:1', '16:9'] as const;
export const STUDIO_VIDEO_DURATIONS = [5, 6, 8, 10, 12, 15] as const;
export const STUDIO_VIDEO_RESOLUTIONS = ['480p', '720p'] as const;
export type StudioVideoResolution = (typeof STUDIO_VIDEO_RESOLUTIONS)[number];
export const DEFAULT_STUDIO_VIDEO_RESOLUTION: StudioVideoResolution = '480p';

export const studioVideoSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  autoEnabled: z.boolean().default(false),
  timezone: z.string().default('Africa/Lagos'),
  scheduleTimes: z
    .array(z.string().regex(/^\d{1,2}:\d{2}$/))
    .min(1)
    .max(6)
    .default(['10:00', '16:00', '20:00']),
  /** Selected leads. Bobo, Kiko, or both. Never empty. */
  characterIds: z.array(z.enum(STUDIO_CHARACTER_IDS)).min(1).max(2).default(['bobo']),
  /** First selected lead. Kept so older readers still see a single id. */
  characterId: z.enum(STUDIO_CHARACTER_IDS).default(DEFAULT_STUDIO_CHARACTER_ID),
  contentType: z.enum(STUDIO_CONTENT_TYPES).default(DEFAULT_STUDIO_CONTENT_TYPE),
  funnyStyle: z.enum(STUDIO_FUNNY_STYLES).default(DEFAULT_STUDIO_FUNNY_STYLE),
  educationalNiche: z
    .enum(STUDIO_EDUCATIONAL_NICHES)
    .default(DEFAULT_STUDIO_EDUCATIONAL_NICHE),
  presentationStyle: z
    .enum(STUDIO_EDUCATIONAL_PRESENTATION_STYLES)
    .default(DEFAULT_STUDIO_EDUCATIONAL_PRESENTATION_STYLE),
  aspectRatio: z.enum(STUDIO_VIDEO_ASPECT_RATIOS).default('9:16'),
  durationSeconds: z.number().int().min(1).max(15).default(15),
  resolution: z.enum(STUDIO_VIDEO_RESOLUTIONS).default(DEFAULT_STUDIO_VIDEO_RESOLUTION),
  publishFacebook: z.boolean().default(true),
  publishInstagram: z.boolean().default(true),
  publishYouTube: z.boolean().default(true),
  publishTikTok: z.boolean().default(true),
  comedyThemes: z
    .array(z.string().max(40))
    .max(8)
    .default(['everyday life', 'work', 'food', 'friends', 'phone addiction']),
  lastRunAt: z.string().datetime().nullable().optional(),
  lastRunMinuteKey: z.string().nullable().optional(),
  nextRunAt: z.string().datetime().nullable().optional(),
});

export type StudioVideoSettings = z.infer<typeof studioVideoSettingsSchema>;

export const DEFAULT_STUDIO_VIDEO_SETTINGS: StudioVideoSettings =
  studioVideoSettingsSchema.parse({});

export function parseStudioVideoSettings(raw: unknown): StudioVideoSettings {
  const base =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  // Preserve explicitly saved durations (including older 8s configs). Only default to 15
  // when the user has never stored durationSeconds.
  const hasStoredDuration =
    typeof base.durationSeconds === 'number' ||
    typeof base.defaultDurationSeconds === 'number';
  const characterIds = parseStudioCharacterIds(base.characterIds, base.characterId);
  const parsed = studioVideoSettingsSchema.safeParse({
    ...DEFAULT_STUDIO_VIDEO_SETTINGS,
    ...base,
    characterIds,
    characterId: characterIds[0],
    contentType: parseStudioContentType(base.contentType),
    funnyStyle: parseStudioFunnyStyle(base.funnyStyle),
    educationalNiche: parseStudioEducationalNiche(base.educationalNiche),
    presentationStyle: parseStudioEducationalPresentationStyle(base.presentationStyle),
    scheduleTimes: Array.isArray(base.scheduleTimes)
      ? base.scheduleTimes
      : DEFAULT_STUDIO_VIDEO_SETTINGS.scheduleTimes,
    aspectRatio:
      typeof base.aspectRatio === 'string'
        ? base.aspectRatio
        : DEFAULT_STUDIO_VIDEO_SETTINGS.aspectRatio,
    durationSeconds: hasStoredDuration
      ? Math.min(
          15,
          Math.max(
            1,
            typeof base.durationSeconds === 'number'
              ? base.durationSeconds
              : Number(base.defaultDurationSeconds),
          ),
        )
      : DEFAULT_STUDIO_VIDEO_SETTINGS.durationSeconds,
    resolution: parseStudioVideoResolution(base.resolution),
  });
  return parsed.success ? parsed.data : { ...DEFAULT_STUDIO_VIDEO_SETTINGS };
}

export function parseStudioVideoResolution(
  value: unknown,
): StudioVideoResolution {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === '480p' || normalized === '480') return '480p';
    if (normalized === '720p' || normalized === '720') return '720p';
  }
  return DEFAULT_STUDIO_VIDEO_RESOLUTION;
}
