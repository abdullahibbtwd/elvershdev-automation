import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateVideoSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  timezone?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @Matches(/^\d{1,2}:\d{2}$/, { each: true })
  scheduleTimes?: string[];

  @ApiPropertyOptional({ enum: ['9:16', '1:1', '16:9'] })
  @IsOptional()
  @IsIn(['9:16', '1:1', '16:9'])
  aspectRatio?: '9:16' | '1:1' | '16:9';

  @ApiPropertyOptional({ minimum: 1, maximum: 15 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(15)
  durationSeconds?: number;

  @ApiPropertyOptional({ enum: ['480p', '720p'] })
  @IsOptional()
  @IsIn(['480p', '720p'])
  resolution?: '480p' | '720p';

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishFacebook?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishInstagram?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishYouTube?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishTikTok?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  comedyThemes?: string[];
}
