import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { ChatClient } from '../src/modules/ai/chat/chat.client.js';
import { LlmService } from '../src/modules/ai/llm/llm.service.js';
import { RateLimitService } from '../src/modules/ai/security/rate-limit.service.js';
import { configureApp } from '../src/common/configure-app.js';
import { loadEnv } from '../src/config/env.js';
import { buildDataSourceOptions } from '../src/database/data-source-options.js';
import { initDatabase } from '../src/database/database-init.js';
import { StorageService } from '../src/modules/storage/storage.service.js';
import { AgentQueueService } from '../src/modules/queue/agent-queue.service.js';
import { KnowledgeProcessorService } from '../src/modules/queue/knowledge-processor.service.js';
import { RedisService } from '../src/modules/queue/redis.service.js';

export type TestApp = {
  app: INestApplication;
  rateLimit: RateLimitService;
  chat: ChatClient;
  llm: LlmService;
  storage: StorageService;
  queue: AgentQueueService;
  processor: KnowledgeProcessorService;
  redis: RedisService;
};

export async function resetDatabase(): Promise<void> {
  const dataSource = new DataSource(buildDataSourceOptions());
  await dataSource.initialize();
  await dataSource.query('DROP SCHEMA IF EXISTS public CASCADE');
  await dataSource.query('CREATE SCHEMA public');
  await dataSource.destroy();
}

export async function createTestApp(): Promise<TestApp> {
  await resetDatabase();
  await initDatabase();
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  configureApp(app);
  await app.init();
  const rateLimit = app.get(RateLimitService);
  rateLimit.reset();
  const llm = app.get(LlmService);
  llm.checkChatHealth = async () => true;
  const queue = app.get(AgentQueueService);
  await queue.clear();
  return {
    app,
    rateLimit,
    chat: app.get(ChatClient),
    llm,
    storage: app.get(StorageService),
    queue,
    processor: app.get(KnowledgeProcessorService),
    redis: app.get(RedisService),
  };
}

export async function closeTestApp(testApp: TestApp | undefined): Promise<void> {
  if (!testApp) {
    return;
  }
  testApp.rateLimit.reset();
  await testApp.queue.clear();
  await testApp.app.close();
  await resetDatabase();
}

export function api(app: INestApplication) {
  return request(app.getHttpServer());
}

export async function register(
  app: INestApplication,
  email = 'ada@example.com',
  password = 'supersecret',
  name = 'Ada Lovelace',
) {
  return api(app).post('/auth/register').send({ email, password, name });
}

export async function login(
  app: INestApplication,
  email = 'ada@example.com',
  password = 'supersecret',
) {
  return api(app).post('/auth/login').type('form').send({ username: email, password });
}

export async function authHeader(app: INestApplication, email: string) {
  const token = (await login(app, email)).body.access_token as string;
  return { Authorization: `Bearer ${token}` };
}

export function agentBody(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Forge',
    description: 'Answers product questions.',
    tone: 'Friendly',
    persona: 'Customer Support',
    theme_color: '#E1FF4E',
    ...overrides,
  };
}

export function knowledgeUrl(userId: number, name = 'notes.md') {
  const env = loadEnv();
  return `${env.s3PublicEndpoint.replace(/\/$/, '')}/${env.s3Bucket}/users/${userId}/knowledge/${name}`;
}
