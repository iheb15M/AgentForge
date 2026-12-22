import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    env: {
      SECRET_KEY: 'test-secret-key-at-least-32-bytes-ok',
      AGENT_TOKEN_SECRET: 'test-agent-token-secret-not-the-auth-key',
      SECURITY_CLASSIFIER_ENABLED: 'false',
      DATABASE_URL: 'postgresql+psycopg://agentforge:agentforge@localhost:5433/agentforge_test',
      REDIS_URL: 'redis://localhost:6379/1',
      KNOWLEDGE_WORKER_ENABLED: 'false',
      S3_PUBLIC_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'agents',
      VLLM_MODEL: 'Qwen/Qwen3-8B-AWQ',
      VLLM_EMBEDDING_MODEL: 'Qwen/Qwen3-Embedding-4B',
    },
  },
});
