import { Module } from '@nestjs/common';
import { ChatClient } from './chat/chat.client.js';
import { LlmService } from './llm/llm.service.js';
import { PromptLibraryService } from './prompts/library.js';
import { ClassifierService } from './security/classifier.service.js';
import { PipelineService } from './security/pipeline.service.js';
import { RateLimitService } from './security/rate-limit.service.js';

@Module({
  providers: [
    LlmService,
    PromptLibraryService,
    ChatClient,
    ClassifierService,
    PipelineService,
    RateLimitService,
  ],
  exports: [
    LlmService,
    PromptLibraryService,
    ChatClient,
    ClassifierService,
    PipelineService,
    RateLimitService,
  ],
})
export class AiModule {}
