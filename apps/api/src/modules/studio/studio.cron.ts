import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { shouldRunSchedulers } from '../../common/process-role';
import { DistributedLockService } from '../../common/redis/distributed-lock.service';
import { StudioPicturePipelineService } from './studio-picture-pipeline.service';
import { StudioVideoPipelineService } from './studio-video-pipeline.service';

@Injectable()
export class StudioCronService {
  private readonly logger = new Logger(StudioCronService.name);
  private ticking = false;

  constructor(
    private readonly pictures: StudioPicturePipelineService,
    private readonly videos: StudioVideoPipelineService,
    private readonly locks: DistributedLockService,
    private readonly config: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async tick() {
    if (!shouldRunSchedulers()) return;
    if (process.env.STUDIO_CRON_DISABLED === 'true') return;
    if (this.ticking) return;
    this.ticking = true;
    try {
      const ttl = this.config.get<number>('ops.schedulerLockTtlSeconds', 55);
      const { acquired } = await this.locks.withLock('cron:studio-lanes', ttl, async () => {
        const [pic, vid] = await Promise.all([
          this.pictures.enqueueDueRuns(),
          this.videos.enqueueDueRuns(),
        ]);
        if (pic.enqueued > 0) {
          this.logger.log(`Studio pictures scheduled runs enqueued=${pic.enqueued}`);
        }
        if (vid.enqueued > 0) {
          this.logger.log(`Studio videos scheduled runs enqueued=${vid.enqueued}`);
        }
      });
      if (!acquired) {
        this.logger.debug('Studio cron lock not acquired');
      }
    } finally {
      this.ticking = false;
    }
  }
}
