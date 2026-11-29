import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QUEUE_NAMES } from '@ai-video/shared';
import { Job, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { shouldRunQueueHosts } from '../../common/process-role';
import { StudioPicturePipelineService } from './studio-picture-pipeline.service';
import { StudioVideoPipelineService } from './studio-video-pipeline.service';

type StudioJob = {
  userId: string;
  trigger?: string;
  minuteKey?: string;
};

@Injectable()
export class StudioQueueHost implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(StudioQueueHost.name);
  private workers: Worker[] = [];
  private connection: IORedis | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly pictures: StudioPicturePipelineService,
    private readonly videos: StudioVideoPipelineService,
  ) {}

  async onModuleInit() {
    if (!shouldRunQueueHosts()) {
      this.logger.log('Studio queue host skipped (PROCESS_ROLE)');
      return;
    }
    if (process.env.STUDIO_QUEUE_HOST_DISABLED === 'true') {
      this.logger.warn('Studio queue host disabled');
      return;
    }

    this.connection = new IORedis({
      host: this.config.get<string>('redis.host', 'localhost'),
      port: this.config.get<number>('redis.port', 6379),
      password: this.config.get<string>('redis.password'),
      maxRetriesPerRequest: null,
    });

    const pictureWorker = new Worker(
      QUEUE_NAMES.STUDIO_PICTURE_PIPELINE,
      async (job: Job<StudioJob>) => {
        this.logger.log(
          `Studio picture job ${job.id} user=${job.data.userId} trigger=${job.data.trigger}`,
        );
        return this.pictures.run(job.data.userId, { trigger: job.data.trigger });
      },
      { connection: this.connection, concurrency: 1 },
    );
    pictureWorker.on('failed', (job, error) => {
      this.logger.error(`Studio picture job ${job?.id} failed: ${error.message}`);
    });

    const videoWorker = new Worker(
      QUEUE_NAMES.STUDIO_VIDEO_PIPELINE,
      async (job: Job<StudioJob>) => {
        this.logger.log(
          `Studio video job ${job.id} user=${job.data.userId} trigger=${job.data.trigger}`,
        );
        return this.videos.run(job.data.userId, { trigger: job.data.trigger });
      },
      { connection: this.connection, concurrency: 1 },
    );
    videoWorker.on('failed', (job, error) => {
      this.logger.error(`Studio video job ${job?.id} failed: ${error.message}`);
    });

    this.workers.push(pictureWorker, videoWorker);
    this.logger.log(
      `Studio queue host listening on ${QUEUE_NAMES.STUDIO_PICTURE_PIPELINE} + ${QUEUE_NAMES.STUDIO_VIDEO_PIPELINE}`,
    );
  }

  async onModuleDestroy() {
    await Promise.all(this.workers.map((w) => w.close()));
    if (this.connection) await this.connection.quit();
  }
}
