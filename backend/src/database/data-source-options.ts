import type { DataSourceOptions } from 'typeorm';
import { loadEnv } from '../config/env.js';
import { Agent } from '../modules/agents/entities/agent.entity.js';
import { AgentKnowledgeFile } from '../modules/agents/entities/agent-knowledge-file.entity.js';
import { Language } from '../modules/agents/entities/language.entity.js';
import { Persona } from '../modules/agents/entities/persona.entity.js';
import { Tone } from '../modules/agents/entities/tone.entity.js';
import { ChatDiscussion } from '../modules/chat/entities/chat-discussion.entity.js';
import { ChatMessage } from '../modules/chat/entities/chat-message.entity.js';
import { AgentKnowledgeChunk } from '../modules/queue/entities/agent-knowledge-chunk.entity.js';
import { User } from '../modules/users/entities/user.entity.js';
import { BaselineSchema1734700000000 } from './migrations/1734700000000-baseline-schema.js';
import { AgentStatus1734800000000 } from './migrations/1734800000000-agent-status.js';
import { AgentKnowledgeChunks1734900000000 } from './migrations/1734900000000-agent-knowledge-chunks.js';
import { ChatHistory1735000000000 } from './migrations/1735000000000-chat-history.js';

export function buildDataSourceOptions(): DataSourceOptions {
  const env = loadEnv();
  return {
    type: 'postgres',
    url: env.databaseUrl,
    entities: [
      User,
      Tone,
      Persona,
      Language,
      Agent,
      AgentKnowledgeFile,
      AgentKnowledgeChunk,
      ChatDiscussion,
      ChatMessage,
    ],
    migrations: [
      BaselineSchema1734700000000,
      AgentStatus1734800000000,
      AgentKnowledgeChunks1734900000000,
      ChatHistory1735000000000,
    ],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    logging: false,
  };
}
