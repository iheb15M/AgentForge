import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';
import {
  AgentQueueService,
  KNOWLEDGE_JOB_MAX_ATTEMPTS,
  type KnowledgeJob,
} from './agent-queue.service.js';
import { KnowledgeProcessorService } from './knowledge-processor.service.js';

@Injectable()
export class KnowledgeWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KnowledgeWorker.name);
  private running = false;
  private loop: Promise<void> | null = null;

  constructor(
    private readonly config: AppConfigService,
    private readonly queue: AgentQueueService,
    private readonly processor: KnowledgeProcessorService,
  ) {}

  onModuleInit(): void {
    if (!this.config.values.knowledgeWorkerEnabled) {
      return;
    }
    this.running = true;
    this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.running = false;
    if (this.loop) {
      await this.loop;
    }
  }

  private async run(): Promise<void> {
    while (this.running) {
      let job: KnowledgeJob | null = null;
      try {
        job = await this.queue.dequeue(5);
      } catch (error) {
        if (!this.running) {
          return;
        }
        this.logger.error(`Queue read failed: ${error instanceof Error ? error.message : 'unknown error'}`);
        await sleep(1000);
        continue;
      }
      if (!job || !this.running) {
        continue;
      }
      await this.handle(job);
    }
  }

  private async handle(job: KnowledgeJob): Promise<void> {
    try {
      await this.processor.process(job);
    } catch (error) {
      const attempts = job.attempts + 1;
      this.logger.error(
        `Knowledge job for agent ${job.agentId} failed on attempt ${attempts}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      if (attempts < KNOWLEDGE_JOB_MAX_ATTEMPTS) {
        await this.queue.enqueue(job.agentId, job.userId, attempts);
      }
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
