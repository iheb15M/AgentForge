import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Agent } from './entities/agent.entity.js';
import { AgentKnowledgeFile } from './entities/agent-knowledge-file.entity.js';
import { Language } from './entities/language.entity.js';
import { Persona } from './entities/persona.entity.js';
import { Tone } from './entities/tone.entity.js';
import { ChatModule } from '../chat/chat.module.js';
import { QueueModule } from '../queue/queue.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agent, Tone, Persona, Language, AgentKnowledgeFile]),
    AuthModule,
    StorageModule,
    QueueModule,
    ChatModule,
  ],
  controllers: [AgentsController],
  providers: [AgentsService],
  exports: [AgentsService],
})
export class AgentsModule {}
