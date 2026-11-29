import { Module } from '@nestjs/common';
import { IntegrationsModule } from '../../integrations/integrations.module';
import { QueueModule } from '../../queue/queue.module';
import { StorageModule } from '../../storage/storage.module';
import { ChannelsModule } from '../channels/channels.module';
import { StudioController } from './studio.controller';
import { StudioCronService } from './studio.cron';
import { StudioPicturePipelineService } from './studio-picture-pipeline.service';
import { StudioQueueHost } from './studio-queue.host';
import { StudioService } from './studio.service';
import { StudioVideoPipelineService } from './studio-video-pipeline.service';

@Module({
  imports: [IntegrationsModule, StorageModule, QueueModule, ChannelsModule],
  controllers: [StudioController],
  providers: [
    StudioService,
    StudioPicturePipelineService,
    StudioVideoPipelineService,
    StudioCronService,
    StudioQueueHost,
  ],
})
export class StudioModule {}
