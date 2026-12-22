import { Module } from '@nestjs/common';
import { AgentsModule } from '../agents/agents.module.js';
import { AiModule } from '../ai/ai.module.js';
import { ChatModule } from '../chat/chat.module.js';
import { EmbedController } from './embed.controller.js';

@Module({
  imports: [AgentsModule, AiModule, ChatModule],
  controllers: [EmbedController],
})
export class EmbedModule {}
