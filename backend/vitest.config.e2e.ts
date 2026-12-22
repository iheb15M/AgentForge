import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      SECRET_KEY: 'test-secret-key-at-least-32-bytes-ok',
      AGENT_TOKEN_SECRET: 'test-agent-token-secret-not-the-auth-key',
      SECURITY_CLASSIFIER_ENABLED: 'false',
      DATABASE_URL: 'postgresql+psycopg://agentforge:agentforge@localhost:5433/agentforge_test',
      REDIS_URL: 'redis://localhost:6379/1',
      KNOWLEDGE_WORKER_ENABLED: 'false',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_PUBLIC_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'agents',
      S3_ACCESS_KEY: 'agentforge',
      S3_SECRET_KEY: 'agentforge-storage',
      CORS_ORIGINS: 'http://localhost:5173',
      CHAT_DISCUSSION_TTL_HOURS: '12',
    },
  },
});
