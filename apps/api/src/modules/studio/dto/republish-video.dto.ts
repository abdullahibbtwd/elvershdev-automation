import { IsArray, IsIn, IsOptional } from 'class-validator';

export const STUDIO_VIDEO_PUBLISH_PLATFORMS = [
  'FACEBOOK',
  'INSTAGRAM',
  'YOUTUBE',
  'TIKTOK',
] as const;

export type StudioVideoPublishPlatform = (typeof STUDIO_VIDEO_PUBLISH_PLATFORMS)[number];

export class RepublishVideoDto {
  @IsOptional()
  @IsArray()
  @IsIn([...STUDIO_VIDEO_PUBLISH_PLATFORMS], { each: true })
  platforms?: StudioVideoPublishPlatform[];
}
