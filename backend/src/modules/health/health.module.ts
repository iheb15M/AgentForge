import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { QueueModule } from '../queue/queue.module.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [AiModule, QueueModule],
  controllers: [HealthController],
})
export class HealthModule {}
