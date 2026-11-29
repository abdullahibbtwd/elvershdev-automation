import { z } from 'zod';
import { DEFAULT_STUDIO_CHARACTER_ID } from './characters';

export const STUDIO_VIDEO_ASPECT_RATIOS = ['9:16', '1:1', '16:9'] as const;
export const STUDIO_VIDEO_DURATIONS = [5, 6, 8, 10, 12, 15] as const;

export const studioVideoSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  autoEnabled: z.boolean().default(false),
  timezone: z.string().default('Africa/Lagos'),
  scheduleTimes: z
    .array(z.string().regex(/^\d{1,2}:\d{2}$/))
    .min(1)
    .max(6)
    .default(['10:00', '16:00', '20:00']),
  characterId: z.literal('bobo').default(DEFAULT_STUDIO_CHARACTER_ID),
  aspectRatio: z.enum(STUDIO_VIDEO_ASPECT_RATIOS).default('9:16'),
  durationSeconds: z
    .number()
    .int()
    .min(1)
    .max(15)
    .default(15),
  resolution: z.enum(['480p', '720p']).default('720p'),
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
  const parsed = studioVideoSettingsSchema.safeParse({
    ...DEFAULT_STUDIO_VIDEO_SETTINGS,
    ...base,
    characterId: 'bobo',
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
  });
  return parsed.success ? parsed.data : { ...DEFAULT_STUDIO_VIDEO_SETTINGS };
}
