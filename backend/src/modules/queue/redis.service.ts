import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { AppConfigService } from '../../config/app-config.service.js';

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis;
  readonly blockingClient: Redis;

  constructor(config: AppConfigService) {
    this.client = new Redis(config.values.redisUrl, { maxRetriesPerRequest: 2 });
    this.blockingClient = new Redis(config.values.redisUrl, { maxRetriesPerRequest: null });
  }

  async ping(): Promise<boolean> {
    try {
      return (await this.client.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([this.client.quit(), this.blockingClient.quit()]);
  }
}
