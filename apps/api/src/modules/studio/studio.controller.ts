import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  getStudioCharacters,
  listStudioCharacters,
  listStudioEducationalNiches,
  listStudioEducationalPresentationStyles,
  listStudioFunnyStyles,
} from '@ai-video/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { RepublishPictureDto } from './dto/republish-picture.dto';
import { RepublishVideoDto } from './dto/republish-video.dto';
import { UpdatePictureSettingsDto } from './dto/update-picture-settings.dto';
import { UpdateVideoSettingsDto } from './dto/update-video-settings.dto';
import { StudioPicturePipelineService } from './studio-picture-pipeline.service';
import { StudioService } from './studio.service';
import { StudioVideoPipelineService } from './studio-video-pipeline.service';

class LibraryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

@ApiTags('studio')
@ApiBearerAuth()
@Controller('studio')
export class StudioController {
  constructor(
    private readonly studio: StudioService,
    private readonly pictures: StudioPicturePipelineService,
    private readonly videos: StudioVideoPipelineService,
  ) {}

  @Get('categories')
  @ApiOperation({ summary: 'List studio categories' })
  categories() {
    return { success: true, data: this.studio.listCategories() };
  }

  @Get('pictures/characters')
  @ApiOperation({ summary: 'List selectable studio leads (Bobo and Kiko)' })
  characters() {
    return { success: true, data: { characters: listStudioCharacters() } };
  }

