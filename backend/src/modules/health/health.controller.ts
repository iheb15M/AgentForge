import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { LlmService } from '../ai/llm/llm.service.js';
import { RedisService } from '../queue/redis.service.js';

@Controller()
export class HealthController {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly llm: LlmService,
    private readonly redis: RedisService,
  ) {}

  @Get('health')
  async health() {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    }
    if (!(await this.redis.ping())) {
      throw new ServiceUnavailableException('Redis unavailable');
    }
    if (!(await this.llm.checkChatHealth())) {
      throw new ServiceUnavailableException('LLM unavailable');
    }
    return { status: 'ok' };
  }
}
