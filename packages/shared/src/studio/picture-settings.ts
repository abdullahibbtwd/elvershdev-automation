import { z } from 'zod';
import { DEFAULT_STUDIO_CHARACTER_ID } from './characters';

export const STUDIO_PICTURE_ASPECT_RATIOS = ['4:5', '1:1', '9:16'] as const;

export const studioPictureSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  /** Master auto switch — scheduler only runs when true. */
  autoEnabled: z.boolean().default(false),
  timezone: z.string().default('Africa/Lagos'),
  /** Local HH:MM slots when a new Bobo picture should be generated + published. */
  scheduleTimes: z
    .array(z.string().regex(/^\d{1,2}:\d{2}$/))
    .min(1)
    .max(6)
    .default(['09:00', '15:00', '19:00']),
  characterId: z.literal('bobo').default(DEFAULT_STUDIO_CHARACTER_ID),
  aspectRatio: z.enum(STUDIO_PICTURE_ASPECT_RATIOS).default('4:5'),
  publishFacebook: z.boolean().default(true),
  publishInstagram: z.boolean().default(true),
  /** Optional hint themes for OpenAI (kept short so settings stay simple). */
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
  const parsed = studioPictureSettingsSchema.safeParse({
    ...DEFAULT_STUDIO_PICTURE_SETTINGS,
    ...base,
    characterId: 'bobo',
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