  @Get('pictures/overview')
  @ApiOperation({ summary: 'Pictures lane overview' })
  async picturesOverview(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.studio.picturesOverview(user.id);
    const settings = await this.pictures.getSettings(user.id);
    return {
      success: true,
      data: {
        ...data,
        settings,
        readiness: this.pictures.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Get('pictures/library')
  @ApiOperation({ summary: 'Pictures library' })
  async picturesLibrary(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LibraryQueryDto,
  ) {
    return { success: true, data: await this.studio.picturesLibrary(user.id, query.limit) };
  }

  @Get('pictures/settings')
  @ApiOperation({ summary: 'Pictures lane settings' })
  async getPictureSettings(@CurrentUser() user: AuthenticatedUser) {
    const settings = await this.pictures.getSettings(user.id);
    return {
      success: true,
      data: {
        ...settings,
        readiness: this.pictures.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Patch('pictures/settings')
  @ApiOperation({ summary: 'Update pictures lane settings' })
  async updatePictureSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdatePictureSettingsDto,
  ) {
    const settings = await this.pictures.saveSettings(user.id, dto);
    return {
      success: true,
      data: {
        ...settings,
        readiness: this.pictures.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Post('pictures/run')
  @ApiOperation({
    summary: 'Run Bobo picture pipeline now (OpenAI prompt → Grok image → FB/IG)',
  })
  async runPictureNow(@CurrentUser() user: AuthenticatedUser) {
    // Prefer queue so cron/worker path is exercised; fall back to inline if queue host is down.
    try {
      const queued = await this.pictures.enqueueManualRun(user.id);
      return { success: true, data: { ...queued, mode: 'queued' } };
    } catch {
      const data = await this.pictures.run(user.id, { trigger: 'manual-inline' });
      return { success: true, data: { ...data, mode: 'inline' } };
    }
  }

  @Post('pictures/generate')
  @ApiOperation({ summary: 'Alias: run Bobo picture pipeline now' })
  async generatePicture(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.pictures.run(user.id, { trigger: 'manual' });
    return { success: true, data };
  }

  @Get('pictures/publish-history')
  @ApiOperation({ summary: 'Recent Studio Pictures publish attempts' })
  async picturesPublishHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LibraryQueryDto,
  ) {
    return {
      success: true,
      data: await this.pictures.publishHistory(user.id, query.limit),
    };
  }

  @Post('pictures/:mediaId/publish')
  @ApiOperation({
    summary: 'Retry publish for an existing Bobo picture (no OpenAI/Grok regeneration)',
  })
  async republishPicture(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mediaId') mediaId: string,
    @Body() dto: RepublishPictureDto,
  ) {
    const data = await this.pictures.republish(user.id, mediaId, {
      platforms: dto.platforms,
    });
    return { success: true, data };
  }

  @Get('pictures/:mediaId/publishes')
  @ApiOperation({ summary: 'Publish history for one picture' })
  async picturePublishHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mediaId') mediaId: string,
  ) {
    const items = await this.pictures.publishHistoryForMedia(user.id, mediaId);
    return { success: true, data: { items } };
  }

  @Get('videos/overview')
  @ApiOperation({ summary: 'Short videos lane overview' })
  async videosOverview(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.studio.videosOverview(user.id);
    const settings = await this.videos.getSettings(user.id);
    return {
      success: true,
      data: {
        ...data,
        settings,
        readiness: this.videos.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Get('videos/library')
  @ApiOperation({ summary: 'Short videos library' })
  async videosLibrary(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LibraryQueryDto,
  ) {
    return { success: true, data: await this.studio.videosLibrary(user.id, query.limit) };
  }

  @Get('videos/settings')
  @ApiOperation({ summary: 'Short videos lane settings' })
  async getVideoSettings(@CurrentUser() user: AuthenticatedUser) {
    const settings = await this.videos.getSettings(user.id);
    return {
      success: true,
      data: {
        ...settings,
        readiness: this.videos.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Patch('videos/settings')
  @ApiOperation({ summary: 'Update short videos lane settings' })
  async updateVideoSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateVideoSettingsDto,
  ) {
    const settings = await this.videos.saveSettings(user.id, dto);
    return {
      success: true,
      data: {
        ...settings,
        readiness: this.videos.readiness(user.id, settings),
        ...castPayload(settings),
      },
    };
  }

  @Post('videos/run')
  @ApiOperation({
    summary: 'Run Bobo short-video pipeline now (OpenAI → Grok video → FB/IG Reels)',
  })
  async runVideoNow(@CurrentUser() user: AuthenticatedUser) {
    try {
      const queued = await this.videos.enqueueManualRun(user.id);
      return { success: true, data: { ...queued, mode: 'queued' } };
    } catch {
      const data = await this.videos.run(user.id, { trigger: 'manual-inline' });
      return { success: true, data: { ...data, mode: 'inline' } };
    }
  }

  @Post('videos/generate')
  @ApiOperation({ summary: 'Alias: run Bobo short-video pipeline now' })
  async generateVideo(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.videos.run(user.id, { trigger: 'manual' });
    return { success: true, data };
  }

  @Get('videos/publish-history')
  @ApiOperation({ summary: 'Recent Studio Short Videos publish attempts' })
  async videosPublishHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LibraryQueryDto,
  ) {
    return {
      success: true,
      data: await this.videos.publishHistory(user.id, query.limit),
    };
  }

  @Post('videos/:mediaId/publish')
  @ApiOperation({
    summary: 'Retry publish for an existing Bobo short video (no regeneration)',
  })
  async republishVideo(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mediaId') mediaId: string,
    @Body() dto: RepublishVideoDto,
  ) {
    const data = await this.videos.republish(user.id, mediaId, {
      platforms: dto.platforms,
    });
    return { success: true, data };
  }

  @Get('videos/:mediaId/publishes')
  @ApiOperation({ summary: 'Publish history for one short video' })
  async videoPublishHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('mediaId') mediaId: string,
  ) {
    const items = await this.videos.publishHistoryForMedia(user.id, mediaId);
    return { success: true, data: { items } };
  }
}

function castPayload(settings: { characterIds: readonly string[] }) {
  const selectedCharacters = getStudioCharacters(settings.characterIds);
  return {
    character: selectedCharacters[0],
    selectedCharacters,
    characters: listStudioCharacters(),
    contentTypes: [
      { id: 'funny', label: 'Funny' },
      { id: 'educational', label: 'Educational' },
    ],
    funnyStyles: listStudioFunnyStyles(),
    educationalNiches: listStudioEducationalNiches(),
    presentationStyles: listStudioEducationalPresentationStyles(),
  };
}
