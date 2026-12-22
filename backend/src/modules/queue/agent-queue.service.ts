import { Injectable } from '@nestjs/common';
import { RedisService } from './redis.service.js';

export const KNOWLEDGE_QUEUE_KEY = 'agentforge:knowledge:queue';
export const KNOWLEDGE_JOB_MAX_ATTEMPTS = 3;

export type KnowledgeJob = {
  agentId: number;
  userId: number;
  attempts: number;
};

@Injectable()
export class AgentQueueService {
  constructor(private readonly redis: RedisService) {}

  async enqueue(agentId: number, userId: number, attempts = 0): Promise<void> {
    const job: KnowledgeJob = { agentId, userId, attempts };
    await this.redis.client.lpush(KNOWLEDGE_QUEUE_KEY, JSON.stringify(job));
  }

  async dequeue(timeoutSeconds = 5): Promise<KnowledgeJob | null> {
    const result = await this.redis.blockingClient.brpop(KNOWLEDGE_QUEUE_KEY, timeoutSeconds);
    if (!result) {
      return null;
    }
    return this.parseJob(result[1]);
  }

  async peekAll(): Promise<KnowledgeJob[]> {
    const rows = await this.redis.client.lrange(KNOWLEDGE_QUEUE_KEY, 0, -1);
    return rows.map((row) => this.parseJob(row)).filter((job): job is KnowledgeJob => job !== null);
  }

  async clear(): Promise<void> {
    await this.redis.client.del(KNOWLEDGE_QUEUE_KEY);
  }

  private parseJob(raw: string): KnowledgeJob | null {
    try {
      const parsed = JSON.parse(raw) as Partial<KnowledgeJob>;
      if (!Number.isInteger(parsed.agentId) || !Number.isInteger(parsed.userId)) {
        return null;
      }
      return {
        agentId: parsed.agentId as number,
        userId: parsed.userId as number,
        attempts: Number.isInteger(parsed.attempts) ? (parsed.attempts as number) : 0,
      };
    } catch {
      return null;
    }
  }
}
