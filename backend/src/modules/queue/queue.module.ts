import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent } from '../agents/entities/agent.entity.js';
import { AgentKnowledgeFile } from '../agents/entities/agent-knowledge-file.entity.js';
import { AgentKnowledgeChunk } from './entities/agent-knowledge-chunk.entity.js';
import { AiModule } from '../ai/ai.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { AgentQueueService } from './agent-queue.service.js';
import { KnowledgeProcessorService } from './knowledge-processor.service.js';
import { KnowledgeWorker } from './knowledge.worker.js';
import { RedisService } from './redis.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agent, AgentKnowledgeFile, AgentKnowledgeChunk]),
    AiModule,
    StorageModule,
  ],
  providers: [RedisService, AgentQueueService, KnowledgeProcessorService, KnowledgeWorker],
  exports: [RedisService, AgentQueueService, KnowledgeProcessorService],
})
export class QueueModule {}
