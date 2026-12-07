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

export const STUDIO_PICTURE_ASPECT_RATIOS = ['4:5', '1:1', '9:16'] as const;

export const studioPictureSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  /** Master auto switch — scheduler only runs when true. */
  autoEnabled: z.boolean().default(false),
  timezone: z.string().default('Africa/Lagos'),
  /** Local HH:MM slots when a new picture should be generated + published. */
  scheduleTimes: z
    .array(z.string().regex(/^\d{1,2}:\d{2}$/))
    .min(1)
    .max(6)
    .default(['09:00', '15:00', '19:00']),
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
  aspectRatio: z.enum(STUDIO_PICTURE_ASPECT_RATIOS).default('4:5'),
  publishFacebook: z.boolean().default(true),
  publishInstagram: z.boolean().default(true),
  /** Optional inspiration themes for OpenAI (kept short so settings stay simple). */
  comedyThemes: z
    .array(z.string().max(40))
    .max(8)
    .default(['everyday life', 'work', 'food', 'friends', 'phone addiction']),
  lastRunAt: z.string().datetime().nullable().optional(),
  lastRunMinuteKey: z.string().nullable().optional(),
  nextRunAt: z.string().datetime().nullable().optional(),
});

export type StudioPictureSettings = z.infer<typeof studioPictureSettingsSchema>;

export const DEFAULT_STUDIO_PICTURE_SETTINGS: StudioPictureSettings =
  studioPictureSettingsSchema.parse({});

export function parseStudioPictureSettings(raw: unknown): StudioPictureSettings {
  const base =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  // Merge onto defaults so older saved rows (pre-scheduler fields) never omit scheduleTimes.
  const characterIds = parseStudioCharacterIds(base.characterIds, base.characterId);
  const parsed = studioPictureSettingsSchema.safeParse({
    ...DEFAULT_STUDIO_PICTURE_SETTINGS,
    ...base,
    characterIds,
    characterId: characterIds[0],
    contentType: parseStudioContentType(base.contentType),
    funnyStyle: parseStudioFunnyStyle(base.funnyStyle),
    educationalNiche: parseStudioEducationalNiche(base.educationalNiche),
    presentationStyle: parseStudioEducationalPresentationStyle(base.presentationStyle),
    scheduleTimes: Array.isArray(base.scheduleTimes)
      ? base.scheduleTimes
      : DEFAULT_STUDIO_PICTURE_SETTINGS.scheduleTimes,
    aspectRatio:
      typeof base.aspectRatio === 'string'
        ? base.aspectRatio
        : typeof base.defaultAspectRatio === 'string'
          ? base.defaultAspectRatio
          : DEFAULT_STUDIO_PICTURE_SETTINGS.aspectRatio,
  });
  return parsed.success ? parsed.data : { ...DEFAULT_STUDIO_PICTURE_SETTINGS };
}
