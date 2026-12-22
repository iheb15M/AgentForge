import { config as loadDotenv } from 'dotenv';

loadDotenv();

/** Normalize a SQLAlchemy URL so TypeORM and pg can use it. */
export function normalizeDatabaseUrl(url: string): string {
  return url.replace(/^postgresql\+psycopg:\/\//, 'postgresql://').replace(/^postgres\+psycopg:\/\//, 'postgres://');
}

function readString(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readFloat(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(raw.trim().toLowerCase());
}

export type AppEnv = {
  secretKey: string;
  agentTokenSecret: string;
  databaseUrl: string;
  redisUrl: string;
  knowledgeWorkerEnabled: boolean;
  accessTokenExpireMinutes: number;
  corsOrigins: string[];
  jwtAlgorithm: string;
  s3Endpoint: string;
  s3PublicEndpoint: string;
  s3Bucket: string;
  s3AccessKey: string;
  s3SecretKey: string;
  s3Region: string;
  vllmBaseUrl: string;
  vllmApiKey: string;
  vllmModel: string;
  vllmEmbeddingBaseUrl: string;
  vllmEmbeddingModel: string;
  chatRateLimitPerMinute: number;
  chatRateLimitIpPerMinute: number;
  chatDiscussionTtlHours: number;
  securityClassifierEnabled: boolean;
  securityClassifierTimeoutSeconds: number;
  port: number;
};

/** Load application settings from the environment. */
export function loadEnv(): AppEnv {
  const cors = readString('CORS_ORIGINS', 'http://localhost:5173');
  return {
    secretKey: readString('SECRET_KEY', 'change-me'),
    agentTokenSecret: readString('AGENT_TOKEN_SECRET', 'change-me-agent-token'),
    databaseUrl: normalizeDatabaseUrl(
      readString('DATABASE_URL', 'postgresql+psycopg://agentforge:agentforge@localhost:5433/agentforge'),
    ),
    redisUrl: readString('REDIS_URL', 'redis://localhost:6379'),
    knowledgeWorkerEnabled: readBool('KNOWLEDGE_WORKER_ENABLED', true),
    accessTokenExpireMinutes: readInt('ACCESS_TOKEN_EXPIRE_MINUTES', 30),
    corsOrigins: cors
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    jwtAlgorithm: readString('JWT_ALGORITHM', 'HS256'),
    s3Endpoint: readString('S3_ENDPOINT', 'http://localhost:9000'),
    s3PublicEndpoint: readString('S3_PUBLIC_ENDPOINT', 'http://localhost:9000'),
    s3Bucket: readString('S3_BUCKET', 'agents'),
    s3AccessKey: readString('S3_ACCESS_KEY', 'agentforge'),
    s3SecretKey: readString('S3_SECRET_KEY', 'agentforge-storage'),
    s3Region: readString('S3_REGION', 'us-east-1'),
    vllmBaseUrl: readString('VLLM_BASE_URL', 'http://localhost:8001'),
    vllmApiKey: readString('VLLM_API_KEY', 'local-dev-key'),
    vllmModel: readString('VLLM_MODEL', 'Qwen/Qwen3-8B-AWQ'),
    vllmEmbeddingBaseUrl: readString('VLLM_EMBEDDING_BASE_URL', 'http://localhost:8002'),
    vllmEmbeddingModel: readString('VLLM_EMBEDDING_MODEL', 'Qwen/Qwen3-Embedding-4B'),
    chatRateLimitPerMinute: readInt('CHAT_RATE_LIMIT_PER_MINUTE', 30),
    chatRateLimitIpPerMinute: readInt('CHAT_RATE_LIMIT_IP_PER_MINUTE', 60),
    chatDiscussionTtlHours: readInt('CHAT_DISCUSSION_TTL_HOURS', 12),
    securityClassifierEnabled: readBool('SECURITY_CLASSIFIER_ENABLED', true),
    securityClassifierTimeoutSeconds: readFloat('SECURITY_CLASSIFIER_TIMEOUT_SECONDS', 15),
    port: readInt('PORT', 8000),
  };
}
