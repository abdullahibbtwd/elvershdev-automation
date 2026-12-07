import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const PICTURE_ASPECT_RATIOS = ['4:5', '1:1', '9:16'] as const;

export class UpdatePictureSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Turn automatic Bobo picture scheduler on/off' })
  @IsOptional()
  @IsBoolean()
  autoEnabled?: boolean;

  @ApiPropertyOptional({ example: 'Africa/Lagos' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['09:00', '15:00', '19:00'],
    description: 'Local HH:MM times to generate + publish',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @Matches(/^\d{1,2}:\d{2}$/, { each: true })
  scheduleTimes?: string[];

  @ApiPropertyOptional({ enum: PICTURE_ASPECT_RATIOS })
  @IsOptional()
  @IsIn(PICTURE_ASPECT_RATIOS)
  aspectRatio?: (typeof PICTURE_ASPECT_RATIOS)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishFacebook?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  publishInstagram?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  comedyThemes?: string[];

  @ApiPropertyOptional({ enum: ['bobo', 'kiko'], isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @IsIn(['bobo', 'kiko'], { each: true })
  characterIds?: Array<'bobo' | 'kiko'>;

  /** First selected lead. characterIds wins when both are sent. */
  @ApiPropertyOptional({ enum: ['bobo', 'kiko'] })
  @IsOptional()
  @IsIn(['bobo', 'kiko'])
  characterId?: 'bobo' | 'kiko';

  @ApiPropertyOptional({ enum: ['funny', 'educational'] })
  @IsOptional()
  @IsIn(['funny', 'educational'])
  contentType?: 'funny' | 'educational';

  @ApiPropertyOptional({
    enum: [
      'stubborn',
      'clumsy',
      'mischievous',
      'overconfident',
      'relatable',
      'versus',
      'twist',
    ],
  })
  @IsOptional()
  @IsIn([
    'stubborn',
    'clumsy',
    'mischievous',
    'overconfident',
    'relatable',
    'versus',
    'twist',
  ])
  funnyStyle?:
    | 'stubborn'
    | 'clumsy'
    | 'mischievous'
    | 'overconfident'
    | 'relatable'
    | 'versus'
    | 'twist';

  @ApiPropertyOptional({
    enum: [
      'science',
      'technology',
      'history',
      'geography',
      'space',
      'nature',
      'mathematics',
      'human_body',
      'general_knowledge',
    ],
  })
  @IsOptional()
  @IsIn([
    'science',
    'technology',
    'history',
    'geography',
    'space',
    'nature',
    'mathematics',
    'human_body',
    'general_knowledge',
  ])
  educationalNiche?:
    | 'science'
    | 'technology'
    | 'history'
    | 'geography'
    | 'space'
    | 'nature'
    | 'mathematics'
    | 'human_body'
    | 'general_knowledge';

  @ApiPropertyOptional({
    enum: [
      'documentary',
      'storytelling',
      'experiment',
      'mystery',
      'funny_explanation',
      'adventure',
    ],
  })
  @IsOptional()
  @IsIn([
    'documentary',
    'storytelling',
    'experiment',
    'mystery',
    'funny_explanation',
    'adventure',
  ])
  presentationStyle?:
    | 'documentary'
    | 'storytelling'
    | 'experiment'
    | 'mystery'
    | 'funny_explanation'
    | 'adventure';
}
