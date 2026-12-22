import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatDiscussion } from './entities/chat-discussion.entity.js';
import { ChatMessage } from './entities/chat-message.entity.js';
import { AiModule } from '../ai/ai.module.js';
import { DiscussionService } from './discussion.service.js';
import { RetrievalService } from './retrieval.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ChatDiscussion, ChatMessage]), AiModule],
  providers: [DiscussionService, RetrievalService],
  exports: [DiscussionService, RetrievalService],
})
export class ChatModule {}
